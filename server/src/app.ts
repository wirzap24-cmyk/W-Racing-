import Anthropic from '@anthropic-ai/sdk';
import { Hono, type Context } from 'hono';
import { bearerAuth } from 'hono/bearer-auth';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import * as ai from './ai.js';

/**
 * API privée WR Racing. Rôle unique : relayer les demandes de l'app vers l'IA,
 * en gardant la clé d'API côté serveur. Aucune donnée n'est stockée ni journalisée.
 */
export function createApp(appToken: string) {
  if (!appToken || appToken.length < 24) throw new Error('APP_TOKEN doit faire au moins 24 caractères.');

  const app = new Hono();
  app.use('*', secureHeaders());

  // Point de contrôle public pour l'hébergeur (ne révèle rien et n'appelle pas l'IA).
  app.get('/health', (c) => c.json({ ok: true }));

  // Limitation simple du débit (par adresse IP) pour éviter les abus et maîtriser les coûts.
  const hits = new Map<string, { n: number; reset: number }>();
  const LIMIT = Number(process.env.RATE_LIMIT_PER_MIN || 30);
  app.use('/v1/*', async (c, next) => {
    const ip = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const now = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    const h = hits.get(ip);
    if (!h || h.reset < now) hits.set(ip, { n: 1, reset: now + 60_000 });
    else if (++h.n > LIMIT) return c.json({ error: 'Trop de requêtes, patientez une minute.' }, 429);
    await next();
  });

  app.use('/v1/*', bearerAuth({ token: appToken, noAuthenticationHeader: { message: { error: 'Non autorisé' } }, invalidToken: { message: { error: 'Non autorisé' } } }));
  app.use('/v1/*', bodyLimit({ maxSize: 12 * 1024 * 1024, onError: (c) => c.json({ error: 'Requête trop volumineuse' }, 413) }));

  app.get('/v1/health', (c) => c.json({ ok: true }));

  const route = <S extends z.ZodType, R>(path: string, schema: S, handler: (input: z.infer<S>) => Promise<R>) =>
    app.post(path, async (c) => {
      const body = await c.req.json().catch(() => null);
      const parsed = schema.safeParse(body);
      if (!parsed.success) return c.json({ error: 'Requête invalide' }, 400);
      try {
        return c.json((await handler(parsed.data)) as object);
      } catch (e) {
        return errorResponse(c, e);
      }
    });

  route('/v1/listings/generate', ai.GenerateInput, ai.generateListing);
  route('/v1/text/correct', ai.TextInput, (i) => ai.correctText(i.text));
  route('/v1/messages/suggest', ai.SuggestInput, ai.suggestReplies);
  route('/v1/messages/rewrite', ai.RewriteInput, ai.rewriteReply);
  route('/v1/messages/summarize', ai.SummarizeInput, ai.summarizeConversation);

  app.notFound((c) => c.json({ error: 'Introuvable' }, 404));
  return app;
}

function errorResponse(c: Context, e: unknown) {
  if (e instanceof ai.AiRefusalError || e instanceof ai.AiOutputError) return c.json({ error: e.message }, 422);
  if (e instanceof Anthropic.RateLimitError) return c.json({ error: 'Service IA saturé, réessayez dans un instant.' }, 503);
  if (e instanceof Anthropic.AuthenticationError) {
    console.error('Clé ANTHROPIC_API_KEY invalide');
    return c.json({ error: 'Serveur IA mal configuré.' }, 500);
  }
  if (e instanceof Anthropic.BadRequestError) {
    console.error('Requête IA refusée :', e.status);
    return c.json({ error: 'Requête refusée par le service IA (photo trop lourde ?).' }, 502);
  }
  if (e instanceof Anthropic.APIError) {
    console.error('Erreur API IA :', e.status);
    return c.json({ error: 'Service IA indisponible.' }, 502);
  }
  if (e instanceof Anthropic.APIConnectionError) return c.json({ error: 'Service IA injoignable.' }, 502);
  console.error('Erreur interne :', (e as Error).name);
  return c.json({ error: 'Erreur interne' }, 500);
}

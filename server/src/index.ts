import { serve } from '@hono/node-server';
import { createApp } from './app.js';

if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
  console.warn('⚠️  ANTHROPIC_API_KEY non défini : les appels IA échoueront.');
}

const app = createApp(process.env.APP_TOKEN ?? '');
const port = Number(process.env.PORT || 8787);
serve({ fetch: app.fetch, port, hostname: process.env.HOST || '0.0.0.0' }, (info) => {
  console.log(`WR Racing AI server sur le port ${info.port}`);
});

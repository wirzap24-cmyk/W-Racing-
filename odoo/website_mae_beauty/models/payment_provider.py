import logging
import os

from odoo import models

_logger = logging.getLogger(__name__)

# Les clés Stripe peuvent être fournies par variables d'environnement plutôt que saisies
# dans l'interface. Elles sont alors recopiées au démarrage dans le fournisseur Stripe.
ENV_STRIPE = {
    "stripe_publishable_key": "MAE_STRIPE_PUBLISHABLE_KEY",
    "stripe_secret_key": "MAE_STRIPE_SECRET_KEY",
    "stripe_webhook_secret": "MAE_STRIPE_WEBHOOK_SECRET",
}


class PaymentProvider(models.Model):
    _inherit = "payment.provider"

    def _register_hook(self):
        super()._register_hook()
        valeurs = {champ: os.environ[var] for champ, var in ENV_STRIPE.items() if os.environ.get(var)}
        if not valeurs:
            return
        stripe = self.sudo().search([("code", "=", "stripe")], limit=1)
        if not stripe:
            return
        a_ecrire = {k: v for k, v in valeurs.items() if stripe[k] != v}
        if a_ecrire:
            stripe.write(a_ecrire)
            _logger.info("MAÉ BEAUTY : clés Stripe chargées depuis les variables d'environnement.")

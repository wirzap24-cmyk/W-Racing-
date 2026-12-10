from odoo import fields, models


class DeliveryCarrier(models.Model):
    _inherit = "delivery.carrier"

    mae_delai = fields.Char(
        "Délai indicatif", translate=True,
        help="Affiché aux clientes lors de la commande, ex. « 2 à 4 jours ouvrés ». Laissez vide pour ne rien afficher.")

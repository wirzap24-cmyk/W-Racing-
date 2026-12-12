from odoo import api, fields, models

CODES_ATTRIBUT = [
    ("forme", "Forme"),
    ("longueur", "Longueur"),
    ("teinte", "Teinte"),
    ("finition", "Finition"),
    ("decor", "Décor"),
    ("taille", "Taille du kit"),
]


class ProductAttribute(models.Model):
    _inherit = "product.attribute"

    mae_code = fields.Selection(
        CODES_ATTRIBUT, string="Rôle dans le configurateur",
        help="Indique au configurateur d'ongles comment dessiner cette option.",
    )


class ProductAttributeValue(models.Model):
    _inherit = "product.attribute.value"

    mae_code = fields.Char(
        string="Code de rendu",
        help="Code utilisé par le dessin du configurateur. Formes : amande, carree, squoval, "
             "ballerine, stiletto, ronde. Longueurs : courte, moyenne, longue. Finitions : "
             "brillante, mate, chrome, paillettes. Décors : uni, french, babyboomer, accent, "
             "strass, marbre, perso. Les teintes utilisent la couleur HTML.",
    )


class MaeStyleOngles(models.Model):
    _name = "mae.style.ongles"
    _description = "Style proposé dans le configurateur d'ongles"
    _order = "sequence, id"

    name = fields.Char("Nom du style", required=True)
    description = fields.Char("Description courte")
    sequence = fields.Integer(default=10)
    active = fields.Boolean(default=True)
    forme_id = fields.Many2one(
        "product.attribute.value", "Forme", required=True, ondelete="restrict",
        domain="[('attribute_id.mae_code', '=', 'forme')]")
    longueur_id = fields.Many2one(
        "product.attribute.value", "Longueur", required=True, ondelete="restrict",
        domain="[('attribute_id.mae_code', '=', 'longueur')]")
    teinte_id = fields.Many2one(
        "product.attribute.value", "Teinte", required=True, ondelete="restrict",
        domain="[('attribute_id.mae_code', '=', 'teinte')]")
    finition_id = fields.Many2one(
        "product.attribute.value", "Finition", required=True, ondelete="restrict",
        domain="[('attribute_id.mae_code', '=', 'finition')]")
    decor_id = fields.Many2one(
        "product.attribute.value", "Décor", required=True, ondelete="restrict",
        domain="[('attribute_id.mae_code', '=', 'decor')]")

    def _mae_valeurs(self):
        self.ensure_one()
        return self.forme_id | self.longueur_id | self.teinte_id | self.finition_id | self.decor_id


class Website(models.Model):
    _inherit = "website"

    def mae_produit_sur_mesure(self):
        """Le produit du configurateur, s'il est prêt à être vendu sur ce site (publié, prix > 0)."""
        produit = self.env.ref("website_mae_beauty.produit_sur_mesure", raise_if_not_found=False)
        if not produit:
            return self.env["product.template"]
        produit = produit.sudo()
        if (produit.active and produit.sale_ok and produit.is_published and produit.list_price > 0
                and produit.website_id in (self.env["website"], self)):
            return produit
        return self.env["product.template"]

    @api.model
    def mae_styles_ongles(self):
        return self.env["mae.style.ongles"].sudo().search([])

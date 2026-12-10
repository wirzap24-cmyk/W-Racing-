from datetime import timedelta

from odoo import api, fields, models

SEUIL_PARAM = "website_mae_beauty.seuil_stock_defaut"


class ProductTemplate(models.Model):
    _inherit = "product.template"

    # Valeurs par défaut adaptées à une boutique de produits physiques
    # (le suivi du stock est activé par défaut via le menu MAÉ BEAUTY > Produits)
    allow_out_of_stock_order = fields.Boolean(default=False)
    show_availability = fields.Boolean(default=True)
    available_threshold = fields.Float(default=5)

    mae_coup_de_coeur = fields.Boolean(
        "Mis en avant", help="Affiche le produit dans la sélection « Coups de cœur » de l'accueil.")
    mae_popularite = fields.Float(
        "Popularité", readonly=True, copy=False, index=True,
        help="Quantité vendue sur les 12 derniers mois (mise à jour automatiquement chaque nuit).")
    mae_seuil_stock = fields.Float(
        "Seuil d'alerte stock", default=lambda self: self._mae_seuil_defaut(),
        help="Une alerte est créée quand le stock disponible passe sous ce seuil.")
    mae_stock_faible = fields.Boolean(
        "Stock faible", compute="_compute_mae_stock_faible", search="_search_mae_stock_faible")
    mae_statut = fields.Selection(
        [("disponible", "Disponible"), ("epuise", "Épuisé"), ("masque", "Masqué")],
        "Statut boutique", compute="_compute_mae_statut")

    @api.model
    def _mae_seuil_defaut(self):
        return float(self.env["ir.config_parameter"].sudo().get_param(SEUIL_PARAM, 5))

    @api.depends("qty_available", "mae_seuil_stock", "is_storable")
    def _compute_mae_stock_faible(self):
        for tmpl in self:
            tmpl.mae_stock_faible = tmpl.is_storable and tmpl.qty_available <= tmpl.mae_seuil_stock

    def _search_mae_stock_faible(self, operator, value):
        produits = self.search([("is_storable", "=", True), ("sale_ok", "=", True), ("type", "=", "consu")])
        faibles = produits.filtered(lambda t: t.qty_available <= t.mae_seuil_stock)
        positif = (operator == "=") == bool(value)
        return [("id", "in" if positif else "not in", faibles.ids)]

    @api.depends("is_published", "qty_available", "is_storable", "allow_out_of_stock_order")
    def _compute_mae_statut(self):
        for tmpl in self:
            if not tmpl.is_published:
                tmpl.mae_statut = "masque"
            elif tmpl.is_storable and not tmpl.allow_out_of_stock_order and tmpl.qty_available <= 0:
                tmpl.mae_statut = "epuise"
            else:
                tmpl.mae_statut = "disponible"

    # ------------------------------------------------------------------
    # Tâches planifiées
    # ------------------------------------------------------------------
    @api.model
    def _mae_cron_popularite(self):
        """Quantités vendues (commandes confirmées) sur 365 jours, par modèle de produit."""
        depuis = fields.Datetime.now() - timedelta(days=365)
        groupes = self.env["sale.order.line"].sudo()._read_group(
            [("state", "=", "sale"), ("order_id.date_order", ">=", depuis),
             ("product_id", "!=", False), ("is_delivery", "=", False)],
            ["product_id"], ["product_uom_qty:sum"],
        )
        ventes = {}
        for produit, qty in groupes:
            tmpl_id = produit.sudo().with_context(active_test=False).product_tmpl_id.id
            ventes[tmpl_id] = ventes.get(tmpl_id, 0.0) + qty
        tous = self.sudo().with_context(active_test=False).search([("sale_ok", "=", True)])
        for tmpl in tous:
            qty = ventes.get(tmpl.id, 0.0)
            if tmpl.mae_popularite != qty:
                tmpl.mae_popularite = qty

    @api.model
    def _mae_cron_alertes_stock(self):
        """Crée une activité « À faire » pour chaque produit publié dont le stock est faible."""
        type_todo = self.env.ref("mail.mail_activity_data_todo", raise_if_not_found=False)
        responsable = self.env.ref("base.user_admin", raise_if_not_found=False)
        if not type_todo or not responsable:
            return
        model_id = self.env["ir.model"]._get_id("product.template")
        for tmpl in self.sudo().search([("mae_stock_faible", "=", True), ("is_published", "=", True)]):
            deja = self.env["mail.activity"].sudo().search_count([
                ("res_model_id", "=", model_id), ("res_id", "=", tmpl.id),
                ("activity_type_id", "=", type_todo.id), ("summary", "=like", "Stock faible%"),
            ])
            if not deja:
                tmpl.activity_schedule(
                    act_type_xmlid="mail.mail_activity_data_todo",
                    summary="Stock faible : %s en stock" % (int(tmpl.qty_available) if tmpl.qty_available == int(tmpl.qty_available) else tmpl.qty_available),
                    note="Le stock de « %s » est passé sous le seuil d'alerte (%s). Pensez à réapprovisionner."
                         % (tmpl.name, tmpl.mae_seuil_stock),
                    user_id=tmpl.responsible_id.id or responsable.id,
                )

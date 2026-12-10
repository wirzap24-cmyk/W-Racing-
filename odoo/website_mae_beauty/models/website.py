from odoo import api, models


class Website(models.Model):
    _inherit = "website"

    @staticmethod
    def _get_product_sort_mapping():
        return [
            ("website_sequence asc", "Notre sélection"),
            ("mae_popularite desc", "Popularité"),
            ("create_date desc", "Nouveautés"),
            ("list_price asc", "Prix croissant"),
            ("list_price desc", "Prix décroissant"),
            ("name asc", "Nom (A-Z)"),
        ]

    # ------------------------------------------------------------------
    # Données de la page d'accueil (uniquement des données réelles de la boutique)
    # ------------------------------------------------------------------
    def _mae_produits(self, domaine, ordre, limite):
        self.ensure_one()
        return self.env["product.template"].search(
            self.sale_product_domain() + domaine, order=ordre, limit=limite)

    def mae_nouveautes(self, limite=8):
        return self._mae_produits([], "create_date desc, id desc", limite)

    def mae_meilleures_ventes(self, limite=8):
        return self._mae_produits([("mae_popularite", ">", 0)], "mae_popularite desc, id desc", limite)

    def mae_coups_de_coeur(self, limite=8):
        return self._mae_produits([("mae_coup_de_coeur", "=", True)], "website_sequence, id", limite)

    def mae_categories(self):
        self.ensure_one()
        return self.env["product.public.category"].search(
            [("parent_id", "=", False)] + self.website_domain())

    def mae_avis(self, limite=6):
        """Avis réels (4 ou 5 étoiles, avec commentaire) laissés sur les fiches produits publiées."""
        self.ensure_one()
        avis = self.env["rating.rating"].sudo().search([
            ("res_model", "=", "product.template"), ("consumed", "=", True),
            ("rating", ">=", 4), ("is_internal", "=", False), ("feedback", "!=", False),
        ], order="create_date desc", limit=limite * 3)
        produits = self.env["product.template"].sudo().browse(avis.mapped("res_id")).exists()
        visibles = set(produits.filtered(lambda p: p.is_published and p.website_id.id in (False, self.id)).ids)
        return avis.filtered(lambda a: a.res_id in visibles)[:limite]

    def mae_livraison_offerte(self):
        """Plus petit seuil de livraison offerte parmi les modes de livraison publiés (ou False)."""
        self.ensure_one()
        modes = self.env["delivery.carrier"].sudo().search(
            [("is_published", "=", True), ("free_over", "=", True)] + self.website_domain())
        montants = [m.amount for m in modes if m.amount > 0]
        return min(montants) if montants else False

    def mae_modes_livraison(self):
        self.ensure_one()
        return self.env["delivery.carrier"].sudo().search(
            [("is_published", "=", True)] + self.website_domain(), order="sequence, id")

    @api.model
    def mae_prenom(self, nom):
        """Affiche uniquement le prénom et l'initiale du nom (discrétion des clientes)."""
        morceaux = (nom or "").split()
        if not morceaux:
            return "Cliente"
        return morceaux[0] + (" %s." % morceaux[-1][0].upper() if len(morceaux) > 1 else "")

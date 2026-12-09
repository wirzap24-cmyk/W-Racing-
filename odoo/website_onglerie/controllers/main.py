from datetime import date

from odoo import fields, http
from odoo.http import request

from ..models.onglerie import CRENEAUX


class OnglerieWebsite(http.Controller):

    def _categories(self):
        return request.env["onglerie.categorie"].sudo().search([])

    @http.route("/prestations", type="http", auth="public", website=True, sitemap=True)
    def prestations(self, **kw):
        return request.render("website_onglerie.page_prestations", {
            "categories": self._categories(),
        })

    @http.route("/galerie", type="http", auth="public", website=True, sitemap=True)
    def galerie(self, **kw):
        return request.render("website_onglerie.page_galerie", {})

    @http.route("/reservation", type="http", auth="public", website=True, sitemap=True)
    def reservation(self, **kw):
        prestations = request.env["onglerie.prestation"].sudo().search([])
        return request.render("website_onglerie.page_reservation", {
            "prestations": prestations,
            "creneaux": CRENEAUX,
            "aujourdhui": fields.Date.to_string(date.today()),
            "erreur": kw.get("erreur"),
            "valeurs": kw,
            "prestation_choisie": int(kw["prestation"]) if str(kw.get("prestation", "")).isdigit() else False,
        })

    @http.route("/reservation/envoyer", type="http", auth="public", website=True,
                methods=["POST"], sitemap=False)
    def reservation_envoyer(self, **post):
        nom = (post.get("nom") or "").strip()
        telephone = (post.get("telephone") or "").strip()
        creneau = post.get("creneau")
        try:
            jour = fields.Date.to_date(post.get("date_souhaitee"))
        except ValueError:
            jour = None

        erreur = None
        if not nom or not telephone:
            erreur = "Merci d'indiquer votre nom et votre téléphone."
        elif not jour or jour < date.today():
            erreur = "Merci de choisir une date à venir."
        elif creneau not in dict(CRENEAUX):
            erreur = "Merci de choisir un horaire."
        if erreur:
            post["erreur"] = erreur
            return self.reservation(**post)

        prestation = False
        if str(post.get("prestation_id", "")).isdigit():
            prestation = request.env["onglerie.prestation"].sudo().browse(int(post["prestation_id"])).exists()

        rdv = request.env["onglerie.rendezvous"].sudo().create({
            "nom": nom,
            "telephone": telephone,
            "email": (post.get("email") or "").strip() or False,
            "prestation_id": prestation.id if prestation else False,
            "date_souhaitee": jour,
            "creneau": creneau,
            "message": (post.get("message") or "").strip() or False,
        })
        return request.render("website_onglerie.page_reservation_merci", {"rdv": rdv})

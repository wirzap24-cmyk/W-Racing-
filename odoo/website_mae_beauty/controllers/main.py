import logging
import re

from odoo import http
from odoo.http import request

_logger = logging.getLogger(__name__)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$")

PAGES_LEGALES = {
    "/mentions-legales": ("website_mae_beauty.page_mentions_legales", "Mentions légales"),
    "/cgv": ("website_mae_beauty.page_cgv", "Conditions générales de vente"),
    "/confidentialite": ("website_mae_beauty.page_confidentialite", "Politique de confidentialité"),
    "/cookies": ("website_mae_beauty.page_cookies", "Gestion des cookies"),
    "/retractation": ("website_mae_beauty.page_retractation", "Droit de rétractation"),
    "/livraison-retours": ("website_mae_beauty.page_livraison", "Livraison & retours"),
}


class MaeBeauty(http.Controller):

    @http.route(list(PAGES_LEGALES), type="http", auth="public", website=True, sitemap=True)
    def page_legale(self, **kw):
        template, titre = PAGES_LEGALES[request.httprequest.path.rstrip("/") or "/"]
        return request.render(template, {
            "societe": request.website.company_id.sudo(),
            "additional_title": titre,
            "titre_page": titre,
        })

    # Pas de jeton CSRF : le formulaire figure dans le pied de page, qui peut être mis en cache.
    # Le risque est limité (inscription d'un e-mail) et un champ piège bloque les robots.
    @http.route("/newsletter/inscription", type="http", auth="public", website=True,
                methods=["POST"], csrf=False, sitemap=False)
    def newsletter(self, email="", consentement=None, site_web="", retour="/", **kw):
        if not retour.startswith("/") or retour.startswith("//"):
            retour = "/"
        if site_web:  # champ piège rempli : robot
            return request.redirect(retour + "?newsletter=ok#newsletter")
        email = (email or "").strip().lower()
        if not EMAIL_RE.match(email) or not consentement or len(email) > 254:
            return request.redirect(retour + "?newsletter=erreur#newsletter")

        liste = request.env.ref("website_mae_beauty.liste_newsletter", raise_if_not_found=False)
        if liste:
            Contact = request.env["mailing.contact"].sudo()
            contact = Contact.search([("email", "=ilike", email)], limit=1)
            if not contact:
                contact = Contact.create({"email": email, "name": email.split("@")[0]})
            abonnement = contact.subscription_ids.filtered(lambda s: s.list_id == liste)
            if abonnement:
                abonnement.opt_out = False
            else:
                contact.write({"subscription_ids": [(0, 0, {"list_id": liste.id})]})
        return request.redirect(retour + "?newsletter=ok#newsletter")

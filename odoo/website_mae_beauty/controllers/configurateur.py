import json
import logging

from odoo import http
from odoo.http import request
from odoo.tools import format_amount

from odoo.addons.website_sale.controllers.main import WebsiteSale

_logger = logging.getLogger(__name__)

QUANTITE_MAX = 10
LONGUEUR_LIBRE_MAX = 300


def _produit_configurateur(apercu_autorise=True):
    """Le produit du configurateur et un indicateur « aperçu » (produit pas encore en vente,
    visible uniquement par l'équipe du site)."""
    produit = request.website.mae_produit_sur_mesure()
    if produit:
        return produit, False
    if apercu_autorise and request.env.user.has_group("website.group_website_designer"):
        brouillon = request.env.ref("website_mae_beauty.produit_sur_mesure", raise_if_not_found=False)
        if brouillon:
            return brouillon.sudo(), True
    return request.env["product.template"], False


def _valeurs_actives(produit):
    return produit.valid_product_template_attribute_line_ids.product_template_value_ids._only_active()


def _combinaison(produit, ids):
    """Valide une combinaison envoyée par le navigateur : exactement une valeur active par ligne
    d'attribut du produit. Retourne les valeurs (product.template.attribute.value) ou None."""
    try:
        ids = {int(i) for i in ids}
    except (TypeError, ValueError):
        return None
    valeurs = _valeurs_actives(produit).filtered(lambda v: v.id in ids)
    lignes = produit.valid_product_template_attribute_line_ids
    if len(valeurs) != len(ids) or len(valeurs) != len(lignes) \
            or set(valeurs.attribute_line_id.ids) != set(lignes.ids):
        return None
    return valeurs


class MaeConfigurateur(http.Controller):

    @http.route("/configurateur", type="http", auth="public", website=True, sitemap=True)
    def configurateur(self, style=None, erreur=None, **kw):
        produit, apercu = _produit_configurateur()
        styles = request.website.mae_styles_ongles()
        valeurs = _valeurs_actives(produit) if produit else request.env["product.template.attribute.value"]
        par_valeur = {v.product_attribute_value_id.id: v for v in valeurs}

        def rendu(style_rec):
            return {
                "forme": style_rec.forme_id.mae_code, "longueur": style_rec.longueur_id.mae_code,
                "couleur": style_rec.teinte_id.html_color, "finition": style_rec.finition_id.mae_code,
                "decor": style_rec.decor_id.mae_code,
            }

        cartes = []
        for s in styles:
            ptavs = [par_valeur[v.id].id for v in s._mae_valeurs() if v.id in par_valeur]
            cartes.append({"style": s, "rendu": json.dumps(rendu(s)), "valeurs": json.dumps(ptavs), "ptavs": ptavs})

        # Sélection de départ : le style demandé, sinon le premier style, sinon la première valeur de chaque ligne
        choisi = set()
        depart = next((c for c in cartes if style and str(c["style"].id) == str(style)), cartes[0] if cartes else None)
        if depart:
            choisi = set(depart["ptavs"])
        lignes = []
        for ligne in (produit.valid_product_template_attribute_line_ids if produit else []):
            vals = ligne.product_template_value_ids._only_active()
            if not vals:
                continue
            selection = next((v for v in vals if v.id in choisi), vals[0])
            lignes.append({"ligne": ligne, "valeurs": vals, "selection": selection,
                           "code": ligne.attribute_id.mae_code or ""})

        prix = ""
        if produit:
            info = produit._get_combination_info(
                combination=request.env["product.template.attribute.value"].browse(
                    [l["selection"].id for l in lignes]))
            prix = format_amount(request.env, info["price"], request.website.currency_id)

        return request.render("website_mae_beauty.page_configurateur", {
            "produit": produit,
            "apercu": apercu,
            "cartes": cartes,
            "lignes": lignes,
            "prix": prix,
            "erreur": erreur,
            "additional_title": "Créer mes ongles",
        })

    @http.route("/configurateur/prix", type="json", auth="public", website=True)
    def configurateur_prix(self, valeurs=None, quantite=1, **kw):
        produit, _apercu = _produit_configurateur()
        if not produit:
            return {}
        combinaison = _combinaison(produit, valeurs or [])
        if combinaison is None:
            return {}
        try:
            quantite = max(1, min(QUANTITE_MAX, int(quantite)))
        except (TypeError, ValueError):
            quantite = 1
        info = produit._get_combination_info(combination=combinaison, add_qty=quantite)
        return {
            "prix": format_amount(request.env, info["price"] * quantite, request.website.currency_id),
        }

    @http.route("/configurateur/ajouter", type="http", auth="public", website=True,
                methods=["POST"], sitemap=False)
    def configurateur_ajouter(self, quantite="1", **post):
        produit = request.website.mae_produit_sur_mesure()  # jamais en aperçu : seulement s'il est en vente
        if not produit:
            return request.redirect("/configurateur")
        ids = [v for k, v in post.items() if k.startswith("ligne_")]
        combinaison = _combinaison(produit, ids)
        if combinaison is None:
            return request.redirect("/configurateur?erreur=selection")

        personnalisations = []
        for valeur in combinaison.filtered("is_custom"):
            texte = (post.get("libre_%s" % valeur.id) or "").strip()[:LONGUEUR_LIBRE_MAX]
            if not texte:
                return request.redirect("/configurateur?erreur=precision")
            personnalisations.append({
                "custom_product_template_attribute_value_id": valeur.id,
                "custom_value": texte,
            })
        try:
            quantite = max(1, min(QUANTITE_MAX, int(quantite)))
        except (TypeError, ValueError):
            quantite = 1

        commande = request.website.sale_get_order(force_create=True)
        if commande.state != "draft":
            request.website.sale_reset()
            commande = request.website.sale_get_order(force_create=True)
        commande._cart_update(
            product_id=produit.product_variant_id.id,
            add_qty=quantite,
            no_variant_attribute_value_ids=combinaison.ids,
            product_custom_attribute_values=personnalisations,
        )
        request.session["website_sale_cart_quantity"] = commande.cart_quantity
        return request.redirect("/shop/cart")


class MaeWebsiteSale(WebsiteSale):

    def product(self, product, category="", search="", **kwargs):
        # La fiche du produit sur mesure renvoie vers le configurateur (sauf pour l'équipe du site,
        # qui doit pouvoir modifier la fiche).
        sur_mesure = request.env.ref("website_mae_beauty.produit_sur_mesure", raise_if_not_found=False)
        if sur_mesure and product.id == sur_mesure.id \
                and not request.env.user.has_group("website.group_website_designer"):
            return request.redirect("/configurateur")
        return super().product(product, category=category, search=search, **kwargs)

from markupsafe import Markup

from odoo import fields, models


class ResCompany(models.Model):
    _inherit = "res.company"

    # Informations légales : laissées vides volontairement, à compléter par l'entreprise.
    mae_raison_sociale = fields.Char("Raison sociale / dénomination")
    mae_forme_juridique = fields.Char("Forme juridique", help="Ex. micro-entreprise, SASU, EURL…")
    mae_capital = fields.Char("Capital social")
    mae_rcs = fields.Char("Immatriculation (RCS / RNE)", help="Ex. RCS Ville 123 456 789")
    mae_directeur_publication = fields.Char("Directeur·rice de la publication")
    mae_hebergeur = fields.Text("Hébergeur du site", help="Nom, adresse et téléphone de l'hébergeur")
    mae_mediateur = fields.Text("Médiateur de la consommation",
                                help="Nom, site web et adresse du médiateur (obligatoire pour la vente aux particuliers)")
    mae_contact_rgpd = fields.Char("Contact données personnelles", help="E-mail pour exercer les droits RGPD")
    mae_adresse_retours = fields.Text("Adresse de retour des colis")

    def mae_champ(self, champ, libelle=None):
        """Valeur d'un champ pour les pages légales, ou un repère « [à compléter] » s'il est vide."""
        self.ensure_one()
        valeur = self[champ]
        if hasattr(valeur, "display_name"):
            valeur = valeur.display_name if valeur else False
        if valeur:
            return valeur
        libelle = libelle or self._fields[champ].string
        return Markup('<span class="mae_todo">[à compléter : %s]</span>') % libelle

    def mae_adresse(self):
        self.ensure_one()
        morceaux = [self.street, self.street2, " ".join(filter(None, [self.zip, self.city])),
                    self.country_id.name]
        adresse = ", ".join(m for m in morceaux if m)
        return adresse or Markup('<span class="mae_todo">[à compléter : adresse du siège]</span>')

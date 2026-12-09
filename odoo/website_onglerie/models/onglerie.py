from odoo import api, fields, models

CRENEAUX = [
    (f"{h:02d}:{m:02d}", f"{h:02d}h{m:02d}")
    for h in range(9, 19)
    for m in (0, 30)
]


class OnglerieCategorie(models.Model):
    _name = "onglerie.categorie"
    _description = "Catégorie de prestations"
    _order = "sequence, id"

    name = fields.Char("Catégorie", required=True, translate=True)
    sequence = fields.Integer(default=10)
    icone = fields.Char("Icône Font Awesome", default="fa-hand-paper-o",
                        help="Nom d'une icône Font Awesome 4, ex. fa-star")
    prestation_ids = fields.One2many("onglerie.prestation", "categorie_id", "Prestations")


class OngleriePrestation(models.Model):
    _name = "onglerie.prestation"
    _description = "Prestation de manucure"
    _order = "categorie_id, sequence, id"

    name = fields.Char("Prestation", required=True, translate=True)
    description = fields.Text("Description", translate=True)
    categorie_id = fields.Many2one("onglerie.categorie", "Catégorie", required=True, ondelete="restrict")
    sequence = fields.Integer(default=10)
    prix = fields.Float("Prix (€)", digits=(6, 2))
    a_partir_de = fields.Boolean("Prix « à partir de »")
    duree = fields.Integer("Durée (minutes)", default=45)
    populaire = fields.Boolean("Mise en avant sur l'accueil")
    active = fields.Boolean(default=True)

    def prix_affiche(self):
        self.ensure_one()
        prix = ("%.2f" % self.prix).replace(".", ",").replace(",00", "")
        return ("dès " if self.a_partir_de else "") + prix + " €"


class OnglerieRendezvous(models.Model):
    _name = "onglerie.rendezvous"
    _description = "Demande de rendez-vous"
    _order = "date_souhaitee desc, creneau desc, id desc"
    _rec_name = "nom"

    nom = fields.Char("Cliente", required=True)
    telephone = fields.Char("Téléphone", required=True)
    email = fields.Char("E-mail")
    prestation_id = fields.Many2one("onglerie.prestation", "Prestation", ondelete="set null")
    date_souhaitee = fields.Date("Date souhaitée", required=True)
    creneau = fields.Selection(CRENEAUX, "Heure souhaitée", required=True)
    message = fields.Text("Message")
    state = fields.Selection(
        [
            ("nouveau", "Nouvelle demande"),
            ("confirme", "Confirmé"),
            ("termine", "Terminé"),
            ("annule", "Annulé"),
        ],
        "Statut", default="nouveau", required=True,
    )
    prix = fields.Float(related="prestation_id.prix", string="Prix (€)")

    def action_confirmer(self):
        self.write({"state": "confirme"})

    def action_terminer(self):
        self.write({"state": "termine"})

    def action_annuler(self):
        self.write({"state": "annule"})

    def action_remettre_nouveau(self):
        self.write({"state": "nouveau"})

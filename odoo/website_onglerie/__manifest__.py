{
    "name": "Site Onglerie – Studio de manucure",
    "summary": "Site web clé en main pour un salon de manucure : accueil, prestations & tarifs, galerie, prise de rendez-vous en ligne.",
    "version": "18.0.1.0.0",
    "category": "Website/Website",
    "license": "LGPL-3",
    "author": "Onglerie",
    "depends": ["website"],
    "data": [
        "security/ir.model.access.csv",
        "data/prestations.xml",
        "data/menus.xml",
        "views/backend.xml",
        "views/templates.xml",
    ],
    "assets": {
        "web.assets_frontend": [
            "website_onglerie/static/src/scss/onglerie.scss",
        ],
    },
    "application": True,
    "installable": True,
}

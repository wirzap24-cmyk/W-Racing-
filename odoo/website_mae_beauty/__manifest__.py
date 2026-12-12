{
    "name": "MAÉ BEAUTY – Boutique en ligne",
    "summary": "Boutique e-commerce haut de gamme pour produits d'onglerie : identité MAÉ BEAUTY, "
               "accueil premium, catalogue, alertes de stock, pages légales et tableau de bord.",
    "version": "18.0.1.1.0",
    "category": "Website/eCommerce",
    "license": "LGPL-3",
    "author": "MAÉ BEAUTY",
    "depends": [
        "website_sale",          # boutique, panier, commande, compte client, commande invité
        "website_sale_stock",    # stock, « épuisé », numéros de suivi
        "website_sale_loyalty",  # codes promo, réductions, fidélité
        "website_mass_mailing",  # newsletter
        "payment_stripe",        # paiement sécurisé Stripe
    ],
    "data": [
        "data/website_data.xml",
        "data/catalogue_data.xml",
        "data/ir_cron.xml",
        "security/ir.model.access.csv",
        "data/configurateur_data.xml",
        "views/backend_views.xml",
        "views/layout_templates.xml",
        "views/homepage_templates.xml",
        "views/shop_templates.xml",
        "views/legal_templates.xml",
        "views/configurateur_templates.xml",
        "views/configurateur_backend.xml",
    ],
    "assets": {
        "web.assets_frontend": [
            "website_mae_beauty/static/src/scss/fonts.scss",
            "website_mae_beauty/static/src/scss/mae_beauty.scss",
            "website_mae_beauty/static/src/js/mae_beauty.js",
            "website_mae_beauty/static/src/js/configurateur.js",
        ],
    },
    "post_init_hook": "post_init_hook",
    "application": True,
    "installable": True,
}

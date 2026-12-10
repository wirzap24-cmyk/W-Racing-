def post_init_hook(env):
    """Réglages de la boutique appliqués une seule fois, à l'installation."""
    # Prix barré (prix promotionnel) visible par tous les visiteurs
    comparaison = env.ref("website_sale.group_product_price_comparison")
    for xmlid in ("base.group_user", "base.group_portal", "base.group_public"):
        env.ref(xmlid).write({"implied_ids": [(4, comparaison.id)]})
    # Variantes (couleur, contenance, taille) dans les fiches produits
    env.ref("base.group_user").write({"implied_ids": [(4, env.ref("product.group_product_variant").id)]})
    # Pas de liens de réseaux sociaux fictifs : ils sont à renseigner dans les paramètres du site
    env["website"].search([]).write({
        "social_facebook": False, "social_twitter": False, "social_linkedin": False,
        "social_youtube": False, "social_github": False, "social_instagram": False,
        "social_tiktok": False,
    })
    # Nom commercial de la boutique (la raison sociale reste à compléter dans Informations légales)
    societe = env.ref("base.main_company")
    if societe.name in ("My Company", "YourCompany", "Mon entreprise"):
        societe.name = "MAÉ BEAUTY"
    # Le mode « Livraison standard » gratuit créé par Odoo n'est pas proposé tant que vous ne l'avez pas configuré
    gratuit = env.ref("delivery.free_delivery_carrier", raise_if_not_found=False)
    if gratuit:
        gratuit.is_published = False
    env["product.template"]._mae_cron_popularite()

#!/bin/bash
# Sauvegarde complète : base de données + fichiers (photos, pièces jointes).
# À lancer chaque nuit, par exemple avec : crontab -e  →  30 3 * * * /chemin/odoo/deploy/sauvegarde.sh
# Conservez aussi une copie HORS du serveur (stockage externe, autre fournisseur).
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a
BASE="${MAE_BASE:-maebeauty}"
DOSSIER="${MAE_DOSSIER_SAUVEGARDES:-./sauvegardes}"
GARDER_JOURS="${MAE_GARDER_JOURS:-14}"
DATE=$(date +%Y-%m-%d_%H%M)
mkdir -p "$DOSSIER"

docker compose exec -T db pg_dump -U odoo -Fc "$BASE" > "$DOSSIER/${BASE}_${DATE}.dump"
docker compose exec -T odoo tar -czf - -C /var/lib/odoo "filestore/$BASE" > "$DOSSIER/${BASE}_${DATE}_fichiers.tar.gz"

find "$DOSSIER" -type f -mtime +"$GARDER_JOURS" -delete
echo "Sauvegarde terminée : $DOSSIER/${BASE}_${DATE}.*"

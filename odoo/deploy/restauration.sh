#!/bin/bash
# Restaure une sauvegarde créée par sauvegarde.sh
# Usage : ./restauration.sh sauvegardes/maebeauty_2026-01-01_0330.dump sauvegardes/maebeauty_2026-01-01_0330_fichiers.tar.gz
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a
BASE="${MAE_BASE:-maebeauty}"
DUMP="$1"; FICHIERS="$2"
read -r -p "La base « $BASE » actuelle va être REMPLACÉE. Continuer ? (oui/non) " ok
[ "$ok" = "oui" ] || exit 1
docker compose stop odoo
docker compose exec -T db dropdb -U odoo --if-exists "$BASE"
docker compose exec -T db createdb -U odoo "$BASE"
docker compose exec -T db pg_restore -U odoo -d "$BASE" --no-owner < "$DUMP"
docker compose run --rm -T --entrypoint bash odoo -c "rm -rf /var/lib/odoo/filestore/$BASE && mkdir -p /var/lib/odoo/filestore && tar -xzf - -C /var/lib/odoo" < "$FICHIERS"
docker compose start odoo
echo "Restauration terminée."

#!/bin/bash
# Génère la configuration d'Odoo à partir des variables d'environnement (.env), puis lance Odoo.
# Aucun secret n'est écrit dans le dépôt.
set -euo pipefail
: "${POSTGRES_PASSWORD:?}" "${ODOO_MASTER_PASSWORD:?}"
CONF=/tmp/odoo.conf
cat > "$CONF" <<CONF
[options]
addons_path = /mnt/extra-addons,/usr/lib/python3/dist-packages/odoo/addons
data_dir = /var/lib/odoo
db_host = db
db_port = 5432
db_user = odoo
db_password = ${POSTGRES_PASSWORD}
db_name = ${MAE_BASE:-maebeauty}
dbfilter = ^${MAE_BASE:-maebeauty}$
list_db = False
admin_passwd = ${ODOO_MASTER_PASSWORD}
proxy_mode = True
workers = ${ODOO_WORKERS:-2}
max_cron_threads = 1
limit_time_cpu = 600
limit_time_real = 1200
limit_memory_soft = 1610612736
limit_memory_hard = 2147483648
gevent_port = 8072
without_demo = all
email_from = ${MAE_EMAIL_FROM:-}
smtp_server = ${SMTP_SERVER:-localhost}
smtp_port = ${SMTP_PORT:-587}
smtp_user = ${SMTP_USER:-}
smtp_password = ${SMTP_PASSWORD:-}
smtp_ssl = ${SMTP_SSL:-starttls}
CONF
exec odoo -c "$CONF" "$@"

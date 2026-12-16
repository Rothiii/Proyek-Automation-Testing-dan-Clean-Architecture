#!/bin/sh
set -e

# Port publik dari platform (Render) untuk nginx; Node.js selalu di 3000.
export PUBLIC_PORT="${PORT:-10000}"

npm run migrate up

PORT=3000 node src/app.js &

envsubst '${PUBLIC_PORT}' < /etc/nginx/nginx.prod.conf.template > /etc/nginx/nginx.conf

exec nginx -g 'daemon off;'

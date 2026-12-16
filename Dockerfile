FROM node:22-alpine AS base

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

FROM node:22-alpine AS production

WORKDIR /app
ENV NODE_ENV=production

# nginx + envsubst untuk template konfigurasi.
RUN apk add --no-cache nginx gettext

COPY package*.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/src ./src
COPY --from=base /app/migrations ./migrations
COPY nginx.prod.conf.template /etc/nginx/nginx.prod.conf.template
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 10000

CMD ["docker-entrypoint.sh"]

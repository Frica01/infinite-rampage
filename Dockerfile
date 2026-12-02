FROM node:22-alpine AS build
WORKDIR /game
COPY package.json package-lock.json ./
COPY scripts/install-build-deps.sh ./scripts/install-build-deps.sh
RUN sh scripts/install-build-deps.sh
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /game/dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
EXPOSE 80

# Build-only deterministic asset stage; no Python or research tooling in runtime.
FROM python:3.13.5-slim AS possibility-assets
WORKDIR /source
RUN python -m pip install --no-cache-dir numpy==2.3.5 scipy==1.17.0 scikit-image==0.26.0 trimesh==4.11.1 Pillow==12.3.0
COPY experiments/possibility-ii/ ./experiments/possibility-ii/
COPY experiments/possibility-iii/ ./experiments/possibility-iii/
COPY scripts/prepare-playable-assets.sh ./scripts/prepare-playable-assets.sh
RUN sh scripts/prepare-playable-assets.sh /out

FROM node:22-alpine AS build
WORKDIR /game
COPY package.json package-lock.json ./
COPY scripts/install-build-deps.sh ./scripts/install-build-deps.sh
RUN sh scripts/install-build-deps.sh
COPY . .
COPY --from=possibility-assets /out/ ./public/possibility-assets/
RUN npm run build

FROM nginx:alpine
COPY --from=build /game/dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
EXPOSE 80

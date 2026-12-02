FROM node:22-alpine AS build
WORKDIR /game
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /game/dist/ /usr/share/nginx/html/
EXPOSE 80

FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_DIRECTUS_URL
ARG VITE_ASSETS_URL
ARG VITE_TEAM_API_TOKEN
ENV VITE_DIRECTUS_URL=$VITE_DIRECTUS_URL
ENV VITE_ASSETS_URL=$VITE_ASSETS_URL
ENV VITE_TEAM_API_TOKEN=$VITE_TEAM_API_TOKEN
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]


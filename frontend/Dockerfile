FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build-time env vars – Vite bakes these into the static bundle.
# Pass VITE_AUTH_MODE=local (default) to skip Keycloak entirely.
# In Railway, override VITE_API_URL with your backend's public URL.
ARG VITE_AUTH_MODE=local
ARG VITE_API_URL=http://localhost:3001
ARG VITE_KEYCLOAK_URL=http://localhost:8080
ARG VITE_KEYCLOAK_REALM=ivr-realm
ARG VITE_KEYCLOAK_CLIENT_ID=ivr-frontend

ENV VITE_AUTH_MODE=$VITE_AUTH_MODE
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_KEYCLOAK_URL=$VITE_KEYCLOAK_URL
ENV VITE_KEYCLOAK_REALM=$VITE_KEYCLOAK_REALM
ENV VITE_KEYCLOAK_CLIENT_ID=$VITE_KEYCLOAK_CLIENT_ID

RUN npm run build

FROM nginx:alpine AS runner

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

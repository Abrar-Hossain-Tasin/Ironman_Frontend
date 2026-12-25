# The website as a container that passes /api/v1 on to the backend, see rewrites in next.config.mjs.
# Both addresses are needed when it is built, for example:
#   docker build --build-arg NEXT_PUBLIC_API_URL=https://www.shop.com/api/v1 --build-arg BACKEND_URL=http://backend:8080 .
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_API_URL
ARG BACKEND_URL
# "false" only to try the container on the own computer, where the address is localhost
ARG STRICT_ENV_VALIDATION=true
ENV FOR_CONTAINER=true NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ARG BACKEND_URL
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 BACKEND_URL=$BACKEND_URL
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]

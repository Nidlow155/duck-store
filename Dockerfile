FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY . .
# When set, the login window lists the demo accounts.
ARG VITE_SHOW_DEMO_ACCOUNTS
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --omit=dev --workspace backend
COPY backend/drizzle backend/drizzle
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/frontend/dist frontend/dist
ENV WEB_DIR=/app/frontend/dist
USER node
EXPOSE 3000
CMD ["node", "backend/dist/server.js"]

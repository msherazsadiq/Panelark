FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY format/package.json format/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY format/package.json format/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --omit=dev -w backend -w format && npm cache clean --force
COPY format format
COPY backend backend
COPY --from=build /app/frontend/dist frontend/dist
USER node
EXPOSE 8080
CMD ["node", "backend/src/main.ts"]

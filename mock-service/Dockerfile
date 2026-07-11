FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache curl

COPY mock-service/package*.json ./

RUN npm install

COPY mock-service/tsconfig.json ./
COPY mock-service/src ./src/

RUN npm run build

EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:4000/health || exit 1

CMD ["node", "dist/index.js"]

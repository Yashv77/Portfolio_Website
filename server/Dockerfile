FROM node:20-alpine

WORKDIR /app

COPY server/package.json ./package.json
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY server/src ./src
COPY server/seed ./seed
COPY docs/LLM_PORTFOLIO_UPDATE_GUIDE.md ./LLM_PORTFOLIO_UPDATE_GUIDE.md

RUN mkdir -p /app/data && chown -R node:node /app

ENV NODE_ENV=production
ENV PORT=5050
ENV DATA_DIR=/app/data

EXPOSE 5050

CMD ["node", "src/index.js"]

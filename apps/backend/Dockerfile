FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json prisma.config.ts ./
COPY prisma/ ./prisma/
RUN npm install
COPY . .
RUN npx prisma generate && npm run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN addgroup --system --gid 1001 app && adduser --system --uid 1001 app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./
USER app
EXPOSE 4000
ENV NODE_ENV=production
CMD ["node", "dist/index.js"]

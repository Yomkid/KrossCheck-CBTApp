FROM node:22-bookworm-slim

WORKDIR /app

# Dependencies required by Chromium/Puppeteer and Prisma.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    openssl \
    fonts-liberation \
    libasound2 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libgbm1 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libxshmfence1 \
    libxss1 \
    libxtst6 \
    xdg-utils \
    && rm -rf /var/lib/apt/lists/*

# Install exact locked backend dependencies.
COPY krosscheck-cbt-backend/package*.json ./
RUN npm ci

# Copy backend source, Prisma schema and templates.
COPY krosscheck-cbt-backend/ ./

# Generate Prisma Client and compile NestJS.
# Database migrations are deliberately excluded from image building.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate \
    && npx nest build \
    && npm run copy-templates \
    && npm prune --omit=dev \
    && mkdir -p dist/uploads receipts

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

CMD ["node", "dist/src/main.js"]
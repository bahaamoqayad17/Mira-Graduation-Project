# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS build
ARG APP_ENV
ARG API_URL
ARG IMAGE_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_INDEX_SITE
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ENV APP_ENV=${APP_ENV}
ENV API_URL=${API_URL}
ENV IMAGE_URL=${IMAGE_URL}
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_INDEX_SITE=${NEXT_PUBLIC_INDEX_SITE}
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM node:22-alpine AS runtime
ARG APP_ENV
ARG API_URL
ARG IMAGE_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_INDEX_SITE
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV APP_ENV=${APP_ENV}
ENV API_URL=${API_URL}
ENV IMAGE_URL=${IMAGE_URL}
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_INDEX_SITE=${NEXT_PUBLIC_INDEX_SITE}
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/next.config.ts ./next.config.ts

EXPOSE 3000
USER nextjs

CMD ["npm", "run", "start", "--", "-p", "3000"]

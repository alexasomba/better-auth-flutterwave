FROM node:22.23.5-bookworm-slim

WORKDIR /app
RUN corepack enable && chown node:node /app
COPY --chown=node:node . .
USER node
RUN --mount=type=cache,id=better-auth-demo-pnpm,target=/home/node/.local/share/pnpm/store,uid=1000,gid=1000 \
    CI=true pnpm --filter better-auth-flutterwave --filter './examples/tanstack...' install --frozen-lockfile && \
    pnpm exec vp pack

WORKDIR /app/examples/tanstack
EXPOSE 3000

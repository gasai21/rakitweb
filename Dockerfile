# RakitWeb — Dockerfile multi-stage.
# Versi dipatok supaya lingkungan semua orang sama persis:
#   Rust 1.85 · wasm-pack 0.13.1 · Node 22 · nginx 1.27
# Naikkan versi di sini saja, lalu catat di docs/progress.md.

# ---- Tahap 1: compile mesin Rust -> WebAssembly ----
FROM rust:1.85-slim-bookworm AS engine
RUN rustup target add wasm32-unknown-unknown \
 && apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
 && curl -sSfL https://github.com/rustwasm/wasm-pack/releases/download/v0.13.1/wasm-pack-v0.13.1-x86_64-unknown-linux-musl.tar.gz \
    | tar -xz -C /usr/local/bin --strip-components=1 wasm-pack-v0.13.1-x86_64-unknown-linux-musl/wasm-pack \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /build
COPY crates/engine ./crates/engine
RUN wasm-pack build crates/engine --target web --release \
      --out-dir /build/apps/web/src/wasm

# ---- Tahap 2: build editor React ----
FROM node:22-bookworm-slim AS web-build
WORKDIR /build/apps/web
COPY apps/web/package.json ./
RUN npm install
COPY apps/web ./
COPY --from=engine /build/apps/web/src/wasm ./src/wasm
RUN npm run build

# ---- Tahap dev: editor + watch mode (dipakai docker-compose) ----
FROM node:22-bookworm-slim AS dev
WORKDIR /app/apps/web
COPY apps/web/package.json ./
RUN npm install
COPY apps/web ./
COPY --from=engine /build/apps/web/src/wasm ./src/wasm
EXPOSE 5173
CMD ["npm", "run", "dev"]

# ---- Tahap akhir: image kecil berisi file statis ----
FROM nginx:1.27-alpine AS produksi
COPY --from=web-build /build/apps/web/dist /usr/share/nginx/html
EXPOSE 80

FROM node:24-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl unzip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
# The bundled ONNX CPU runtime is sufficient; skip the optional CUDA download.
RUN ONNXRUNTIME_NODE_INSTALL=skip npm ci --omit=dev \
    && mkdir -p node_modules/@huggingface/transformers/.cache \
    && chown -R node:node node_modules/@huggingface/transformers/.cache

COPY src ./src
COPY scripts ./scripts
COPY migrations ./migrations

USER node
EXPOSE 3000
CMD ["node", "scripts/server.js"]

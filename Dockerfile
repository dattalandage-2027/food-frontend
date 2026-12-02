# Single-stage: Bun installs, builds, and serves the React application.

# FROM selects an image containing Bun.
FROM oven/bun:1.4.4-alpine

# WORKDIR selects /app inside the image.
WORKDIR /app

# COPY moves dependency files first so installation can be cached.
COPY package.json bun.lock ./

# RUN installs dependencies exactly as recorded in bun.lock.
RUN bun install --frozen-lockfile

# COPY moves configuration and source files into the image.
COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY src ./src

# RUN performs the real React build and creates /app/dist.
RUN bun run build

# EXPOSE documents Vite preview port 4173.
EXPOSE 4173

# USER prevents the application from running as root.
USER bun

# CMD serves the built dist folder with Vite preview.
CMD ["bunx", "vite", "preview", "--host", "0.0.0.0", "--port", "4173"]

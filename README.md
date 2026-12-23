# Food Frontends

Frontend application for the food platform.

## Responsibilities

- Customer-facing web interface
- Authentication and API integration
- Restaurant, menu, cart, and order experiences
- Frontend tests and production build

## Related repositories

- `food-backend` — application APIs and business logic
- `jenkins-pipelines` — CI/CD pipeline definitions
- `k8s-gitops` — Kubernetes deployment configuration
- `devops-engineering-docs` — architecture and operational documentation

## Getting started

Application setup, development commands, environment variables, and testing instructions will be added when the frontend stack is initialized.

## Stack

- React and TypeScript
- Vite
- Vitest and Testing Library
- Lucide icons

## Features

- Restaurant discovery and search
- Restaurant menus and shopping cart
- Order creation and dummy payment checkout
- Dineout-style restaurant discovery and table reservations
- Name and email contact form, saved through the backend API
- Responsive desktop and mobile layouts

## Local development

```bash
cp .env.example .env
bun install
bun run dev
```

The frontend defaults to `http://localhost:3000` for its API. Set `VITE_API_URL` to use another backend URL.

## Quality checks

```bash
bun run typecheck
bun run test
bun run build
```

## Docker image

`Dockerfile` is a simple single-stage learning example. It builds React and serves
the result with Vite preview on port 4173.

```bash
docker build --tag food-frontend:local .
docker run --rm --publish 4173:4173 food-frontend:local
```

The production-style example builds with Bun and copies only `dist` into an
unprivileged Nginx runtime:

```bash
docker build \
  --file Dockerfile.multistage \
  --tag food-frontend:multistage \
  .

docker run --rm --publish 8080:8080 food-frontend:multistage
```

The production Docker build passes `VITE_API_URL=https://api.tempa.space` so the
browser calls the separate backend domain. The Jenkins `food-frontend-env`
credential can still provide other build settings. Vite variables are compiled
into public browser JavaScript, so they must never contain secrets.

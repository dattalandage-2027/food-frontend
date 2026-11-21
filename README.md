# Food Frontend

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
bun test
bun run build
```

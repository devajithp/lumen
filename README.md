# Lumen

A photo and video sharing app where users post media and interact with likes and comments.

I'm building it to learn DevOps (Docker, CI/CD, deployment, monitoring) on a realistic full-stack project, aiming for a forward deployed engineer role.

## Stack

| Part            | Technology                               |
| --------------- | ---------------------------------------- |
| Frontend        | Next.js (App Router), TypeScript         |
| Backend         | Node.js, Express, REST API, TypeScript   |
| Database        | MongoDB                                  |
| Media storage   | Not chosen yet (Amazon S3 is one option) |
| Background jobs | BullMQ + Redis                           |
| Containers      | Docker, Docker Compose                   |
| CI/CD           | GitHub Actions                           |

## Planned structure

```
apps/
  web/       Next.js frontend
  api/       Express API
packages/
  shared/    TypeScript types shared by web and api
```

This is a monorepo. Each app has its own Dockerfile and is built and deployed separately.

## Status

Early setup. The plan is tracked in Jira (project KAN), grouped into epics:
Project Setup, Docker, CI/CD, Deployment, Auth, Posts and Media, Interactions,
Frontend and Design, Testing, Observability, and Advanced.

## Running locally

You need Docker with Docker Compose 2.24 or newer. From the project root:

```bash
cp .env.example .env   # then set your own MongoDB password
docker compose up --build
```

| Service | Address                      |
| ------- | ---------------------------- |
| Web     | http://localhost:3000        |
| API     | http://localhost:4000/health |
| MongoDB | `localhost:27017`            |

The web page shows "API: ok" when everything is connected.

This setup is for development only.

After changing code, run `docker compose up --build` again to rebuild the images.

### Stopping

```bash
docker compose down     # stop and remove the containers, keep the database
docker compose down -v  # also delete the database
```

### Environment variables

With Docker, only the root `.env` file is required. To run an app without Docker, copy its example file and start MongoDB with `docker compose up -d mongo`:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

## Contributing workflow

- Work on a feature branch, never directly on `main`.
- Open a pull request; CI must pass before merging.

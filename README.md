# Lumen

A photo and video sharing app where users post media and interact with likes and comments.

I'm building it to learn DevOps (Docker, CI/CD, deployment, monitoring) on a realistic full-stack project, aiming for a forward deployed engineer role.

## Stack

| Part            | Technology                                   |
| --------------- | -------------------------------------------- |
| Frontend        | Next.js (App Router), TypeScript             |
| Backend         | Node.js, Express, REST API, TypeScript       |
| Database        | MongoDB                                      |
| Media storage   | S3-compatible object storage (MinIO locally) |
| Background jobs | BullMQ + Redis                               |
| Containers      | Docker, Docker Compose                       |
| CI/CD           | GitHub Actions                               |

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

Not available yet. Instructions will be added when the Docker Compose setup is done.

## Contributing workflow

- Work on a feature branch, never directly on `main`.
- Open a pull request; CI must pass before merging.

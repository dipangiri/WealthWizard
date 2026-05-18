# WealthWizard Deployment

Recommended host: Render Web Service with Docker.

## Before Deploying

1. Push this project to GitHub.
2. Make sure the repository root contains `package.json` and `render.yaml`.
3. Use the `main` branch for the version you want employers to see.

## Deploy On Render

1. Go to https://render.com and sign in.
2. Click **New** > **Blueprint**.
3. Connect the GitHub repo that contains this project.
4. Keep the default blueprint path as `render.yaml`.
5. Click **Deploy Blueprint**.
6. When deployment finishes, Render gives you a URL like:

   `https://wealthwizard.onrender.com`

Use that URL in your job applications.

## Manual Render Settings

If you choose **New** > **Web Service** instead of Blueprint, use:

- Runtime: Docker
- Dockerfile Path: `./Dockerfile`
- Health Check Path: `/health`

Render supplies the `PORT` environment variable automatically.

## Demo Data Note

This version uses a Java backend with an H2 SQL database stored under `data/`. It is good for a portfolio demo. On free ephemeral hosting, records can reset after redeploys or instance rebuilds. For a production-style portfolio upgrade, connect the Java backend to a managed Postgres database.

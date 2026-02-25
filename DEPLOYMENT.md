# IVR Admin Console — Railway Deployment Guide

This guide walks you through deploying the full IVR Admin Console stack to
**Railway.app** for free (no local Docker required).

---

## What you'll deploy

| Service  | Technology      | Railway type        |
|----------|-----------------|---------------------|
| Backend  | NestJS + Prisma | Docker (Dockerfile) |
| Frontend | React + nginx   | Docker (Dockerfile) |
| Database | PostgreSQL 15   | Railway Add-on      |
| Cache    | Redis 7         | Railway Add-on      |

> **No Keycloak needed** — the app uses built-in JWT auth (`AUTH_MODE=local`).
> Demo users: `admin / admin123`, `editor / editor123`, `approver / approver123`, `viewer / viewer123`.

---

## Prerequisites

- **GitHub account** (free)
- **Railway account** — sign up at https://railway.app using your GitHub account (free $5/month credit, no card required)

---

## Step 1 — Push the code to GitHub

Open a terminal (Windows PowerShell or Git Bash) and run:

```bash
cd C:\Users\aksra\Kranti-CC\ivr-admin-console

# Initialise git (skip if already done)
git init
git add .
git commit -m "Initial commit: IVR Admin Console"

# Create a new repo on GitHub and push
# Replace YOUR_GITHUB_USERNAME with your actual username
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/ivr-admin-console.git
git branch -M main
git push -u origin main
```

> **Tip**: You can also create the repo first at https://github.com/new, then add the remote.

---

## Step 2 — Create a Railway project

1. Go to https://railway.app/dashboard and click **"New Project"**.
2. Choose **"Empty project"**.
3. Click the project name at the top and rename it to `ivr-admin-console`.

---

## Step 3 — Add PostgreSQL database

1. In your Railway project, click **"+ New"** → **"Database"** → **"Add PostgreSQL"**.
2. Railway provisions a Postgres 15 instance automatically.
3. Click on the Postgres service → **Variables** tab.
4. Copy the value of **`DATABASE_URL`** — you'll need it in Step 5.

---

## Step 4 — Add Redis cache

1. Click **"+ New"** → **"Database"** → **"Add Redis"**.
2. Railway provisions Redis automatically.
3. Click on the Redis service → **Variables** tab.
4. Copy the value of **`REDIS_URL`** — you'll need it in Step 5.

---

## Step 5 — Deploy the Backend

### 5a. Add the backend service

1. Click **"+ New"** → **"GitHub Repo"**.
2. Select your `ivr-admin-console` repository.
3. Railway will detect multiple services. When asked, set:
   - **Root Directory**: `backend`
4. Click **"Deploy"**. Railway will find the `backend/Dockerfile` automatically.

### 5b. Set backend environment variables

Click on the backend service → **Variables** tab → **"Raw Editor"** and paste:

```env
AUTH_MODE=local
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_STRING_AT_LEAST_32_CHARS
DATABASE_URL=<paste the DATABASE_URL you copied from Step 3>
REDIS_URL=<paste the REDIS_URL you copied from Step 4>
PORT=3001
NODE_ENV=production
UPLOAD_DIR=./uploads
```

> **Generate a secure JWT_SECRET**: run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` in your terminal.

Click **"Save"** — Railway will redeploy automatically.

### 5c. Note the backend public URL

Click on the backend service → **Settings** → scroll to **"Networking"** → click **"Generate Domain"**.
You'll get a URL like `https://ivr-backend-production-xxxx.up.railway.app`.
**Copy this URL** — you need it for the frontend in Step 6.

---

## Step 6 — Deploy the Frontend

### 6a. Add the frontend service

1. In the same Railway project, click **"+ New"** → **"GitHub Repo"**.
2. Select the same `ivr-admin-console` repository again.
3. Set:
   - **Root Directory**: `frontend`
4. Click **"Deploy"**.

### 6b. Set frontend build variables

Click on the frontend service → **Variables** tab → **"Raw Editor"** and paste:

```env
VITE_AUTH_MODE=local
VITE_API_URL=https://ivr-backend-production-xxxx.up.railway.app
```

> Replace `https://ivr-backend-production-xxxx.up.railway.app` with the actual URL from Step 5c.

> ⚠️ **Important**: `VITE_*` variables are baked into the frontend bundle **at build time**.
> After saving these variables Railway will automatically trigger a rebuild.

### 6c. Generate the frontend domain

Click on the frontend service → **Settings** → **"Networking"** → **"Generate Domain"**.
You'll get a URL like `https://ivr-frontend-production-yyyy.up.railway.app`.

---

## Step 7 — Set the backend FRONTEND_URL (CORS)

Go back to the **backend** service → **Variables** → add:

```env
FRONTEND_URL=https://ivr-frontend-production-yyyy.up.railway.app
```

> Replace with your actual frontend Railway URL from Step 6c.

Click **"Save"** — Railway will redeploy the backend.

---

## Step 8 — Wait for first-time database seed

On the very first deployment the backend:
1. Runs `prisma migrate deploy` (applies all migrations)
2. Detects an empty database and runs the seed script (loads demo data)

Watch it in the backend service → **Logs** tab. You should see:

```
Running database migrations...
Seeding database (if empty)...
Seeding...
Database seeded successfully
Starting application...
```

This takes 2–3 minutes on the first deploy.

---

## Step 9 — Open your live app 🎉

Visit your frontend Railway URL (from Step 6c).

You should see the **IVR Admin Console login page**.
Log in with any demo account:

| Username   | Password      | Role      |
|------------|---------------|-----------|
| `admin`    | `admin123`    | Full access |
| `editor`   | `editor123`   | Create/edit messages & HOO |
| `approver` | `approver123` | Approve/reject promotions |
| `viewer`   | `viewer123`   | Read-only |

---

## Troubleshooting

### Backend fails to start
- Check the **Logs** tab for errors.
- Most common cause: wrong `DATABASE_URL`. Re-copy it from the Postgres service's Variables tab.
- Ensure `PORT=3001` is set in backend Variables.

### Frontend shows blank page or 404 errors
- Ensure `VITE_API_URL` is set to the correct backend URL (no trailing slash).
- Check that Railway triggered a **rebuild** after you set the variables (a full re-deploy, not just a restart — look for the "Building" step in the deploy logs).

### CORS errors in browser console
- Ensure `FRONTEND_URL` in the backend matches **exactly** the frontend Railway URL (no trailing slash).

### Seed didn't run
- SSH into the backend or redeploy to trigger it. The seed only runs once (when the database is empty).

---

## Updating the app

Whenever you push to the `main` branch on GitHub, Railway automatically rebuilds and redeploys both services.

```bash
git add .
git commit -m "Your change description"
git push origin main
```

---

## Local development (optional)

If you want to run it locally with Docker:

```bash
cd C:\Users\aksra\Kranti-CC\ivr-admin-console

# Start Docker Desktop first, then:
docker compose up -d --build
```

Wait ~2 minutes for first-time setup, then visit:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api
- **Swagger docs**: http://localhost:3001/api/docs

---

## Architecture overview

```
Browser
  │
  ├── Frontend (Railway / localhost:3000)
  │     └── nginx serves React SPA
  │           └── VITE_API_URL → calls backend directly
  │
  └── Backend (Railway / localhost:3001)
        ├── POST /api/auth/login   ← local JWT auth
        ├── GET/POST /api/messages
        ├── GET/POST /api/hours-of-operation
        ├── GET/POST /api/phone-numbers
        ├── GET  /api/approvals
        ├── GET  /api/audit
        ├── GET  /api/active-config  ← IVR system integration
        └── GET  /api/health
              │
              ├── PostgreSQL (Railway Add-on)
              └── Redis      (Railway Add-on)
```

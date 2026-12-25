# Braindump — Infrastructure

> This is the plan for hosting Braindump. Nothing here is deployed yet. Storage, email, Sentry, the
> GitHub Actions workflows and rate limiting are not set up.

## Architecture Overview

```
User → Vercel (Next.js) → Supabase (PostgreSQL)
                      ↘ → S3/R2 (media storage)
                      ↘ → Resend (email)
                      ↘ → Sentry (monitoring)
```

---

## Environments

| Environment | Purpose | URL |
|-------------|---------|-----|
| **Local** | Development | `localhost:3000` |
| **Preview** | PR deploys | `pr-<num>.braindump.app` |
| **Production** | Live app | `app.braindump.app` |

---

## Supabase (PostgreSQL)

### Setup
```bash
# Install CLI
npm i -g supabase

# Start local Supabase
supabase start

# Link to remote project
supabase link --project-ref <supabase-project-ref>

# Generate types for TypeScript
supabase gen types typescript --project-ref <ref> > supabase/types.ts
```

### Database Migrations
```bash
# Create migration
supabase migration new add_links_table

# Apply pending migrations
supabase db push

# Reset local DB
supabase db reset

# Pull schema from remote
supabase db pull
```

### Prisma Integration
```bash
# Init Prisma
npx prisma init

# Generate from schema
npx prisma generate

# Create migration
npx prisma migrate dev --name init

# Push to DB (dev)
npx prisma db push

# Deploy migration (prod). First remove prisma/migrations/ from .gitignore and commit the migrations.
npx prisma migrate deploy
```

### Supabase Features Used
- **PostgreSQL**: Primary database
- **Row Level Security (RLS)**: Closes the public Supabase API (see Security); the app itself checks who owns what
- **Storage**: File storage for thumbnails/favicons
- **Realtime**: Future real-time collaboration
- **Auth**: Alternative to Auth.js (if we switch)

---

## Vercel (Hosting)

### Setup
```bash
npm i -g vercel

# Login
vercel login

# Deploy
vercel deploy

# Set production alias
vercel alias set <deploy-url> app.braindump.app
```

### Environment Variables
```env
# .env (local; Prisma does not read .env.local)
DATABASE_URL=postgresql://...
AUTH_SECRET=...
AUTH_GOOGLE_ID=...
AUTH_GOOGLE_SECRET=...
AUTH_GITHUB_ID=...
AUTH_GITHUB_SECRET=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
S3_BUCKET=braindump-media
S3_REGION=us-east-1
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
RESEND_API_KEY=...
OPENAI_API_KEY=...
```

### Vercel Configuration (`vercel.json`)
```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "regions": ["iad1"],
  "env": {
    "NEXT_PUBLIC_APP_URL": "https://app.braindump.app"
  }
}
```

### Vercel Environment Variables (dashboard)
Set all `*_SECRET`, `*_KEY`, and `DATABASE_URL` in Vercel dashboard.

---

## AWS S3 / Cloudflare R2 (Storage)

### Option A: Cloudflare R2 (Recommended — no egress fees)
```bash
# Install wrangler
npm i -g wrangler

# Login
wrangler login

# Create bucket
wrangler r2 bucket create braindump-media

# Upload file
wrangler r2 object put braindump-media/<key> --body <file>

# Get URL
wrangler r2 object get braindump-media/<key> --file -
```

### Option B: AWS S3
```bash
# Install AWS CLI
aws configure

# Create bucket
aws s3 mb s3://braindump-media

# Set CORS
aws s3api put-bucket-cors --bucket braindump-media --cors-configuration '{
  "CORSRules": [{
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedHeaders": ["*"]
  }]
}'

# Upload
aws s3 cp file.png s3://braindump-media/
```

### TypeScript Client
```typescript
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY!,
    secretAccessKey: process.env.S3_SECRET_KEY!,
  },
});

// For R2, override endpoint
// s3.endpoint = `https://<account-id>.r2.cloudflareservices.com`;

export async function uploadFile(key: string, body: Buffer, contentType: string) {
  await s3.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET!,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
  return `https://${process.env.S3_BUCKET}.s3.${process.env.S3_REGION}.amazonaws.com/${key}`;
}
```

---

## Resend (Email)

```bash
# Get API key from resend.com/dashboard
# Set in env: RESEND_API_KEY=re_xxx
```

```typescript
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

await resend.emails.send({
  from: "braindump.app <hello@braindump.app>",
  to: "user@example.com",
  subject: "Welcome to Braindump",
  html: "<p>Your braindump is ready!</p>",
});
```

---

## Sentry (Monitoring)

Not installed. To add it:

```bash
# Install
npm i @sentry/nextjs

# Initialize
npx @sentry/wizard@latest -i nextjs

# In sentry.client.config.ts
import * as Sentry from "@sentry/nextjs";
Sentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN! });

# In sentry.edge.config.ts + sentry.server.config.ts
import * as Sentry from "@sentry/nextjs";
Sentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN! });
```

---

## GitHub Actions (CI/CD)

### `.github/workflows/ci.yml`
```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint

  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npx prisma generate
      - run: npm run typecheck

  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_DB: braindump_test
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npx prisma generate
      - env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/braindump_test
        run: npx prisma migrate deploy
      - run: npm test

  deploy:
    needs: [lint, typecheck, test]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - uses: vercel/action@v4
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

### `.github/workflows/preview.yml`
```yaml
name: Preview Deploy

on:
  pull_request:

jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: vercel/cli@v14
        id: vercel
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
        with:
          args: --name braindump-preview --target pr-${{ github.event.pull_request.number }}
      - run: echo "Preview URL: https://${{ steps.vercel.outputs.VERCEL_PREVIEW_DOMAIN }}"
```

---

## Domain & DNS

```
# DNS Records
app.braindump.app    CNAME    <vercel-deployment>.vercel.app
www.braindump.app     CNAME    app.braindump.app
hello.braindump.app   CNAME    cname.resend.com
```

---

## Security

### Row Level Security (RLS)

The app connects with Prisma and Auth.js, not Supabase Auth, so `auth.uid()` policies do not apply. The API checks the login and the owner itself.

Supabase also offers a public API to the same tables. On Supabase, turn RLS on for every table and add no policies, which closes that API. Prisma keeps working because it connects as the tables' owner.

```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE links ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE link_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE backlinks ENABLE ROW LEVEL SECURITY;
```

### Secrets Management
- Never commit `.env` or `prisma/.env`
- Use Vercel dashboard for production secrets
- Use GitHub Secrets for CI/CD
- Rotate keys quarterly

### Rate Limiting
- Use Vercel Rate Limit or Upstash Redis for API rate limiting
- Link creation: 60/min per user
- Import: 5/day per user

---

## Cost Estimate (MVP)

| Service | Free Tier | Paid |
|---------|-----------|------|
| Vercel | Hobby (unlimited) | $20/mo (Pro) |
| Supabase | 500MB DB, 1GB storage | $25/mo (Pro) |
| Cloudflare R2 | 10GB storage, 10M ops | Pay over |
| Resend | 3,000 emails/mo | $25/mo (Pro) |
| Sentry | 5K errors/mo | $25/mo (Team) |
| **Total** | **~$0/mo** | **~$95/mo** |

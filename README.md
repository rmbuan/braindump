# Braindump

> Your URL library, visualized as a knowledge graph.

Dump links, auto-extract metadata, and connect them in an interactive graph — like Obsidian for the web.

![Braindump Preview](https://img.shields.io/badge/-Braindump-17191C?style=for-the-badge&logo=obsidian&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Features

- **Link capture** — Paste a URL; the title, description, icon and preview image are filled in
- **Knowledge graph** — See your links and the connections between them
- **Tags** — Add tags when you save a link, or later
- **Collections** — Create collections, private or public to signed-in users
- **Search** — Search titles, descriptions and URLs
- **Dark mode** — Light and dark themes

**Not finished yet:**

- Connecting links, editing links, adding links to collections, and removing tags work in the API but have no buttons
- Pages for a single link or collection
- Notes, CSV import, JSON export, and sending email

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL (Supabase or any other)
- **ORM**: Prisma
- **API**: tRPC
- **Auth**: Auth.js (NextAuth) v5
- **Graph Viz**: D3
- **Hosting**: Vercel (planned)
- **Storage**: Cloudflare R2 or AWS S3 (helper code only, not used yet)

## Quick Start

### Prerequisites

- Node.js 20.18.1 or newer
- npm
- PostgreSQL (Supabase, or Docker as below)
- A Google or GitHub OAuth app, to sign in

### Installation

```bash
# Clone the repo
git clone https://github.com/rmbuan/braindump.git
cd braindump

# Install dependencies
npm ci

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials. Use .env, not .env.local: Prisma only reads .env.

# Start a local database that matches .env.example
docker run -d --name braindump-db -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=braindump postgres:16-alpine

# Create the tables
npm run db:push

# Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Sign-in

Create an OAuth app with Google, GitHub or both, and put its ID and secret in `.env`. Use these callback URLs, with your own domain when you deploy:

- Google: `http://localhost:3000/api/auth/callback/google`
- GitHub: `http://localhost:3000/api/auth/callback/github`

Create `AUTH_SECRET` with `node -p "crypto.randomBytes(32).toString('base64')"`.

## Project Structure

```
braindump/
├── app/
│   ├── (dashboard)/        # Home, links, graph, search and collections pages
│   └── api/                # Auth.js and tRPC routes
├── components/             # React components
│   └── ui/                 # shadcn/ui components
├── lib/
│   ├── auth.ts             # Auth.js config
│   ├── db.ts               # Prisma client
│   ├── safe-fetch.ts       # Reads web pages, public addresses only
│   ├── scraper.ts          # Link metadata extraction
│   └── trpc/               # API: login check (init.ts) and routers
├── prisma/                 # Database schema and seed
├── tests/                  # Automated tests
├── middleware.ts           # Sends signed-out visitors to the login page
├── PLAN.md                 # Project plan and roadmap
├── INFRA.md                # Infrastructure guide
└── CHANGELOG.md            # Version history
```

## Available Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Run ESLint
npm run typecheck    # TypeScript type checking
npm run test         # Run tests
npm run db:generate  # Generate Prisma client
npm run db:push      # Create or update the tables from the schema
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio
```

## Database

### Schema

See `prisma/schema.prisma` for the full data model.

### Changing the schema

```bash
# Update a development database directly
npm run db:push

# Create a migration
npx prisma migrate dev --name add_feature
```

`prisma/migrations/` is ignored by git, so migrations are not shared yet. Remove that line from `.gitignore` before you rely on `prisma migrate deploy`.

## Environment Variables

See `.env.example` for all required variables.

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Secret that protects sign-in |
| `AUTH_TRUST_HOST` | Set to `true` when you host the production build yourself; not needed on Vercel |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
| `AUTH_GITHUB_ID` | GitHub OAuth client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth client secret |
| `S3_BUCKET` | Storage bucket name |
| `S3_REGION` | Storage region |
| `S3_ACCESS_KEY` | Storage access key |
| `S3_SECRET_KEY` | Storage secret key |
| `RESEND_API_KEY` | Email service API key |

The storage and email settings are not needed yet.

## Development

### Link Metadata Extraction

Links are processed through a scraper that:
1. Fetches the HTML page, from public internet addresses only (see [Security](#security))
2. Extracts Open Graph tags
3. Extracts meta description
4. Captures favicon
5. Stores extracted content for search

### Graph Visualization

The graph is drawn as SVG with **D3**, and a force simulation places the nodes. Lines are the connections you made between links.

## Security

- **Login:** every API procedure uses `protectedProcedure` in `lib/trpc/init.ts`. The middleware only redirects signed-out visitors, so do not rely on it to protect data.
- **Ownership:** procedures only read or change the signed-in user's own items. The exception is public collections, which any signed-in user can read.
- **Reading web pages:** the server fetches addresses that users type in, so always use `fetchPublicPage` in `lib/safe-fetch.ts`. It refuses private addresses, on every redirect too.

## Testing

```bash
# Login, ownership and address checks
npm run test

# Coverage
npm run test:coverage
```

There are no browser tests yet; `npm run test:e2e` is set up to look for them in `tests/e2e`.

## Deployment

### Vercel

```bash
# Deploy to preview (PR)
vercel

# Deploy to production
vercel --prod

# Set custom domain
vercel alias set <deploy-url> app.braindump.app
```

### Environment Setup

1. Add all environment variables in Vercel dashboard
2. Create the tables: run `npm run db:push` with `DATABASE_URL` set to the new database
3. Set domain alias

See [INFRA.md](./INFRA.md) for full infrastructure details.

## Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

See [PLAN.md](./PLAN.md) for the roadmap and priorities.

## License

MIT

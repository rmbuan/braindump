# Braindump

> Your URL library, visualized as a knowledge graph.

Dump links, auto-extract metadata, and connect them in an interactive graph — like Obsidian for the web.

![Braindump Preview](https://img.shields.io/badge/-Braindump-17191C?style=for-the-badge&logo=obsidian&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Features

- **Link Capture** — Paste a URL, get title, description, and thumbnail automatically
- **Knowledge Graph** — Visualize connections between your saved links
- **Backlinking** — Manually or automatically link related links together
- **Tagging** — Organize with tags and collections
- **Search** — Full-text search across all your saved content
- **Import/Export** — CSV import and JSON export
- **Dark Mode** — Built-in light/dark theme

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL (Supabase)
- **ORM**: Prisma
- **API**: tRPC
- **Auth**: Auth.js (NextAuth) v5
- **Graph Viz**: React Flow + D3
- **Hosting**: Vercel
- **Storage**: Cloudflare R2

## Quick Start

### Prerequisites

- Node.js 20+
- npm or pnpm
- Supabase account (or local Supabase)

### Installation

```bash
# Clone the repo
git clone https://github.com/jeff/braindump.git
cd braindump

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your credentials

# Start local Supabase
npx supabase start

# Set up the database
npx prisma generate
npx prisma migrate dev

# Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
braindump/
├── app/                    # Next.js App Router
│   ├── (auth)/             # Auth pages (login, signup)
│   ├── (dashboard)/        # Dashboard layout
│   │   ├── links/          # Link management
│   │   ├── graph/          # Graph visualization
│   │   ├── search/         # Search page
│   │   └── collections/    # Collections/folders
│   └── api/                # API routes (tRPC)
├── components/             # React components
│   ├── ui/                 # shadcn/ui components
│   ├── graph/              # Graph visualization
│   └── links/              # Link-related components
├── lib/                    # Utilities
│   ├── trpc/               # tRPC setup
│   ├── auth/               # Auth.js config
│   └── scraper/            # Link metadata extraction
├── prisma/                 # Database schema & migrations
│   ├── schema.prisma
│   └── migrations/
├── hooks/                  # React hooks
├── stores/                 # State stores (Zustand)
├── styles/                 # Global styles
├── tests/                  # Test files
├── PLAN.md                 # Project plan & roadmap
├── INFRA.md                # Infrastructure guide
├── CHANGELOG.md            # Version history
└── README.md               # This file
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
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio
```

## Database

### Schema

See `prisma/schema.prisma` for the full data model.

### Migrations

```bash
# Create a new migration
npx prisma migrate dev --name add_feature

# Reset database (dev only)
npx prisma db push

# Open Prisma Studio
npx prisma studio
```

## Environment Variables

See `.env.example` for all required variables.

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Encryption key for sessions |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
| `AUTH_GITHUB_ID` | GitHub OAuth client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth client secret |
| `S3_BUCKET` | Storage bucket name |
| `S3_REGION` | Storage region |
| `S3_ACCESS_KEY` | Storage access key |
| `S3_SECRET_KEY` | Storage secret key |
| `RESEND_API_KEY` | Email service API key |
| `SENTRY_DSN` | Sentry error tracking DSN |

## Development

### Link Metadata Extraction

Links are processed through a scraper that:
1. Fetches the HTML page
2. Extracts Open Graph tags
3. Extracts meta description
4. Captures favicon
5. Stores extracted content for search

### Graph Visualization

The knowledge graph uses:
- **React Flow** for the interactive canvas
- **D3 force simulation** for node layout
- **Force links** for automatic clustering by domain/tag
- Manual backlinks for user-created connections

## Testing

```bash
# Unit tests
npm run test

# E2E tests (requires running dev server)
npm run test:e2e

# Coverage
npm run test:coverage
```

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
2. Run migrations: `npx prisma migrate deploy`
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

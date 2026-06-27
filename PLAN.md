# Braindump — Project Plan

## Vision

A SaaS for dumping URLs into a personal knowledge graph. Capture links, auto-extract metadata, and interconnect them like Obsidian — but in the browser, with real-time graph visualization and backlinking.

## Core Features

### MVP (v0.1)
- **Link Capture**: Paste or import URLs, auto-fetch title, description, favicon, OG image
- **Tagging**: Manual tags + auto-suggested tags from extracted content
- **Graph View**: Force-directed graph showing connections between links (via shared tags, domains, or manual links)
- **Graph Editor**: Click two nodes to create a manual backlink between them
- **Search**: Full-text search across titles, tags, and extracted content
- **Auth**: Email/password + OAuth (Google, GitHub)
- **Import/Export**: CSV import, JSON export

### v0.2
- **Auto-linking**: Detect mentions of other saved links in notes and auto-create backlinks
- **Note on Link**: Add personal notes to each saved link
- **Folders/Spaces**: Organize links into collections
- **Graph Filters**: Filter by tag, date range, domain
- **Dark/Light mode**

### v0.3
- **Obsidian Sync**: Bidirectional sync with local Obsidian vault
- **Public Graphs**: Share individual graphs or collections
- **API**: REST/GraphQL API for programmatic access
- **Browser Extension**: One-click save from browser
- **AI Summaries**: Auto-summarize saved links (OpenAI)

### Future
- **Collaborative Graphs**: Multi-user shared knowledge graphs
- **Mobile App**: React Native
- **Knowledge Q&A**: Chat over your saved links (RAG)

---

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| **Framework** | Next.js 14+ (App Router) | Full-stack React, SSR/SSG, API routes, huge ecosystem |
| **Language** | TypeScript | Type safety across frontend + backend |
| **Styling** | Tailwind CSS + shadcn/ui | Rapid UI development, accessible components |
| **Database** | PostgreSQL (Supabase) | Relational data, full-text search, JSONB for flexibility |
| **ORM** | Prisma | Type-safe queries, migrations, great DX |
| **API Layer** | tRPC | End-to-end type safety, no schema files |
| **Auth** | Auth.js (NextAuth) v5 | Open-source, OAuth providers, session management |
| **Graph Viz** | React Flow + D3 force simulation | Interactive node graphs, customizable |
| **Link Preview** | @next/third-parties + custom scraper | OG tags, metadata extraction |
| **Storage** | AWS S3 / Cloudflare R2 | Thumbnails, favicons, future file uploads |
| **Search** | PostgreSQL full-text search (fts) | Simple, fast, no extra infra for MVP |
| **Hosting** | Vercel (frontend + serverless) | Zero-config deploy, global CDN |
| **DB Hosting** | Supabase | Managed Postgres, real-time, auth, storage |
| **Email** | Resend | Transactional emails (invite, share) |
| **Monitoring** | Sentry | Error tracking, performance monitoring |
| **CI/CD** | GitHub Actions | Lint, test, preview deployments |

---

## Data Model

```
User
├── id (UUID)
├── email
├── name
├── avatarUrl
├── createdAt
├── links[]
├── notes[]
└── collections[]

Link
├── id (UUID)
├── userId
├── url (unique)
├── title
├── description
├── faviconUrl
├── ogImageUrl
├── domain
├── content (text, extracted body)
├── metadata (JSONB, arbitrary OG/meta fields)
├── createdAt
├── updatedAt
├── tags[]
│   └── LinkTag { linkId, tagId }
├── tags[]
│   └── Tag { id, name, userId }
├── backlinks[]
│   └── Backlink { fromLinkId, toLinkId, note }
└── collection[]
    └── CollectionLink { linkId, collectionId }

Note
├── id (UUID)
├── userId
├── linkId (nullable, for link-specific notes)
├── content (markdown)
├── createdAt
└── updatedAt

Collection
├── id (UUID)
├── userId
├── name
├── description
├── isPublic
├── createdAt
└── links[]
    └── CollectionLink { linkId, collectionId }
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Browser                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐ │
│  │  Graph   │  │  Link    │  │   Search / Import    │ │
│  │  Viewer  │  │  Detail  │  │                      │ │
│  └──────────┘  └──────────┘  └──────────────────────┘ │
│         │           │                  │                │
│         └───────────┴──────────────────┘                │
│                    tRPC calls                          │
└─────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────▼─────────────────────────────────┐
│                   Next.js App (Vercel)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────┐ │
│  │   Pages/SSR  │  │  API Routes  │  │   tRPC Routes  │ │
│  └──────────────┘  └──────────────┘  └────────────────┘ │
│  ┌──────────────┐  ┌──────────────┐                      │
│  │   Auth.js    │  │   Scheduler  │                      │
│  └──────────────┘  └──────────────┘                      │
└───────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                    Supabase (PostgreSQL)                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │  Users   │  │  Links   │  │  Tags    │  │ Graph    │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                │
│  │ Notes    │  │Collections│  │  Search  │                │
│  └──────────┘  └──────────┘  └──────────┘                │
└────────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────▼──────────────────────────────────┐
│                   External Services                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐  │
│  │   S3/R2  │  │  Resend  │  │  Sentry  │  │  OpenAI │  │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘  │
└────────────────────────────────────────────────────────────┘
```

---

## Development Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Next.js project scaffold with TypeScript, Tailwind, shadcn/ui
- [ ] Prisma schema + Supabase setup
- [ ] Auth.js integration (email + Google/GitHub OAuth)
- [ ] Basic layout, navigation, sidebar
- [ ] Database migrations pipeline

### Phase 2: Link Management (Week 3-4)
- [ ] Link creation form (URL paste → auto-fetch metadata)
- [ ] Link list view with search/filter
- [ ] Link detail page with tags, notes
- [ ] Link editing/deletion
- [ ] CSV import
- [ ] JSON export

### Phase 3: Graph Visualization (Week 5-6)
- [ ] Backlink data model + API
- [ ] React Flow graph component
- [ ] Force-directed layout with D3
- [ ] Click-to-link nodes
- [ ] Graph filtering by tag/domain
- [ ] Node click → link detail sidebar

### Phase 4: Polish & Launch (Week 7-8)
- [ ] Auto-linking (detect link mentions in notes)
- [ ] Collections/folders
- [ ] Dark/light mode
- [ ] Performance: pagination, lazy loading, graph node limit
- [ ] SEO: metadata for shared links
- [ ] Error handling, loading states
- [ ] Testing (unit + E2E)
- [ ] Deployment pipeline
- [ ] Landing page

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Link scraping blocked | Metadata missing | Fallback to basic URL parsing, retry with different headers |
| Graph gets too large | Performance issues | Limit visible nodes (100-200), cluster by domain/tag |
| Supabase cost at scale | $ | Migrate to self-hosted Postgres if needed |
| OAuth dependency | Vendor lock-in | Auth.js supports multiple providers, easy to swap |

---

## Open Questions

1. Should we support markdown editing or rich text for notes?
2. Do we need real-time collaboration from day one?
3. Pricing model: freemium (limited links) or free tier + paid tiers?
4. Should we support local-first sync (like Obsidian) or cloud-only?
5. AI summarization: which model? GPT-4o-mini for cost, or open-source?

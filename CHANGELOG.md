# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Planned
- [ ] Buttons for connecting links, adding links to collections, and removing tags
- [ ] Pages for a single link or collection
- [ ] Notes
- [ ] Import/Export (CSV/JSON)
- [ ] Email login
- [ ] Error tracking (Sentry)
- [ ] CI/CD pipeline

### Security
- Update Next.js from 14.2.15 to 15.5.31, which fixes the middleware login bypass (CVE-2025-29927) and later critical flaws
- Require a login for every API procedure; three delete operations had no check
- Check who owns links, tags and collections before connecting or removing them
- Refuse private network addresses when reading a saved link
- Turn off fetching images from any host through the Next.js image optimizer
- Update or remove packages with known problems (`npm audit`: 41 to 0)

### Changed
- A URL is unique per user, so two people can save the same link
- Use the built-in Auth.js sign-in pages
- Read database settings from `.env`, which git now ignores
- Correct the documentation to match what the app does

### Fixed
- Installing, building and signing in, none of which worked
- The Prisma schema, which was not valid
- Search, which never ran a search
- Lists now refresh after a change

### Removed
- Sentry, which was installed but never set up
- Unused packages, including `react-flow-renderer`

---

## [0.1.0] — 2026-06-27

Initial commit. It did not install or build; see Unreleased.

### Added
- Next.js, TypeScript, Tailwind CSS and shadcn/ui setup
- Prisma schema for PostgreSQL
- Code for saving links, tags, collections, search and the graph
- Dark/light mode toggle

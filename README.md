# SCOPUS Innovation and AI Research Lab

Public website and content management system for the laboratory. Administrators publish papers, projects, team profiles and announcements from `/admin`; the public site shows each change straight away.

## Quick start

You need [Node.js](https://nodejs.org) 22.12 or newer. No database server is required.

```bash
npm install
npm run setup          # creates .env with a random secret, the database, and starting content
npm run admin:create   # asks for your email, name and password
npm run dev            # http://localhost:3000, admin at /admin
```

The first `npm install` and `npm run setup` need internet access, because Prisma downloads its migration engine.

## Features

**Public site**
- Homepage with live statistics, featured papers, team, announcements, and a map of research areas drawn from the database (a line joins two areas that share a paper)
- Publication library: search by title, author or keyword; filter by area, year and type; sort; pagination
- A page for every paper with affiliations, APA, MLA and BibTeX citations, PDF download, related papers and Google Scholar tags
- Pages for research areas, projects, team members, announcements, contact, privacy and terms
- Sitemap, robots.txt, canonical URLs, Open Graph images and schema.org data

**Admin**
- Overview with charts and recent activity
- Full management of publications (draft, published, archived, featured, preview, PDF and cover upload), research areas, projects, team and announcements
- Contact inbox, website settings, maintenance mode, admin users, activity log, search across all content

## Technology

Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4, shadcn/ui-style components on Radix, Prisma 7 with SQLite, Argon2id, React Hook Form, Zod, TipTap, Recharts, Framer Motion, Vitest and Playwright.

## Configuration

`npm run setup` creates `.env` from `.env.example`, where every option is explained.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite file. Default `file:./data/scopus.db` |
| `SITE_URL` | Public address. Must be `https://…` in production; this also makes the session cookie secure |
| `SITE_TIMEZONE` | Time zone for displayed dates. Default `Asia/Dhaka` |
| `APP_SECRET` | At least 32 random characters |
| `TRUST_PROXY` | `true` only behind a proxy that overwrites `X-Forwarded-For` |
| `SEED_ADMIN_*` | Optional first super admin, used once by the seed script |
| `SEED_DEMO` | `true` adds one project and one announcement, both labelled "Demo" |
| `UPLOAD_DIR`, `MAX_PDF_MB`, `MAX_IMAGE_MB`, `MAX_VIDEO_MB` | File storage and upload size limits; videos default to 100 MB |

## Database

| Command | Use |
| --- | --- |
| `npm run db:deploy` | Apply existing migrations. Safe in production |
| `npm run db:migrate` | Create a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Add missing starting content. Never overwrites edits |
| `npm run db:studio` | Browse the data |
| `npm run db:reset` | **Deletes everything**, then migrates and seeds |

The seed adds the three team members, eight research areas with general definitions, and starting text for the settings. It never creates publications. Read the About, Privacy and Terms text before launch: it is a starting point, not the lab's approved wording.

## Admin accounts

There is no public registration. Create the first super admin in one of two ways:

1. `npm run admin:create`. The password is not shown or kept in shell history. Run it again with the same email to reset a lost password.
2. Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`, run `npm run db:seed`, then remove the password from `.env`.

| | Super admin | Admin |
| --- | --- | --- |
| Publications, areas, projects, team, announcements | Yes | Yes |
| Read, reply to and archive messages | Yes | Yes |
| Delete messages | Yes | No |
| Settings, admin users, activity log | Yes | No |

## Tests

```bash
npm run typecheck && npm run lint
npm test                                # unit and integration, each file with its own temporary database
npx playwright install chromium         # once
npm run build && npm run test:e2e       # browser tests against the production build
```

They cover sign-in and lockout, permissions, publication visibility, file access, every admin module, layout at three widths, and automated WCAG A/AA checks.

## Production

```bash
npm ci
npm run db:deploy
npm run build
npm start              # port 3000; use `npm start -- -p 8080` to change it
```

SQLite and uploads live on disk, so host this on **a server or container with a persistent volume** (a VPS, Docker, Railway, Fly.io, Render with a disk). It will not work as is on hosts with a temporary file system, such as Vercel or Netlify. Run a single instance.

1. Set `SITE_URL` to the `https://` address and use a new `APP_SECRET`.
2. Put HTTPS in front with Caddy or Nginx. Make the proxy overwrite `X-Forwarded-For`, then set `TRUST_PROXY="true"`. With Nginx: `proxy_set_header X-Forwarded-For $remote_addr;`, `proxy_set_header Host $host;` and `client_max_body_size 30m;`.
3. Keep the process running with systemd, PM2 or your container platform.
4. Back up the database and `storage/uploads` together. For the database use `sqlite3 data/scopus.db ".backup backup.db"`; copying the file while the site is running can produce a damaged copy.

## File storage

Uploads go to `UPLOAD_DIR`, outside `public/`. The database stores only each file's key and details. `/files/[id]` is the only way to read them. Research videos accept MP4 and WebM files or public YouTube/Vimeo links. A file is public only while attached to published research content.

To move to S3 or a compatible service, implement the three methods in `src/lib/storage/types.ts` and return your driver from `src/lib/storage/index.ts`. Copy existing files across under the same keys. Nothing else changes. Deployments on serverless hosts need persistent object storage; direct upload sizes may also be limited by the host.

## Security

- Passwords use Argon2id. Session tokens are random, stored only as hashes, last 12 hours, and are revoked at sign-out, deactivation or password change.
- Every page and action checks the session and role on the server. Hiding a menu item is never the only protection.
- Server Actions reject cross-origin calls; the upload endpoint makes the same check.
- Sign-in is limited to 8 attempts per account in 15 minutes. The contact form has a honeypot, a timing check and limits. Addresses are stored only as keyed hashes.
- Uploads are identified by content. Images are re-encoded, SVG is refused, and file names are generated.
- A PDF can be downloaded by the public only while its paper is published. Images can be seen by anyone who has their unguessable address, including covers of drafts.
- Rich text is cleaned on the server before it is stored, backed by a Content Security Policy.

## Project structure

```
prisma/              schema, migrations, seed
scripts/             setup and admin:create
src/actions/         every change to data (Server Actions)
src/app/(public)/    public pages
src/app/admin/       sign-in and dashboard
src/app/files/       access-controlled downloads
src/components/      ui, public, publications, admin, layout
src/lib/             auth, storage, validation, queries, citations
tests/               unit, integration, e2e
```

`src/lib/queries/public.ts` holds the rules for what visitors can see. New public queries should use its `VISIBLE` filters. To add an editable site setting, add one entry to `src/lib/settings-schema.ts`.

## Design decisions

- **Own sessions instead of Auth.js.** Auth.js does not support database sessions with password sign-in, and without them an account cannot be cut off immediately.
- **Public pages render on request**, so published changes are never stale. SQLite reads make this fast enough for a site of this size.
- **`Author` is separate from `TeamMember`**, so external co-authors keep their own list of papers, and removing a member keeps their name on past papers.
- **`#718096` is used for icons, not small text.** It falls below the WCAG AA contrast minimum on these backgrounds, so small muted text uses `#5A677D`.
- **Geist is bundled** with the app, so no request goes to a font service.
- **Projects have a published switch** as well as a status, so they can be drafted.
#   S c o p u s - W e b  
 #   S c o p u s _ W e b s i t e  
 #   S c o p u s _ W e b s i t e  
 #   S c o p u s _ W e b s i t e  
 
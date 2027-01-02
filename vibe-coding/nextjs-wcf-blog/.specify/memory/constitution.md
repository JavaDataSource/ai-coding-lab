# Next.js WCF Blog Constitution

## Core Principles

### I. Function Components & Hooks
All React components MUST be function components using React Hooks. Class
components are forbidden. State and behavior MUST be expressed through
built-in or custom hooks so components remain predictable and testable.

### II. API via Route Handlers
All server APIs MUST be implemented as Next.js App Router Route Handlers
under `app/api/`. Pageservers-side rendering outside `app/` MUST NOT expose
API surface.

### III. Prisma-Only Data Access
All database operations MUST go through the Prisma Client. Raw SQL queries
are forbidden outside generated Prisma migration files.

### IV. Server-Side Input Validation
Every user-supplied input MUST be validated on the server using Zod before
use or persistence. Client-side checks alone MUST NOT be trusted.

### V. Error Handling & HTTP Semantics
Every API endpoint MUST handle errors explicitly and return appropriate HTTP
status codes. Unhandled exceptions MUST NOT be returned to the client as
opaque 500s.

## Technology Stack
The project MUST use the following stack; deviations require a constitution
amendment:
- Framework: Next.js 14 (App Router)
- Language: TypeScript (strict mode)
- Database: PostgreSQL
- ORM: Prisma
- Styling: Tailwind CSS
- Auth: NextAuth.js (GitHub + Credentials providers)
- Deployment: Vercel
- Testing: Vitest + Testing Library

## Development Workflow
- Directory structure MUST follow Next.js App Router conventions.
- Components live in `components/`, organized into per-feature subdirectories.
- Reusable hooks live in `hooks/`.
- The Prisma schema lives at `prisma/schema.prisma`.
- Environment variables use `.env.local`; a `.env.example` template MUST be
  provided and kept in sync.
- Commit messages MUST follow Conventional Commits.
- Code style MUST conform to the project's ESLint + Prettier configuration.

## Governance
This constitution supersedes all other conflicting project practices.
Amendments MUST be documented in this file, reviewed, and versioned under
semantic versioning rules:
- MAJOR: backward-incompatible principle removal or redefinition.
- MINOR: new principle or materially expanded guidance.
- PATCH: clarifications, wording fixes, non-semantic refinements.
All pull requests and code reviews MUST verify compliance with these
principles; complexity MUST be justified against Simplicity before merging.

**Version**: 1.0.0 | **Ratified**: 2026-12-30 | **Last Amended**: 2026-12-30

# RelayCast

Unified cross-platform social media uploader dashboard — one publish command
distributes a video/reel/image to YouTube, Instagram, Facebook, X, LinkedIn,
Telegram, and fallback platforms (Snapchat Spotlight, Moj, Josh, WhatsApp
Channels) via WebView sessions or Android Share Intents.

This repo contains:

- **Web dashboard** (`src/`) — React + Vite + Tailwind preview of the creator
  experience: Blueprint (Android/Supabase architecture + RLS simulator),
  Overview (aggregated metrics + upload queue), Upload (single-command
  publisher with per-platform overrides), Accounts (OAuth/token vault
  manager), and Auth preview.
- **Android blueprint** (`android/`) — Gradle build config placeholders and
  the Supabase schema (`android/supabase/migrations/0001_initial_schema.sql`)
  with strict per-user Row Level Security policies.

## Run locally

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Requires Node 20+ and pnpm.

## Verify

```bash
pnpm test       # node:test unit tests for src/utils/uploaderLogic.ts
pnpm run build  # production Vite build into dist/
pnpm run lint   # tsc --noEmit typecheck
```

> Note: `typescript@7` ships a native binary; on unsupported platforms
> (e.g. Android ARM64) `pnpm run lint` may fail to resolve
> `@typescript/typescript-android-arm64`. The codebase typechecks cleanly
> under TypeScript 5.9 strict mode, and `pnpm test` / `pnpm run build`
> work everywhere.

## Structure

| Path | What |
| --- | --- |
| `src/App.tsx` | App shell, navigation, simulated WorkManager queue |
| `src/components/` | Blueprint, Overview, Upload, Accounts, Auth views |
| `src/utils/uploaderLogic.ts` | Hashtag parsing, form validation, platform compatibility, RLS evaluation, aggregated metrics |
| `src/utils/uploaderLogic.test.ts` | Unit tests (run with `pnpm test`) |
| `src/data/seedData.ts` | Seed accounts, media assets, and upload logs |
| `android/supabase/migrations/` | PostgreSQL schema + RLS policies |

Copy `.env.example` to `.env` and fill in OAuth client IDs / Supabase keys
before wiring real platform APIs. Never commit real tokens.

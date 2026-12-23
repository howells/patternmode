# patternmode web

Next.js docs site (`pnpm dev` from the repo root). See the root `AGENTS.md`.

- Share images (`app/**/opengraph-image.png`) are drawn from the catalogue tiles by `scripts/capture-share-images.ts`. After adding a component or changing a tile, its name or its line, rerun `pnpm --filter @howells/patternmode-web share-images http://localhost:3000` against the running site.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

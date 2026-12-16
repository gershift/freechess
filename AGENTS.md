<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## FreeChess working standard (read first)

Before doing ANY task in this repository (feature, fix, refactor, review or test), read `SKILL.md` at the repo root and follow it where it applies. It is the product/engineering standard for this project: mission, visual system, chess rules integrity, responsive/a11y, states (loading/empty/error), tests and the AI agent protocol. If the repo and the skill ever disagree, `SKILL.md` §3.3 defines the priority order (explicit user requirements first, then repo reality, then skill principles).

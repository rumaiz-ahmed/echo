# Echo

**Say it. It fades.**

Echo is a tiny, anonymous, text-only place to talk about your day and give each other advice. Every post and reply disappears 4 hours after it's written. No accounts. No tracking. It runs on Cloudflare's free plan, so it costs $0.

Echo is open source under the [Mozilla Public License 2.0](LICENSE).

## How it works

```
Browser ──► Cloudflare Pages (apps/web)
              ├─ static site (React + TanStack Router, built with Vite)
              └─ Pages Functions /api/*  ── checks input, Turnstile, hashed-IP rate limit
                        │
                        │  Durable Object binding "FEED" (script_name: echo-feed)
                        ▼
            Worker "echo-feed" (apps/feed-do)
              └─ Durable Object "Feed" with SQLite
                   • every read filters expires_at > now (expired posts vanish instantly)
                   • an alarm hard-deletes expired rows and re-arms itself
```

- **One global feed** lives in one Durable Object. Load tests show normal traffic uses about 1.5% of Cloudflare's soft limit for a single object.
- **Threads**: tapping a post opens its own page with replies and replies to replies (up to 6 levels). Replies never outlive the post that started the thread.
- **Random names**: on a first visit everyone gets a random name built from friendly word lists. The server only accepts names from those lists.
- **Reports**: 3 reports from different people hide a post for everyone. The person who reports it stops seeing it right away.
- **Rate limits**: 1 post every 10 seconds and 30 per hour, keyed on a one-way hash of the IP. The hash's salt changes every day.
- **Live post cap**: 5,000. When the feed is full, new posts are politely refused.

## Run it locally

You need Node 22+ and pnpm.

```sh
pnpm install
cp apps/web/.env.example apps/web/.env.local          # public settings (test Turnstile key)
cp apps/web/.dev.vars.example apps/web/.dev.vars      # local secrets (test Turnstile secret)
cp apps/feed-do/.dev.vars.example apps/feed-do/.dev.vars
pnpm dev
```

Open http://localhost:5173. `pnpm dev` starts the feed Worker on :8787, Pages Functions on :8788, and Vite with hot reload on :5173. Nothing touches your Cloudflare account. Tip: set `WRANGLER_SEND_METRICS=false` to turn off Wrangler's anonymous usage telemetry.

## Checks and tests

| Command | What it does |
| --- | --- |
| `pnpm typecheck` | TypeScript in every package |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests (Vitest; the Durable Object runs in the real Workers runtime with a fake clock) |
| `pnpm test:e2e` | Playwright: posting, replies, reports, rate limits, expiry, empty/offline/error states, keyboard, reduced motion, axe accessibility, 30-post burst perf. Desktop and phone sizes. |
| `pnpm build && pnpm check:bundle` | Build, then fail if the first-load JavaScript passes 150 KB gzipped |
| `pnpm test:lighthouse` | Lighthouse CI on mobile emulation (start the stack first: `pnpm --filter @echo/web serve:test`) |
| `pnpm test:load` | Local load test (also needs the stack running). Refuses anything but a local address. |

Current numbers (measured locally):

- **First-load JavaScript:** 102 KB gzipped (budget 150 KB).
- **Lighthouse on mobile emulation (best of 5 runs):**
  - home: Performance 0.99, Accessibility 1, Best Practices 1
  - LCP ~1.8 s, CLS 0, TBT ~80–100 ms
  - privacy page: similar
- **Load test, realistic** (200 readers polling every 15 s, 20 posters): reads p50 26 ms / p97.5 62 ms, posts p50 40 ms, 0% errors.
- **Load test, stress:** ~190 req/s on one laptop process, 0% errors.

Test-only settings (a 20-second post lifetime, a Turnstile bypass for load tests) live in `apps/web/e2e/*.env`. The code refuses to start if either one is set in production.

## Deploy for free

Order matters. Deploy the Durable Object Worker first, then Pages.

1. `npx wrangler login`, then `npx wrangler whoami` to confirm the account.
2. **Feed Worker:** `cd apps/feed-do && npx wrangler deploy`. This creates `echo-feed` with the `Feed` class. It has no public URL.
3. **Turnstile:** in the Cloudflare dashboard, go to **Turnstile → Add widget**. Add the hostname `<project>.pages.dev` and copy the site key and secret key.
4. **Pages project:** `npx wrangler pages project create sayecho --production-branch main`. Use your chosen name.
5. **Secrets:**
   - `npx wrangler pages secret put TURNSTILE_SECRET_KEY --project-name sayecho`
   - `npx wrangler pages secret put IP_HASH_SALT --project-name sayecho`, using 32+ random characters, for example from `openssl rand -hex 32`
6. **Public settings:** create `apps/web/.env.production.local` with your real `VITE_TURNSTILE_SITE_KEY` and `VITE_REPO_URL`.
7. **Site:** `cd apps/web && pnpm build && npx wrangler pages deploy`. The `FEED` binding comes from `apps/web/wrangler.jsonc`.

## Free plan limits

Checked in Cloudflare's docs in December 2026:

- **Workers / Pages Functions:** 100,000 requests a day (Pages Functions count toward this), and 10 ms of CPU per request.
- **Durable Objects:**
  - 100,000 requests a day
  - SQLite: 5 million rows read and 100,000 rows written a day, 5 GB stored
  - each post costs roughly 14 row writes (insert, indexes, rate-limit entry, alarm, and later the delete), so about 7,000 posts a day
- **Polling is the real limit.** Echo polls every 15 seconds, and only while the tab is visible. That works out to about 400 visitor-hours a day. Past that, Cloudflare returns errors until midnight UTC.

## Privacy promise

No accounts, no emails, no analytics, no ads, no cookies. Everyone gets a random name (like `calm_otter_42`), kept only in their browser. Posts are deleted 4 hours after they're written. IPs are never stored, only a daily-salted one-way hash, kept for about an hour. Cloudflare keeps its own recovery history of the database for up to 30 days, and Echo can't turn that off. Read the full, plain-language policy in [PRIVACY.md](PRIVACY.md) or at `/privacy`.

## Contributing

Launching your own copy? Follow [docs/launch-checklist.md](docs/launch-checklist.md).

See [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md). To report a security problem privately, see [SECURITY.md](SECURITY.md).

## Support Echo

Echo is free and has no ads. If it helps you, you can [sponsor its development on GitHub](https://github.com/sponsors/rumaiz-ahmed).

## Credits

UI components are based on [shadcn/ui](https://ui.shadcn.com) (MIT) and [Radix](https://www.radix-ui.com) (MIT). Echo is built with React, TanStack Router, Tailwind CSS, Sonner, T3 Env and Zod, and runs on Cloudflare Workers, Pages and Durable Objects.

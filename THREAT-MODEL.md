# Threat model: Echo
<!-- threat-model-format: 1 -->

_Draft written from the code on 2026-12-10. Entries marked (assumed) need an owner's check._

## System
Echo is an anonymous, text-only public feed. Posts and replies expire 4 hours after creation.
It ships as two Cloudflare deploys: a static SPA plus Pages Functions (`apps/web`), and a Worker
(`apps/feed-do`) that only exports the SQLite-backed `Feed` Durable Object, reached through a Pages
binding. There are no accounts. The site is public on the internet at `sayecho.pages.dev`.
Not shipped: `**/test/**`, `apps/web/e2e/**`, `apps/web/scripts/**`, `apps/web/lighthouserc.cjs`.

## Principals
- P1 Anonymous visitor: anyone on the internet, including scripts. Controls: the bodies, headers,
  method and rate of requests to `/api/*`; post and reply text; the Turnstile token; the post IDs
  they report. Trusted for: nothing.
- P2 Cloudflare edge: sets `CF-Connecting-IP` and runs Turnstile. Trusted for: the client IP value
  and the Turnstile verdict (assumed).
- P3 Operator: deploys with wrangler and sets secrets (`TURNSTILE_SECRET_KEY`, `IP_HASH_SALT`) and
  vars. Trusted for: all configuration.

## Assets
- A1 Visitor anonymity: no raw IPs stored or logged; stored IP hashes cannot be linked across UTC
  days (a request carries today's and yesterday's hash in memory only, to stop midnight resets).
- A2 Expiry promise: no post, reply, report, or rate event outlives its stated lifetime.
- A3 Other visitors' browsers: posts are rendered to everyone, so stored script execution is the
  worst outcome.
- A4 Availability and the free-plan quota: 100k requests a day for Workers and Durable Objects,
  100k SQLite row writes a day, and a 5,000-post cap.
- A5 Moderation integrity: reports hide posts at 3 distinct reporters.

## Wanted
- W1 Script or HTML from a post executes in another visitor's browser. Where: S3. Why: A3. (assumed)
- W2 A raw IP, or a value that links one visitor's posts across days, is stored, logged or
  returned. Where: S1, S2. Why: A1. (assumed)
- W3 Posting or replying without a valid Turnstile token, or beyond the rate limits, in production
  configuration. Where: S1, S2. Why: A4. (assumed)
- W4 A post or reply is returned after `expires_at`, or survives cleanup. Where: S2. Why: A2. (assumed)
- W5 One visitor hides a post alone, or bypasses the 3-reporter threshold. Where: S1, S2. Why: A5. (assumed)
- W6 A test-only setting (`TEST_TTL_MS`, `TURNSTILE_TEST_BYPASS`) takes effect in production.
  Where: S1, S2. Why: A2, A4. (assumed)
- W7 SQL built from visitor input. Where: S2. Why: A2, A5. (assumed)

## Not wanted

## Validation
- V1 A finding names the request a P1 visitor sends, the handler path, and the stored or rendered
  result.
- V2 Behaviour checks: `pnpm test` (unit, Durable Object in the Workers runtime) and `pnpm test:e2e`
  (Playwright against the built site and Functions with a test-only Worker).

## Surfaces
### S1 Pages Functions API
- paths: `apps/web/functions/**`, `apps/web/server/**`, `packages/core/src/**`
- reached by: P1, P2
- input: JSON body (`body`, `parentId`, `turnstileToken`, `id`), headers, method
- invariants:
  - I1 JSON bodies over 8 KB (counted in bytes while streaming) or with a non-JSON content type are rejected. Enforced: `apps/web/server/http.ts` `readJson`.
  - I2 Post text is normalized, stripped of control and bidi characters, capped at 4 combining marks per grapheme, and limited to `MAX_POST_LENGTH` graphemes. Enforced: `packages/core/src/validate.ts` `checkBody`, `capMarks`.
  - I3 Posting, replying and reporting need a Turnstile token verified server-side, unless `TURNSTILE_TEST_BYPASS` is set outside production. Enforced: `apps/web/server/handlers.ts` `isHuman`, `createPost`, `report`; `apps/web/server/turnstile.ts` `verifyTurnstile`; `apps/web/server/env.ts` `parseServerEnv`.
  - I4 Only `sha256(salt|UTC day|ip)` leaves the Function (today's and yesterday's), where an IPv6 address is first cut to its /64; the raw IP is never forwarded or logged. Enforced: `packages/core/src/hash.ts` `hashIp`, `hashIpPair`, `normalizeIp`; `apps/web/server/handlers.ts`.
  - I15 An author name is accepted only if built from the fixed word lists (`adjective_animal_NN`). Enforced: `packages/core/src/names.ts` `isValidName`, `apps/web/server/handlers.ts` `createPost`, `apps/feed-do/src/feed.ts` `createPost`.
  - I5 Errors return a fixed `server_error` body; only the error message is logged, and only outside production. Enforced: `apps/web/server/handlers.ts` `safely`.
- sinks: Durable Object fetch, Turnstile siteverify fetch, console.error (non-production only)

### S2 Feed Durable Object
- paths: `apps/feed-do/src/**`
- reached by: P1 through S1 only (no public route: `workers_dev: false`)
- input: JSON from S1 (`body`, `parentId`, `ipHash`, `id`)
- invariants:
  - I6 Every read filters `expires_at > now` and `report_count < REPORT_HIDE_THRESHOLD`. Enforced: `apps/feed-do/src/feed.ts` `feed`, `createPost`, `report`.
  - I7 SQL is parameterized only. Enforced: `apps/feed-do/src/feed.ts` (all `sql.exec` calls).
  - I8 A reply's `expires_at` is at most its parent's; replies nest up to `MAX_DEPTH`; a hidden reply hides its branch in thread reads. Enforced: `feed.ts` `createPost`, `thread`.
  - I9 The alarm deletes expired posts, orphan replies, orphan reports, and rate and report events older than 1 h, then re-arms. Enforced: `feed.ts` `alarm`, `cleanup`, `armAlarm`.
  - I10 Rate limits: 1 post per `RATE_MIN_INTERVAL_MS`, `RATE_MAX_PER_HOUR` posts and `REPORT_MAX_PER_HOUR` reports per person; one report per (post, person); "person" is today's or yesterday's hash; the live-post cap is checked before insert. Enforced: `feed.ts` `identity`, `rateLimitWait`, `createPost`, `report`.
  - I11 `TEST_TTL_MS` is refused in production. Enforced: `apps/feed-do/src/env.ts` `parseFeedEnv`.
- sinks: SQLite writes, alarm scheduling

### S3 Browser client
- paths: `apps/web/src/**`, `apps/web/index.html`, `apps/web/public/_headers`
- reached by: P1 (as both author and viewer of posts)
- input: feed JSON (other visitors' post text), URL
- invariants:
  - I12 Post text is rendered only as React text children; `dangerouslySetInnerHTML` is banned by lint. Enforced: `eslint.config.js` `no-restricted-syntax`, `apps/web/src/components/PostCard.tsx`.
  - I13 The CSP allows scripts only from self and `challenges.cloudflare.com`; framing is denied. Enforced: `apps/web/public/_headers`.
  - I14 The only browser storage is the random name in localStorage (`echo:name`); no cookies. Enforced: `apps/web/src/lib/identity.ts`, `apps/web/src/main.tsx` (no scroll restoration).
- sinks: DOM text rendering (`.post-body` clips overflow), Turnstile iframe

## Global invariants
- G1 No secret is in the client bundle; client settings are `VITE_` only and validated at build. Enforced: `apps/web/src/env.ts` `parseClientEnv`, `apps/web/vite.config.ts`.
- G2 The deployment is free-plan only (assumed): no paid bindings in either `wrangler.jsonc`.

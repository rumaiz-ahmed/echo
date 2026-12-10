# Launch checklist

Do these yourself. Nothing here has been run for you.

## 0. Before you push

- [ ] In `.github/CODEOWNERS`, replace `@your-github-username` with your GitHub username.
- [ ] In `apps/web/.env.example`, set `VITE_REPO_URL` to your real repository URL (it's also used in CI builds).
- [ ] Read `/privacy` and `PRIVACY.md` once more and confirm every sentence matches how you'll run Echo.

## 1. Pick the `.pages.dev` name

- `echo.pages.dev` is taken.
- When checked on December 10, 2026, `echo-fades`, `sayecho`, `echo-talk` and `echofades` had no site.
- If you choose something other than `echo-fades`, change `name` in `apps/web/wrangler.jsonc`.
- If a name is taken by the time you create the project, Cloudflare silently adds a random suffix. Check the URL that `wrangler pages project create` prints.

## 2. Deploy (DO Worker first, then Pages)

```sh
npx wrangler login
npx wrangler whoami                                   # confirm the right account
cd apps/feed-do && npx wrangler deploy                # creates the echo-feed Worker + Feed class
```

In the Cloudflare dashboard, go to **Turnstile → Add widget**. Add the hostname `<your-name>.pages.dev`, choose the Managed mode, and copy the site key and secret key.

```sh
npx wrangler pages project create echo-fades --production-branch main
npx wrangler pages secret put TURNSTILE_SECRET_KEY --project-name echo-fades
npx wrangler pages secret put IP_HASH_SALT --project-name echo-fades   # 32+ random chars: openssl rand -hex 32
```

Create `apps/web/.env.production.local` (it's gitignored):

```
VITE_TURNSTILE_SITE_KEY=<your real site key>
VITE_REPO_URL=https://github.com/<you>/echo
VITE_MAX_POST_LENGTH=280
VITE_POLL_MS=15000
```

```sh
cd apps/web && pnpm build && npx wrangler pages deploy
```

Open the site, post, reply, and report once to check it works end to end.

## 3. GitHub settings

**Branch protection on `main`:** go to **Settings → Rules → Rulesets → New ruleset → New branch ruleset**.

- Enforcement status: **Active**. Target branches: **Include default branch**.
- Turn on:
  - **Restrict deletions**
  - **Require a pull request before merging**
  - **Require status checks to pass**, adding:
    - `Typecheck, lint, unit tests, build, bundle budget`
    - `End-to-end (Playwright)`
    - `Lighthouse CI (mobile budgets)`
    - `Analyze JavaScript/TypeScript`
  - **Block force pushes**
  - **Require signed commits** (once signing is set up, see below)

**Security features:** go to **Settings → Security → Advanced Security** (called **Code security** on some accounts). Turn on:

- **Private vulnerability reporting**
- **Dependabot alerts**
- **Dependabot security updates**
- **Secret Protection** (secret scanning) and **Push protection**
- **Code scanning:** CodeQL already runs from `.github/workflows/codeql.yml`. Leave CodeQL "Default setup" **off** so the two don't conflict.

**Two-factor authentication:** go to your avatar → **Settings → Password and authentication → Two-factor authentication → Enable**. Prefer a passkey or an authenticator app, and save the recovery codes.

**Signed commits with SSH** (simplest option):

```sh
ssh-keygen -t ed25519 -C "echo signing key"
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
```

Then go to **Settings → SSH and GPG keys → New SSH key**, set **Key type: Signing Key**, and paste the `.pub` file. Your commits now show as **Verified**.

To sign with GPG instead: run `gpg --full-generate-key`, then `git config --global user.signingkey <KEYID>`, then `git config --global commit.gpgsign true`, and add the public key under **SSH and GPG keys → New GPG key**.

## 4. Cloudflare free limits to watch

- **Workers / Pages Functions:** 100,000 requests a day, account-wide (Pages Functions count toward this); 10 ms of CPU per request.
- **Durable Objects:**
  - 100,000 requests a day
  - SQLite: 5M rows read and 100,000 rows written a day, 5 GB stored
- **One Durable Object:** a soft limit of 1,000 requests per second. Realistic Echo traffic is about 15 per second.
- **What this means in practice:** about 400 visitor-hours of polling a day, or about 7,000 posts a day, whichever comes first. Past that, Cloudflare returns errors until midnight UTC.
- **Where to watch:** the dashboard under **Workers & Pages → echo-feed / your Pages project → Metrics**.

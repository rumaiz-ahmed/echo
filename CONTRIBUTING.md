# Contributing to Echo

Thanks for helping! Echo is small on purpose. The best contributions keep it simple, fast, kind and private.

## Set up

1. Install Node 22+ and pnpm.
2. Fork the repo and clone your fork.
3. Follow **Run it locally** in the [README](README.md). It's `pnpm install`, then copy the three example env files, then `pnpm dev`.

## Branches

Branch from `main` and name it by type:

- `feat/short-description`, for something new
- `fix/short-description`, for a bug
- `docs/…`, `test/…`, `perf/…`, `chore/…`

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org), for example:

```
feat(web): add a gentle undo after posting
fix(feed): re-arm the alarm when the feed is empty
```

Keep commits small and focused. Sign your commits if you can (see GitHub's docs on commit signature verification).

## Before you open a PR

Run these from the repo root. CI runs the same checks:

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build && pnpm check:bundle
pnpm test:e2e
```

If you changed the UI, also check it on a phone-size screen, with the keyboard only, and with reduced motion turned on.

## Opening a pull request

- Fill in the PR template. Say what changed and why, in plain words.
- Link the issue it fixes, if there is one.
- Add or update tests for behavior changes.
- Don't add dependencies unless they are clearly worth their size. The first-load JS budget is 150 KB gzipped.
- Never add analytics, trackers, third-party scripts, or anything that needs a paid Cloudflare plan.
- If your change affects what data Echo handles, update `PRIVACY.md` and the `/privacy` page so they stay exactly true.

## Good first issues

Look for the `good first issue` label. Some ideas:

- Copy improvements (kinder, shorter wording)
- Accessibility polish
- More unit tests for edge cases
- Docs for running on other platforms

## License of contributions

Echo is licensed under the [Mozilla Public License 2.0](LICENSE). By contributing, you agree that your contributions are licensed under MPL 2.0 too. New source files should start with the short MPL header used across the repo.

## Conduct

Everyone taking part agrees to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

# Security policy

## Reporting a vulnerability

**Please don't open a public issue for security problems.**

Use GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Include:

- what the problem is and where (file, endpoint, or page)
- steps to reproduce, or a proof of concept
- what an attacker could do with it

## What's in scope

- The site and its Pages Functions (`apps/web`)
- The `Feed` Durable Object Worker (`apps/feed-do`)
- Anything that could reveal who wrote a post, leak IP addresses or hashes, bypass rate limits or Turnstile, keep posts past their 4 hours, or run script in the page (XSS)
- The security headers and Content Security Policy

Out of scope:

- Problems in Cloudflare's own platform (report those to Cloudflare)
- Denial of service through sheer volume, social engineering, or physical attacks
- Reports from automated scanners with no demonstrated impact

## What to expect

- We'll acknowledge your report within **3 working days**.
- We'll share our assessment and a plan within **10 working days**.
- We'll keep you updated until it's fixed and credit you in the release notes if you'd like.

Echo is a small volunteer project, so please be patient. Thank you for helping keep people safe.

## Supported versions

Only the latest version on `main` (the one deployed) gets security fixes.

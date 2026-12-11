# Privacy and rules

_Last updated: December 11, 2026_

This is the same policy shown on Echo's `/privacy` page.

## The short version

- No accounts, no names, no emails.
- No tracking, no analytics, no ads, no cookies. The only thing kept in your browser is your random name.
- Posts and replies are deleted 4 hours after they're created.

## Your random name

When you first visit, Echo gives you a random name like calm_otter_42. It's saved only in your browser, so you keep it next time. Tap "Change" for a new one, or clear this site's data to remove it. Your name is shown on your posts and replies and is stored with them until they're deleted. Posts with the same name can be linked to each other while they're live. Anyone can get any name, so a name never proves who wrote something.

## What happens to your posts

Every post is deleted 4 hours after it's created. Replies, and replies to replies, disappear together with the post that started the thread, so they never last longer than it. A post or reply may disappear sooner if people report it. Echo keeps no archive and makes no backups.

One honest detail: Echo stores posts in Cloudflare's database (a Durable Object). Cloudflare keeps its own recovery history of that database for up to 30 days, and it can't be switched off. Echo's code never reads that history and can't show deleted posts, but we can't promise every copy is gone from Cloudflare's systems before then.

## What we briefly use

To stop spam and limit how often someone can post, we turn your IP address into a one-way hash: a scrambled code that can't be turned back into your IP. The code mixes in a secret that changes every day, so today's code can't be linked to tomorrow's. For rate limiting we keep these codes for about an hour. We never store or log your raw IP address, and we never log what you post.

When you report something, we save the report (the post's ID and the same daily code, so one person counts once) only until that post is deleted, at most 4 hours.

## Cloudflare

Cloudflare hosts Echo. When you start writing, Cloudflare Turnstile loads to check that you're a human. Cloudflare may process technical data, like your IP address and browser details, under [its own privacy policy](https://www.cloudflare.com/privacypolicy/). Echo loads no other third-party scripts.

The "Open source" button is a plain link to our code on GitHub. Echo itself sends nothing to GitHub. If you click it, you simply leave this site.

## What we can't promise

We can't promise you're completely anonymous. Don't post your name, address, phone number, or anything that could identify you or someone else. Cloudflare may have to respond to legal requests as required by law, and that could include data in its 30-day recovery history.

## Who Echo is for

Echo is for adults 18 and over. It is not for emergencies. If you're in crisis in the US, call or text **988**. If you're in danger, call your local emergency number.

## Rules

- Be kind.
- No harassment, threats, or hate.
- Nothing illegal.
- No personal info, yours or anyone else's.
- Posts that get several reports (currently 3) are hidden automatically for everyone.

## Contact

Questions or problems? Open an issue on GitHub. To report a security problem privately, use the repository's **Security** tab ("Report a vulnerability").

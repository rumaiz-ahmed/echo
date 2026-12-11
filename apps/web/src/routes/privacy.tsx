/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { env } from "@/lib/env";

export const Route = createFileRoute("/privacy")({
  component: Privacy,
});

const H2 = "mt-8 text-lg font-semibold";
const P = "mt-2 leading-relaxed text-neutral-300";
const LI = "leading-relaxed text-neutral-300";
const A = "underline underline-offset-4 text-white";

function Privacy() {
  const repo = env.VITE_REPO_URL.replace(/\/$/, "");
  useEffect(() => {
    const prev = document.title;
    document.title = "Privacy and rules · Echo";
    return () => {
      document.title = prev;
    };
  }, []);
  return (
    <article className="pb-4">
      <h1 className="text-2xl font-semibold tracking-tight">Privacy and rules</h1>
      <p className="mt-1 text-sm text-muted-foreground">Last updated: December 11, 2026</p>

      <h2 className={H2}>The short version</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li className={LI}>No accounts, no names, no emails.</li>
        <li className={LI}>No tracking, no analytics, no ads, no cookies. The only thing kept in your browser is your random name.</li>
        <li className={LI}>Posts and replies are deleted 4 hours after they're created.</li>
      </ul>

      <h2 className={H2}>Your random name</h2>
      <p className={P}>
        When you first visit, Echo gives you a random name like calm_otter_42. It's saved only in your browser, so you keep it next time. Tap "Change" for a new one, or clear this site's data to remove it. Your name is shown on your posts and replies and is stored with them until they're deleted. Posts with the same name can be linked to each other while they're live. Anyone can get any name, so a name never proves who wrote something.
      </p>

      <h2 className={H2}>What happens to your posts</h2>
      <p className={P}>
        Every post is deleted 4 hours after it's created. Replies, and replies to replies, disappear together with the
        post that started the thread, so they never last longer than it. A post or reply may disappear sooner if people report it. Echo keeps
        no archive and makes no backups.
      </p>
      <p className={P}>
        One honest detail: Echo stores posts in Cloudflare's database (a Durable Object). Cloudflare keeps its own
        recovery history of that database for up to 30 days, and it can't be switched off. Echo's code never reads
        that history and can't show deleted posts, but we can't promise every copy is gone from Cloudflare's systems
        before then.
      </p>

      <h2 className={H2}>What we briefly use</h2>
      <p className={P}>
        To stop spam and limit how often someone can post, we turn your IP address into a one-way hash (a scrambled code
        that can't be turned back into your IP). The code mixes in a secret that changes every day, so today's code
        can't be linked to tomorrow's. For rate limiting we keep these codes for about an hour. We never store or log
        your raw IP address, and we never log what you post.
      </p>
      <p className={P}>
        When you report something, we save the report (the post's ID and the same daily code, so one person counts
        once) only until that post is deleted, at most 4 hours.
      </p>

      <h2 className={H2}>Cloudflare</h2>
      <p className={P}>
        Cloudflare hosts Echo. When you start writing, Cloudflare Turnstile loads to check that you're a human. Cloudflare
        may process technical data (like your IP address and browser details) under{" "}
        <a className={A} href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">
          its own privacy policy
        </a>
        . Echo loads no other third-party scripts.
      </p>
      <p className={P}>
        The "Open source" button is a plain link to our code on GitHub. Echo itself sends nothing to GitHub; if you click
        it, you simply leave this site.
      </p>

      <h2 className={H2}>What we can't promise</h2>
      <p className={P}>
        We can't promise you're completely anonymous. Don't post your name, address, phone number, or anything that
        could identify you or someone else. Cloudflare may have to respond to legal requests as required by law, and
        that could include data in its 30-day recovery history.
      </p>

      <h2 className={H2}>Who Echo is for</h2>
      <p className={P}>
        Echo is for adults 18 and over. It is not for emergencies. If you're in crisis in the US, call or text{" "}
        <a className={A} href="tel:988">
          988
        </a>
        . If you're in danger, call your local emergency number.
      </p>

      <h2 className={H2}>Rules</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li className={LI}>Be kind.</li>
        <li className={LI}>No harassment, threats, or hate.</li>
        <li className={LI}>Nothing illegal.</li>
        <li className={LI}>No personal info, yours or anyone else's.</li>
        <li className={LI}>
          Posts that get several reports (currently 3) are hidden automatically for everyone.
        </li>
      </ul>

      <h2 className={H2}>Contact</h2>
      <p className={P}>
        Questions or problems? Open an issue on{" "}
        <a className={A} href={`${repo}/issues`} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        . To report a security problem privately, use{" "}
        <a className={A} href={`${repo}/security`} target="_blank" rel="noopener noreferrer">
          GitHub Security
        </a>
        .
      </p>

      <p className="mt-10">
        <Link to="/" className={A}>
          Back to Echo
        </Link>
      </p>
    </article>
  );
}

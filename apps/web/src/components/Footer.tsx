/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Link } from "@tanstack/react-router";
import { env } from "@/lib/env";

export function Footer() {
  const repo = env.VITE_REPO_URL.replace(/\/$/, "");
  return (
    <footer className="mx-auto w-full max-w-xl px-4 pb-10 pt-10 text-[13px] leading-relaxed text-muted-foreground">
      <p className="text-foreground">Posts vanish after 4 hours. No accounts, no tracking.</p>
      <p className="mt-2">
        If you're in crisis, call or text{" "}
        <a href="tel:988" className="font-semibold text-foreground underline underline-offset-4">
          988
        </a>{" "}
        (US). If you're in danger, call your local emergency number.
      </p>
      <p className="mt-4">
        Echo is open source (MPL 2.0).{" "}
        <a href={repo} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
          View the code
        </a>{" "}
        and{" "}
        <a
          href={`${repo}/blob/main/CONTRIBUTING.md`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          contribute
        </a>
        . Read our{" "}
        <Link to="/privacy" className="underline underline-offset-4 hover:text-foreground">
          privacy promise
        </Link>
        .
      </p>
    </footer>
  );
}

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { GitHubLogoIcon } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";

export function OpenSourceButton() {
  return (
    <Button asChild variant="outline" size="sm" className="lift press rounded-full border-neutral-700 bg-black px-3 hover:bg-black">
      <a
        href={env.VITE_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Echo is open source. View the code on GitHub (opens in a new tab)"
        data-testid="open-source"
      >
        <GitHubLogoIcon aria-hidden="true" className="size-4" />
        <span className="hidden min-[360px]:inline">Open source</span>
      </a>
    </Button>
  );
}

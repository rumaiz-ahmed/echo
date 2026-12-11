/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import type { SVGProps } from "react";

// The few icons Echo uses, inline, so no icon library ships to the browser.
type P = SVGProps<SVGSVGElement>;
const base = { width: 15, height: 15, viewBox: "0 0 15 15", fill: "none", "aria-hidden": true } as const;

export const GitHubIcon = (p: P) => (
  <svg {...base} {...p}>
    <path
      fill="currentColor"
      fillRule="evenodd"
      clipRule="evenodd"
      d="M7.5.25a7.25 7.25 0 0 0-2.292 14.13c.363.066.495-.158.495-.35 0-.172-.006-.628-.01-1.233-2.016.438-2.442-.972-2.442-.972-.33-.838-.805-1.06-.805-1.06-.658-.45.05-.441.05-.441.728.051 1.11.747 1.11.747.647 1.108 1.697.788 2.11.602.066-.468.254-.788.461-.969-1.61-.183-3.302-.805-3.302-3.583 0-.792.283-1.438.747-1.945-.075-.183-.324-.92.071-1.918 0 0 .609-.195 1.994.744A6.95 6.95 0 0 1 7.5 3.756a6.94 6.94 0 0 1 1.816.244c1.384-.939 1.992-.744 1.992-.744.396.998.147 1.735.072 1.918.465.507.746 1.153.746 1.945 0 2.785-1.695 3.398-3.31 3.577.26.224.492.666.492 1.343 0 .97-.009 1.751-.009 1.989 0 .194.131.42.499.35A7.25 7.25 0 0 0 7.5.25Z"
    />
  </svg>
);

export const ReplyIcon = (p: P) => (
  <svg {...base} viewBox="0 0 24 24" {...p}>
    <path
      d="M20.656 17.008a9.993 9.993 0 1 0-3.59 3.615L22 22Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

export const MoreIcon = (p: P) => (
  <svg {...base} viewBox="0 0 24 24" {...p}>
    <circle cx="5" cy="12" r="1.6" fill="currentColor" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    <circle cx="19" cy="12" r="1.6" fill="currentColor" />
  </svg>
);

export const ShuffleIcon = (p: P) => (
  <svg {...base} viewBox="0 0 24 24" {...p}>
    <path
      d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BackIcon = (p: P) => (
  <svg {...base} viewBox="0 0 24 24" {...p}>
    <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

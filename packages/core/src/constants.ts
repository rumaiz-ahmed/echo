/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** How long every post and reply lives. */
export const TTL_MS = 4 * 60 * 60 * 1000;
/** Default max length, counted in visible characters. */
export const DEFAULT_MAX_LENGTH = 280;
/** Posts dim during their last 10 minutes. */
export const FADING_MS = 10 * 60 * 1000;

/** Deepest reply allowed: post (0) -> reply (1) -> ... -> depth 6. */
export const MAX_DEPTH = 6;

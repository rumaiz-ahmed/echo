/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { clsx, type ClassValue } from "clsx";

/**
 * Join class names. We skip tailwind-merge (it cost ~50ms of startup on a
 * slow phone); where a component overrides a base class we use Tailwind's
 * important suffix (e.g. `rounded-full!`) instead.
 */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

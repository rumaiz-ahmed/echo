/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { useSyncExternalStore } from "react";
import { isValidName, randomName } from "@echo/core";

/**
 * Your random name. It is the one thing Echo keeps in your browser, so you
 * keep the same name next time. If storage is blocked (private mode), the
 * name lives in memory for this visit only.
 */
const KEY = "echo:name";
const listeners = new Set<() => void>();
let current: string | null = read();

function read(): string | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return isValidName(v) ? v : null;
  } catch {
    return null;
  }
}

function setName(name: string) {
  current = name;
  try {
    window.localStorage.setItem(KEY, name);
  } catch {
    /* storage blocked: keep it for this visit */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useName() {
  const name = useSyncExternalStore(subscribe, () => current);
  return {
    name,
    setName,
    /** Pick a different random name and keep it. */
    shuffle: () => {
      let next = randomName();
      while (next === current) next = randomName();
      setName(next);
      return next;
    },
  };
}

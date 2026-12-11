/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Random usernames like "calm_otter_42". The words are fixed and friendly, and
 * the server accepts only names built from these lists, so nobody can post as
 * "admin" or anything offensive. A name is not an account: anyone can pick
 * any name, so it never proves who wrote a post.
 */
export const ADJECTIVES = [
  "amber", "autumn", "breezy", "bright", "calm", "cheerful", "clever", "coral",
  "cosmic", "cozy", "curious", "dreamy", "eager", "fuzzy", "gentle", "glad",
  "golden", "happy", "hazy", "honest", "hopeful", "humble", "jolly", "kind",
  "lively", "lucky", "lunar", "mellow", "merry", "mild", "misty", "nimble",
  "noble", "patient", "plucky", "polite", "quick", "quiet", "rosy", "shy",
  "silver", "sleepy", "snowy", "soft", "spry", "starry", "steady", "sunny",
  "sweet", "swift", "tender", "tidy", "upbeat", "velvet", "vivid", "warm",
  "wise", "wistful", "witty", "zesty", "brave", "proud", "breezy", "silly",
].filter((w, i, a) => a.indexOf(w) === i);

export const ANIMALS = [
  "badger", "beaver", "bison", "camel", "crane", "deer", "dolphin", "duck",
  "eagle", "ferret", "finch", "fox", "gecko", "goose", "hare", "hedgehog",
  "heron", "ibis", "kiwi", "koala", "lemur", "lion", "llama", "lynx",
  "magpie", "marten", "mole", "moose", "moth", "newt", "ocelot", "orca",
  "osprey", "otter", "owl", "panda", "panther", "parrot", "pelican", "penguin",
  "puffin", "quail", "rabbit", "raccoon", "raven", "robin", "salmon", "seal",
  "shrew", "sloth", "sparrow", "squid", "stork", "swan", "tapir", "tiger",
  "toad", "turtle", "walrus", "whale", "wolf", "wombat", "yak", "heron",
].filter((w, i, a) => a.indexOf(w) === i);

const ADJ = new Set(ADJECTIVES);
const ANI = new Set(ANIMALS);
const NAME_RE = /^([a-z]+)_([a-z]+)_([1-9][0-9])$/;

function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0]! % max;
}

/** A fresh random name, e.g. "calm_otter_42". */
export function randomName(): string {
  const adj = ADJECTIVES[randomInt(ADJECTIVES.length)]!;
  const animal = ANIMALS[randomInt(ANIMALS.length)]!;
  return `${adj}_${animal}_${10 + randomInt(90)}`;
}

/** True only for names built from the lists above. */
export function isValidName(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 40) return false;
  const m = NAME_RE.exec(v);
  return !!m && ADJ.has(m[1]!) && ANI.has(m[2]!);
}

/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/** One shared ticking clock for every countdown (cheap, and no flicker). */
const ClockContext = createContext<number>(Date.now());

export function ClockProvider({ offset, children }: { offset: number; children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    setNow(Date.now() + offset);
    const id = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(id);
  }, [offset]);
  return <ClockContext.Provider value={now}>{children}</ClockContext.Provider>;
}

export const useNow = () => useContext(ClockContext);

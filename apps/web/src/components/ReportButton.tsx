/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Suspense, lazy, useRef, useState } from "react";
import { notify } from "@/lib/toast";
import { api } from "@/lib/api";
import { env } from "@/lib/env";
import { messageFor } from "@/lib/messages";
import { getTurnstileToken, preloadTurnstile } from "@/lib/turnstile";
import { MoreIcon } from "./icons";

const load = () => import("./ReportDialog");
const ReportDialog = lazy(load);

export function ReportButton({ id, kind, onReported }: { id: string; kind: "post" | "reply"; onReported: () => void }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const turnstileBox = useRef<HTMLDivElement>(null);

  const confirm = async () => {
    setOpen(false);
    let token: string;
    try {
      token = await getTurnstileToken(env.VITE_TURNSTILE_SITE_KEY, turnstileBox.current!);
    } catch {
      notify(messageFor({ error: navigator.onLine ? "human_check_failed" : "offline" }));
      return;
    }
    const r = await api.report(id, token);
    if (r.ok || r.error.error === "not_found") {
      onReported();
      notify("Thanks for letting us know. We hid it for now.");
    } else {
      notify(messageFor(r.error));
    }
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={`Report this ${kind}`}
        aria-haspopup="dialog"
        title="Report"
        onPointerDown={() => {
          void load();
          void preloadTurnstile().catch(() => {});
        }}
        onFocus={() => void load()}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
        className="press -my-2 -mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-neutral-900 hover:text-white"
      >
        <MoreIcon className="size-5" />
      </button>
      <div ref={turnstileBox} className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 empty:hidden" />
      {mounted && (
        <Suspense fallback={null}>
          <ReportDialog
            open={open}
            onOpenChange={setOpen}
            returnFocusTo={() => trigger.current}
            kind={kind}
            onConfirm={() => void confirm()}
          />
        </Suspense>
      )}
    </>
  );
}

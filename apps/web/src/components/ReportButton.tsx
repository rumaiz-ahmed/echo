/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { Suspense, lazy, useRef, useState } from "react";
import { notify } from "@/lib/toast";
import { api } from "@/lib/api";
import { messageFor } from "@/lib/messages";
import { MoreIcon } from "./icons";

const load = () => import("./ReportDialog");
const ReportDialog = lazy(load);

export function ReportButton({ id, kind, onReported }: { id: string; kind: "post" | "reply"; onReported: () => void }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  const confirm = async () => {
    setOpen(false);
    const r = await api.report(id);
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
        onPointerDown={() => void load()}
        onFocus={() => void load()}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
        className="press -my-2 -mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-neutral-900 hover:text-white"
      >
        <MoreIcon className="size-5" />
      </button>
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

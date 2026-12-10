/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import { DotsHorizontalIcon } from "@radix-ui/react-icons";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { api } from "@/lib/api";
import { messageFor } from "@/lib/messages";

export function ReportButton({ id, kind, onReported }: { id: string; kind: "post" | "reply"; onReported: () => void }) {
  const [open, setOpen] = useState(false);
  const confirm = async () => {
    setOpen(false);
    const r = await api.report(id);
    if (r.ok || r.error.error === "not_found") {
      onReported();
      toast("Thanks for letting us know. We hid it for now.");
    } else {
      toast(messageFor(r.error));
    }
  };
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          aria-label={`Report this ${kind}`}
          title="Report"
          className="press -my-2 -mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-neutral-900 hover:text-white"
        >
          <DotsHorizontalIcon className="size-5" aria-hidden="true" />
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="sheet max-w-sm border-neutral-800 bg-neutral-950">
        <AlertDialogHeader>
          <AlertDialogTitle>Report this {kind}?</AlertDialogTitle>
          <AlertDialogDescription>
            We'll hide it for you right away. If a few people report it, it's hidden for everyone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="press min-h-11 rounded-full">Cancel</AlertDialogCancel>
          <AlertDialogAction className="press min-h-11 rounded-full font-semibold" onClick={() => void confirm()}>
            Report
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

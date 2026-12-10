/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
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
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { messageFor } from "@/lib/messages";

export function ReportButton({ id, kind, onHidden }: { id: string; kind: "post" | "reply"; onHidden: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const confirm = async () => {
    setOpen(false);
    const r = await api.report(id);
    if (r.ok || (!r.ok && r.error.error === "not_found")) {
      onHidden(id);
      toast("Thanks, we hid it for now.");
    } else {
      toast(messageFor(r.error));
    }
  };
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="press rounded-full px-3 text-neutral-400 hover:text-white">
          Report
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-sm border-neutral-700 bg-neutral-950">
        <AlertDialogHeader>
          <AlertDialogTitle>Report this {kind}?</AlertDialogTitle>
          <AlertDialogDescription>
            We'll hide it from you now. If a few people report it, it's hidden for everyone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="press min-h-11">Cancel</AlertDialogCancel>
          <AlertDialogAction className="press min-h-11" onClick={() => void confirm()}>
            Report
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

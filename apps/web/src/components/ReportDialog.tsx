/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  kind: "post" | "reply";
  onConfirm: () => void;
  returnFocusTo: () => HTMLElement | null;
};

export default function ReportDialog({ open, onOpenChange, kind, onConfirm, returnFocusTo }: Props) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className="sheet border-neutral-800! bg-neutral-950! sm:max-w-sm!"
        onCloseAutoFocus={(e) => {
          // Our trigger is outside Radix, so hand focus back to it ourselves.
          const el = returnFocusTo();
          if (el?.isConnected) {
            e.preventDefault();
            el.focus();
          }
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Report this {kind}?</AlertDialogTitle>
          <AlertDialogDescription>
            We'll hide it for you right away. If a few people report it, it's hidden for everyone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="press min-h-11 rounded-full!">Cancel</AlertDialogCancel>
          <AlertDialogAction className="press min-h-11 rounded-full! font-semibold!" onClick={onConfirm}>
            Report
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

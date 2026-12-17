"use client";

import { useEffect, useRef, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import { copyThenPasteIntoBccSentence } from "./bcc-sentences";
import { joinedAddresses } from "./joined-addresses";

/** A button that opens a popup with the addresses selected, so the admin can copy them by hand when the clipboard refuses. */
export function ShowAddressesDialog({ emails }: { emails: string[] }) {
  const boxRef = useRef<HTMLTextAreaElement>(null);

  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="ghost" className="w-full md:w-auto" />}
        disabled={emails.length === 0}
      >
        Show addresses
      </DialogTrigger>
      <DialogContent initialFocus={boxRef}>
        <DialogHeader>
          <DialogTitle>Addresses to copy ({emails.length})</DialogTitle>
        </DialogHeader>
        <AddressesBox boxRef={boxRef} addressesText={joinedAddresses(emails)} />
        <p className="text-muted-foreground">
          {copyThenPasteIntoBccSentence(emails.length)}
        </p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type AddressesBoxProps = {
  boxRef: RefObject<HTMLTextAreaElement | null>;
  addressesText: string;
};

/** A read-only box that selects all its text when it appears, so one copy keystroke takes every address. */
function AddressesBox({ boxRef, addressesText }: AddressesBoxProps) {
  useEffect(() => {
    boxRef.current?.setSelectionRange(0, addressesText.length);
  }, [boxRef, addressesText]);

  return (
    <Textarea
      ref={boxRef}
      readOnly
      aria-label="Addresses"
      value={addressesText}
      className="max-h-48 overflow-y-auto"
    />
  );
}

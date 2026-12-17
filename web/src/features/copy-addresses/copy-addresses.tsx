"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { pasteIntoBccSentence } from "./bcc-sentences";
import { joinedAddresses } from "./joined-addresses";
import { ShowAddressesDialog } from "./show-addresses-dialog";

/**
 * The button label and the two notes arrive as plain strings, not functions,
 * so a server component can pass them: it can't pass functions to this client one.
 */
type CopyAddressesProps = {
  emails: string[];
  buttonLabel: string;
  copiedNote: string;
  noneToCopyNote: string;
};

const refusedCopyWords =
  "Couldn't copy the addresses. Your browser blocked the clipboard; click again, or use Show addresses to copy them by hand.";

/** What the last click did: null before any click. */
type CopyOutcome = "copied" | "refused" | null;

/** Copies the email addresses, comma-separated, to the clipboard and says it did, or why it can't. */
export function CopyAddresses({
  emails,
  buttonLabel,
  copiedNote,
  noneToCopyNote,
}: CopyAddressesProps) {
  const [copyOutcome, setCopyOutcome] = useState<CopyOutcome>(null);
  const hasNoAddress = emails.length === 0;

  async function copyAddresses() {
    try {
      await navigator.clipboard.writeText(joinedAddresses(emails));
      setCopyOutcome("copied");
    } catch {
      // A refused write rejects; a missing clipboard (plain http) throws a TypeError.
      setCopyOutcome("refused");
    }
  }

  return (
    <div className="flex flex-col gap-1 md:items-end">
      <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
        <Button
          variant="outline"
          className="w-full md:w-auto"
          disabled={hasNoAddress}
          onClick={copyAddresses}
        >
          {buttonLabel}
        </Button>
        <ShowAddressesDialog emails={emails} />
      </div>
      {hasNoAddress && <StatusNote noteText={noneToCopyNote} />}
      {copyOutcome === "copied" && (
        <StatusNote
          noteText={`${copiedNote} ${pasteIntoBccSentence(emails.length)}`}
        />
      )}
      {copyOutcome === "refused" && (
        <p role="alert" className="text-sm text-destructive">
          {refusedCopyWords}
        </p>
      )}
    </div>
  );
}

/** A grey line that screen readers announce when it appears. */
function StatusNote({ noteText }: { noteText: string }) {
  return (
    <p role="status" className="text-sm text-muted-foreground">
      {noteText}
    </p>
  );
}

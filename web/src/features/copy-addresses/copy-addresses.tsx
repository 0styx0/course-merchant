"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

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

/** Tells the admin where to paste: a paste into To shows every address to every student. */
function bccSentence(addressCount: number) {
  const pasted = addressCount === 1 ? "it" : "them";
  return `Paste ${pasted} into Bcc, not To.`;
}

const refusedCopyWords =
  "Couldn't copy the addresses. Your browser blocked the clipboard; click again or allow clipboard access.";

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
      await navigator.clipboard.writeText(emails.join(", "));
      setCopyOutcome("copied");
    } catch {
      // A refused write rejects; a missing clipboard (plain http) throws a TypeError.
      setCopyOutcome("refused");
    }
  }

  return (
    <div className="flex flex-col gap-1 md:items-end">
      <Button
        variant="outline"
        className="w-full md:w-auto"
        disabled={hasNoAddress}
        onClick={copyAddresses}
      >
        {buttonLabel}
      </Button>
      {hasNoAddress && <StatusNote noteText={noneToCopyNote} />}
      {copyOutcome === "copied" && (
        <StatusNote noteText={`${copiedNote} ${bccSentence(emails.length)}`} />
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

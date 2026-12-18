import { goodStandingEmails } from "@/features/admin-students/standing/good-standing-emails";
import { CopyAddresses } from "@/features/copy-addresses/copy-addresses";
import type { AdminCustomer } from "@/lib/types";

function addressCountWords(addressCount: number, isSearching: boolean) {
  const noun = addressCount === 1 ? "address" : "addresses";
  return isSearching
    ? `${addressCount} matching ${noun}`
    : `${addressCount} ${noun}`;
}

/**
 * The Copy block for the subscribed students the search shows. Its button
 * says "matching" while a search is on, so a search left in the box shows on
 * the button.
 */
export function StudentSearchCopy({
  matchingSubscribed,
  isSearching,
}: {
  matchingSubscribed: AdminCustomer[];
  isSearching: boolean;
}) {
  const emails = goodStandingEmails(matchingSubscribed);
  const countWords = addressCountWords(emails.length, isSearching);
  return (
    <div className="mt-4">
      {/* A new key when the emails change, so a changed list clears the old Copied note. */}
      <CopyAddresses
        key={emails.join(",")}
        emails={emails}
        buttonLabel={`Copy ${countWords}`}
        copiedNote={`Copied ${countWords}.`}
        noneToCopyNote="No students in good standing to copy."
      />
    </div>
  );
}

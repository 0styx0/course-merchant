"use client";

import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  selectSubscribedStudents,
  selectUnsubscribedStudents,
} from "@/features/admin-students/lists/customer-groups";
import {
  SubscribedRows,
  UnsubscribedSection,
} from "@/features/admin-students/lists/student-sections";
import { UnfinishedCheckoutList } from "@/features/admin-students/lists/unfinished-checkout-list";
import type { AdminCustomer } from "@/lib/types";

import { matchesCustomerSearch } from "./matches-customer-search";
import { StudentSearchCopy } from "./student-search-copy";

function StudentSearchBox({
  searchText,
  onSearchTextChange,
}: {
  searchText: string;
  onSearchTextChange: (searchText: string) => void;
}) {
  const boxId = useId();
  return (
    <div className="mt-4 space-y-2">
      <Label htmlFor={boxId}>Search by name or email</Label>
      <Input
        id={boxId}
        type="text"
        value={searchText}
        onChange={(event) => onSearchTextChange(event.target.value)}
      />
    </div>
  );
}

/** A status element that stays in the page, so a screen reader announces the line when it fills. */
function NoMatchLine({ unmatchedText }: { unmatchedText: string }) {
  return (
    <p role="status" className="mt-6 text-muted-foreground">
      {unmatchedText !== "" && `No one matches “${unmatchedText}”.`}
    </p>
  );
}

function findMatching(customers: AdminCustomer[], searchText: string) {
  return customers.filter((customer) =>
    matchesCustomerSearch(customer, searchText),
  );
}

/**
 * The search box, the Copy block and the three student lists. Each list shows
 * only the customers matching the typed text, and its heading keeps its total.
 * With no students at all there is no box, and the unfinished checkouts show
 * unsearched. The Copy block takes only the matching subscribed students.
 */
export function SearchableStudentLists({
  allStudents,
  unfinishedCheckouts,
}: {
  allStudents: AdminCustomer[];
  unfinishedCheckouts: AdminCustomer[];
}) {
  const [searchText, setSearchText] = useState("");
  const trimmedSearchText = searchText.trim();
  const subscribed = selectSubscribedStudents(allStudents);
  const unsubscribed = selectUnsubscribedStudents(allStudents);
  const matchingSubscribed = findMatching(subscribed, trimmedSearchText);
  const matchingUnsubscribed = findMatching(unsubscribed, trimmedSearchText);
  const matchingUnfinished = findMatching(
    unfinishedCheckouts,
    trimmedSearchText,
  );
  const isNothingMatching =
    trimmedSearchText !== "" &&
    matchingSubscribed.length +
      matchingUnsubscribed.length +
      matchingUnfinished.length ===
      0;

  return (
    <>
      {allStudents.length > 0 && (
        <StudentSearchBox
          searchText={searchText}
          onSearchTextChange={setSearchText}
        />
      )}
      {matchingSubscribed.length > 0 && (
        <StudentSearchCopy
          matchingSubscribed={matchingSubscribed}
          isSearching={trimmedSearchText !== ""}
        />
      )}
      <SubscribedRows
        matchingSubscribed={matchingSubscribed}
        totalCount={subscribed.length}
        allStudents={allStudents}
      />
      <UnsubscribedSection
        matchingUnsubscribed={matchingUnsubscribed}
        totalCount={unsubscribed.length}
      />
      <UnfinishedCheckoutList
        matchingCustomers={matchingUnfinished}
        totalCount={unfinishedCheckouts.length}
      />
      <NoMatchLine unmatchedText={isNothingMatching ? trimmedSearchText : ""} />
    </>
  );
}

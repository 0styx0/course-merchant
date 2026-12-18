/**
 * Whether a customer's name or email contains the search text, ignoring case and outer spaces.
 * Accented letters stay distinct ("jose" misses "José"), as docs/admin-students-view.md decides.
 */
export function matchesCustomerSearch(
  customer: { name: string; email: string },
  searchText: string,
) {
  const text = searchText.trim().toLowerCase();
  return (
    customer.name.toLowerCase().includes(text) ||
    customer.email.toLowerCase().includes(text)
  );
}

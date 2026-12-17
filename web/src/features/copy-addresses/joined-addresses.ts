/** The addresses as one comma-separated line, the form an email's Bcc field accepts. */
export function joinedAddresses(emails: string[]) {
  return emails.join(", ");
}

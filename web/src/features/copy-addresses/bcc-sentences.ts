/** "it" for one address, "them" for several, so the Bcc advice reads right for any count. */
function addressPronoun(addressCount: number) {
  return addressCount === 1 ? "it" : "them";
}

/** Shown after Copy: a paste into To shows every address to every student. */
export function pasteIntoBccSentence(addressCount: number) {
  return `Paste ${addressPronoun(addressCount)} into Bcc, not To.`;
}

/** Shown in the Show addresses popup, where the admin still has to copy by hand. */
export function copyThenPasteIntoBccSentence(addressCount: number) {
  return `Copy ${addressPronoun(addressCount)}, then paste into Bcc, not To.`;
}

import { isFreePrice } from "./is-free-price";

/** "$99", "$49.50" or "Free" from an amount in cents: whole amounts drop their decimals, and 0 reads "Free". */
export function formatPrice(amount: number, currency: string) {
  if (isFreePrice(amount)) return "Free";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    trailingZeroDisplay: "stripIfInteger",
  }).format(amount / 100);
}

/** "Jan 3, 2027, 9:00 AM": a moment as wall-clock time in the zone, in US style. */
export function formatDateTime(ms: number, timeZone: string) {
  return (
    new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone,
    })
      .format(ms)
      // Newer ICU puts a narrow no-break space before AM/PM.
      .replace(/\u202f/g, " ")
  );
}

/** Returns a formatter that writes a medium date ("Nov 9, 2026" in en-US) in the given zone and locale. */
export function dateOnlyFormatter(timeZone: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: timeZone,
  });
}

/** "Nov 9, 2026" in the given zone: the US-style date-only text the admin pages show. */
export function formatAdminDay(isoTime: string, timeZone: string) {
  return dateOnlyFormatter(timeZone, "en-US").format(new Date(isoTime));
}

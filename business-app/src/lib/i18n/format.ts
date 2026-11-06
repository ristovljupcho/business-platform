import type { Language } from "./messages";

export function formatMoney(
  language: Language,
  amount: number,
  currency: string,
): string {
  const formatter = new Intl.NumberFormat(
    language === "mk" ? "mk-MK" : "en-GB",
    { style: "currency", currency, maximumFractionDigits: 2 },
  );
  if (language !== "mk" || formatter.resolvedOptions().locale.startsWith("mk"))
    return formatter.format(amount);
  // Some embedded browsers ship English-only ICU data. Preserve Macedonian separators there too.
  const parts = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).formatToParts(amount);
  return (
    parts
      .map((part) =>
        part.type === "group"
          ? "."
          : part.type === "decimal"
            ? ","
            : part.value,
      )
      .join("") +
    "\u00a0" +
    (currency === "MKD" ? "ден." : currency)
  );
}

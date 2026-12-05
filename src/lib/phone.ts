import { parsePhoneNumberFromString } from "libphonenumber-js";

// Phone numbers are stored in the international E.164 form (+905321234567)
// and shown grouped (+90 532 123 45 67). Numbers without a country code are
// read as Turkish.

export function formatPhone(raw: string | null | undefined): string {
  if (!raw) return "";
  const p = parsePhoneNumberFromString(raw, "TR");
  return p?.isValid() ? p.formatInternational() : raw;
}

export function telHref(raw: string): string {
  const p = parsePhoneNumberFromString(raw, "TR");
  return `tel:${p?.isValid() ? p.number : raw.replace(/[^\d+]/g, "")}`;
}

// Turns any stored or typed number into E.164 when it can be read.
export function normalizePhone(raw: string | null | undefined): string | null {
  const s = raw?.trim();
  if (!s) return null;
  const p = parsePhoneNumberFromString(s, "TR");
  return p?.isValid() ? p.number : s;
}

export function phoneIsValid(raw: string | null | undefined): boolean {
  if (!raw?.trim()) return true;
  return !!parsePhoneNumberFromString(raw, "TR")?.isValid();
}

"use client";

import { useMemo, useState } from "react";
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { inputClass } from "@/components/form";
export {
  formatPhone,
  telHref,
  normalizePhone,
  phoneIsValid,
} from "@/lib/phone";

// Phone numbers are stored in the international E.164 form (+905321234567)
// and shown grouped (+90 532 123 45 67).

const FIRST: CountryCode[] = [
  "TR",
  "GR",
  "CY",
  "GB",
  "DE",
  "NL",
  "AE",
  "SG",
  "CN",
  "US",
];

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(["tr"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function split(value: string | null | undefined): {
  country: CountryCode;
  national: string;
} {
  const p = value ? parsePhoneNumberFromString(value, "TR") : undefined;
  if (p?.country) return { country: p.country, national: p.formatNational() };
  return { country: "TR", national: value?.replace(/^\+90\s*/, "") ?? "" };
}

export function PhoneInput({
  value,
  onChange,
  id,
}: {
  value: string | null | undefined;
  onChange: (v: string) => void;
  id?: string;
}) {
  const initial = useMemo(() => split(value), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [national, setNational] = useState(initial.national);

  const countries = useMemo(() => {
    const rest = getCountries()
      .filter((c) => !FIRST.includes(c))
      .sort((a, b) => countryName(a).localeCompare(countryName(b), "tr"));
    return [...FIRST, ...rest];
  }, []);

  function emit(c: CountryCode, n: string) {
    const digits = n.replace(/\D/g, "");
    if (!digits) return onChange("");
    const p = parsePhoneNumberFromString(n, c);
    onChange(
      p ? p.number : `+${getCountryCallingCode(c)}${digits.replace(/^0+/, "")}`,
    );
  }

  const valid =
    !national.trim() ||
    !!parsePhoneNumberFromString(national, country)?.isValid();
  const example = country === "TR" ? "532 123 45 67" : "";

  return (
    <div>
      <div className="flex gap-2">
        <div className="w-28 shrink-0">
          <select
            value={country}
            onChange={(e) => {
              const c = e.target.value as CountryCode;
              setCountry(c);
              emit(c, national);
            }}
            className={inputClass}
            aria-label="Ülke kodu"
          >
            {countries.map((c) => (
              <option key={c} value={c}>
                {c} +{getCountryCallingCode(c)}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0 flex-1">
          <input
            id={id}
            type="tel"
            aria-label="Telefon numarası"
            inputMode="tel"
            autoComplete="tel-national"
            value={national}
            placeholder={example}
            onChange={(e) => {
              const typed = e.target.value;
              // Format while typing, unless the user is deleting.
              const next =
                typed.length > national.length
                  ? new AsYouType(country).input(typed)
                  : typed;
              setNational(next);
              emit(country, next);
            }}
            className={`${inputClass} min-w-0 ${valid ? "" : "border-amber-500"}`}
          />
        </div>
      </div>
      {!valid && (
        <p className="mt-1 text-xs text-amber-700">
          Numara eksik veya hatalı görünüyor.
        </p>
      )}
    </div>
  );
}

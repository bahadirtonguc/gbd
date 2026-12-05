"use client";

import { inputClass } from "@/components/form";
import { TR_PROVINCES } from "@/lib/reference/tr-provinces";

// Filter: one of the 81 provinces.
export function ProvinceSelect({ value, onChange, allLabel = "Tüm iller" }: { value: string; onChange: (v: string) => void; allLabel?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} aria-label="İl">
      <option value="">{allLabel}</option>
      {TR_PROVINCES.map((p) => (
        <option key={p.value} value={p.value}>
          {p.label}
        </option>
      ))}
    </select>
  );
}

// Entry: suggests the provinces but still accepts a city abroad.
export function CityInput({ value, onChange, className = inputClass }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <>
      <input value={value} onChange={(e) => onChange(e.target.value)} list="tr-provinces" className={className} placeholder="İl seçin veya yazın" />
      <datalist id="tr-provinces">
        {TR_PROVINCES.map((p) => (
          <option key={p.value} value={p.value} />
        ))}
      </datalist>
    </>
  );
}

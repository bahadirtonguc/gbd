"use client";

// Member and company data is kept in English letters, so the same name is not
// stored twice (Sisli / Şişli). Turkish letters typed into any field inside
// this wrapper are converted as they are typed. Fields that may keep Turkish
// letters carry data-allow-turkish.
const MAP: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", İ: "I", ö: "o", ş: "s", ü: "u",
  Ç: "C", Ğ: "G", Ö: "O", Ş: "S", Ü: "U", â: "a", î: "i", û: "u", Â: "A", Î: "I", Û: "U",
};
const RE = /[çğıİöşüÇĞÖŞÜâîûÂÎÛ]/g;

export const toLatin = (s: string) => s.replace(RE, (c) => MAP[c] ?? c);

function onInput(e: React.FormEvent<HTMLDivElement>) {
  const el = e.target as HTMLInputElement | HTMLTextAreaElement;
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
  if (el.type === "password" || el.closest("[data-allow-turkish]") || !RE.test(el.value)) return;
  RE.lastIndex = 0;
  const { selectionStart, selectionEnd } = el;
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, toLatin(el.value));
  try {
    el.setSelectionRange(selectionStart, selectionEnd);
  } catch {
    // some input types (email, date) have no selection
  }
}

export function LatinOnly({ children }: { children: React.ReactNode }) {
  return (
    <div onInputCapture={onInput} className="contents">
      {children}
    </div>
  );
}

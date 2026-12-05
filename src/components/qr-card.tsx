"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

// QR code for the member's public card, with download and copy.
export function QrCard({ url, name }: { url: string; name: string }) {
  const [svg, setSvg] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#262e67", light: "#ffffff" } }).then(setSvg);
  }, [url]);

  async function downloadPng() {
    const data = await QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: "M", color: { dark: "#262e67", light: "#ffffff" } });
    const a = document.createElement("a");
    a.href = data;
    a.download = `${name.replace(/[^\w-]+/g, "-")}-qr.png`;
    a.click();
  }

  function downloadSvg() {
    const href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = `${name.replace(/[^\w-]+/g, "-")}-qr.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="h-40 w-40 shrink-0 rounded-lg border border-gbd-line bg-white p-1" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="min-w-0 space-y-2 text-sm">
        <a href={url} target="_blank" rel="noopener noreferrer" className="block break-all font-semibold text-gbd-blue hover:underline">
          {url}
        </a>
        <div className="flex flex-wrap gap-3 font-semibold">
          <button type="button" onClick={downloadPng} className="text-gbd-navy hover:underline">PNG indir</button>
          <button type="button" onClick={downloadSvg} className="text-gbd-navy hover:underline">SVG indir (baskı için)</button>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}
            className="text-gbd-navy hover:underline"
          >
            {copied ? "Kopyalandı" : "Bağlantıyı kopyala"}
          </button>
        </div>
        <p className="text-xs text-gbd-grey">Kartvizitinize veya e-posta imzanıza ekleyin. Sayfa her zaman güncel bilgilerinizi gösterir.</p>
      </div>
    </div>
  );
}

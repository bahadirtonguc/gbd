/* eslint-disable @next/next/no-img-element -- signed URLs to private storage */
export function Avatar({
  url,
  first,
  last,
  size = 56,
}: {
  url?: string | null;
  first: string;
  last: string;
  size?: number;
}) {
  const style = { width: size, height: size };
  if (url) return <img src={url} alt={`${first} ${last}`} style={style} className="shrink-0 rounded-full object-cover" />;
  return (
    <div
      style={{ ...style, fontSize: size * 0.32 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-gbd-navy font-bold text-white"
    >
      {(first[0] ?? "") + (last[0] ?? "")}
    </div>
  );
}

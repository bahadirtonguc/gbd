// Freight and charter indices shown on the portal. "auto" indices are read
// from public sources by the server; the rest are entered by GBD admins.

export type IndexGroup = "dry" | "tanker" | "container" | "charter" | "mpp";
export type IndexDef = {
  code: string;
  name: string;
  group: IndexGroup;
  unit: string;
  freq: "günlük" | "haftalık" | "aylık";
  source: string;
  auto: boolean;
};

export const INDEX_GROUPS: Record<IndexGroup, string> = {
  dry: "Kuru yük (Baltic)",
  tanker: "Tanker (Baltic)",
  container: "Konteyner navlun",
  charter: "Konteyner gemisi kiralama",
  mpp: "Multipurpose",
};

export const INDICES: IndexDef[] = [
  { code: "BDI", name: "Baltic Dry Index", group: "dry", unit: "puan", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "BCI", name: "Baltic Capesize Index", group: "dry", unit: "puan", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "BPI", name: "Baltic Panamax Index", group: "dry", unit: "puan", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "BSI", name: "Baltic Supramax Index", group: "dry", unit: "puan", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "BHSI", name: "Baltic Handysize Index", group: "dry", unit: "puan", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "C5TC", name: "Capesize ort. TC kazancı", group: "dry", unit: "USD/gün", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "P5TC", name: "Panamax ort. TC kazancı", group: "dry", unit: "USD/gün", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "S10TC", name: "Supramax ort. TC kazancı", group: "dry", unit: "USD/gün", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "HS7TC", name: "Handysize ort. TC kazancı", group: "dry", unit: "USD/gün", freq: "günlük", source: "Baltic Exchange", auto: true },
  { code: "BDTI", name: "Baltic Dirty Tanker Index", group: "tanker", unit: "puan", freq: "günlük", source: "Baltic Exchange", auto: false },
  { code: "BCTI", name: "Baltic Clean Tanker Index", group: "tanker", unit: "puan", freq: "günlük", source: "Baltic Exchange", auto: false },
  { code: "WCI", name: "Drewry World Container Index", group: "container", unit: "USD/FEU", freq: "haftalık", source: "Drewry", auto: true },
  { code: "SCFI", name: "Shanghai Containerized Freight Index", group: "container", unit: "puan", freq: "haftalık", source: "Shanghai Shipping Exchange", auto: true },
  { code: "CCFI", name: "China Containerized Freight Index", group: "container", unit: "puan", freq: "haftalık", source: "Shanghai Shipping Exchange", auto: true },
  { code: "FBX", name: "Freightos Baltic Index (global)", group: "container", unit: "USD/FEU", freq: "haftalık", source: "Freightos", auto: false },
  { code: "CONTEX", name: "New ConTex", group: "charter", unit: "puan", freq: "haftalık", source: "VHBS Hamburg", auto: true },
  { code: "HARPEX", name: "HARPEX", group: "charter", unit: "puan", freq: "haftalık", source: "Harper Petersen", auto: true },
  { code: "TMI", name: "Toepfer Multipurpose Index", group: "mpp", unit: "puan", freq: "aylık", source: "Toepfer Transport", auto: false },
];

export const INDEX_BY_CODE = new Map(INDICES.map((i) => [i.code, i]));
export const MANUAL_INDICES = INDICES.filter((i) => !i.auto);
export const DEFAULT_SELECTION = ["BDI", "BCI", "BPI", "BSI", "BHSI", "BDTI", "BCTI", "WCI", "SCFI", "CONTEX", "HARPEX", "TMI"];

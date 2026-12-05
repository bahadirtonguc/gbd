// Market size classes. Boundaries differ a little between brokers and
// sources; these are the commonly used commercial ranges.

export type SizeClass = {
  name: string;
  min: number; // lower bound of the range, in the segment's unit
  max: number; // upper bound
  typical: string;
  notes: string;
  index?: string; // Baltic index that tracks the class
};

export type Segment = { id: string; title: string; unit: string; classes: SizeClass[]; footnote?: string };

export const SEGMENTS: Segment[] = [
  {
    id: "dry",
    title: "Kuru dökme",
    unit: "dwt",
    classes: [
      { name: "Mini bulker / Coaster", min: 1000, max: 10000, typical: "3,000-8,000 dwt", notes: "Short-sea and river trades; Med and Black Sea coasting." },
      { name: "Handysize", min: 10000, max: 40000, typical: "28,000-38,000 dwt, geared, 5 holds", notes: "Most flexible bulker; minor bulks, steel, grains, small ports.", index: "BHSI (38k)" },
      { name: "Handymax", min: 40000, max: 50000, typical: "45,000 dwt, geared", notes: "Older generation; replaced by Supramax." },
      { name: "Supramax", min: 50000, max: 60000, typical: "56,000-58,000 dwt, 4 x 30-36 t cranes", notes: "Grains, coal, fertiliser, scrap.", index: "BSI (58k)" },
      { name: "Ultramax", min: 60000, max: 66000, typical: "61,000-64,000 dwt, geared", notes: "Larger, more efficient Supramax; Japanese and Chinese designs." },
      { name: "Panamax", min: 66000, max: 80000, typical: "74,000-77,000 dwt, gearless, beam 32.2 m", notes: "Sized for the original Panama Canal locks. Coal, grain, ore.", index: "BPI" },
      { name: "Kamsarmax", min: 80000, max: 85000, typical: "82,000 dwt, LOA 229 m", notes: "Longest ship for Port Kamsar (Guinea, bauxite). Today's standard Panamax.", index: "BPI (82k)" },
      { name: "Post-Panamax", min: 85000, max: 100000, typical: "87,000-98,000 dwt", notes: "Too wide for the old Panama locks." },
      { name: "Baby Cape / Mini Cape", min: 100000, max: 130000, typical: "110,000-120,000 dwt", notes: "Draft-restricted Capesize trades." },
      { name: "Capesize", min: 130000, max: 200000, typical: "176,000-182,000 dwt, LOA ~292 m", notes: "Iron ore and coal. Too big for Suez laden in many cases, so routes via the Capes.", index: "BCI (180k)" },
      { name: "Newcastlemax", min: 200000, max: 210000, typical: "205,000-210,000 dwt, LOA 300 m, beam 50 m", notes: "Largest ship for Newcastle (NSW) coal terminals." },
      { name: "VLOC / Valemax", min: 210000, max: 400000, typical: "250,000-400,000 dwt", notes: "Very Large Ore Carrier. Valemax/Chinamax 400,000 dwt, Brazil and Australia to China." },
    ],
  },
  {
    id: "tanker",
    title: "Tankerler",
    unit: "dwt",
    footnote:
      "Product tankers use the MR / LR names; crude tankers use Panamax, Aframax, Suezmax, VLCC. AFRA (Average Freight Rate Assessment) scale: GP 16.5-25k, MR 25-45k, LR1 45-80k, LR2 80-160k, VLCC 160-320k, ULCC 320-550k.",
    classes: [
      { name: "Small / Coastal", min: 1000, max: 10000, typical: "3,000-8,000 dwt", notes: "Bunkering, chemicals, short-sea products." },
      { name: "Handysize / GP", min: 10000, max: 25000, typical: "15,000-20,000 dwt", notes: "General purpose product and chemical tankers." },
      { name: "MR (Medium Range)", min: 25000, max: 55000, typical: "MR1 35-40k, MR2 47-52k dwt", notes: "Workhorse of clean products: gasoline, diesel, jet. Black Sea and Med trades.", index: "BCTI (TC2, TC14)" },
      { name: "LR1 / Panamax", min: 55000, max: 80000, typical: "70,000-75,000 dwt", notes: "Clean products (LR1) or crude and fuel oil (Panamax)." },
      { name: "Aframax / LR2", min: 80000, max: 120000, typical: "105,000-115,000 dwt, ~750,000 bbl", notes: "Crude in the Med, Black Sea, North Sea, Caribbean. LR2 when coated for products.", index: "BDTI (TD19, TD7)" },
      { name: "Suezmax", min: 120000, max: 200000, typical: "150,000-160,000 dwt, ~1 million bbl", notes: "Largest tanker that can transit Suez laden. CPC Novorossiysk and West Africa crude.", index: "BDTI (TD6, TD20)" },
      { name: "VLCC", min: 200000, max: 320000, typical: "300,000 dwt, ~2 million bbl", notes: "Very Large Crude Carrier. Middle East Gulf to Asia, US Gulf to Asia.", index: "BDTI (TD3C)" },
      { name: "ULCC", min: 320000, max: 550000, typical: "320,000-440,000 dwt", notes: "Ultra Large Crude Carrier. Very few in service." },
    ],
  },
  {
    id: "gas",
    title: "Gaz taşıyıcılar",
    unit: "cbm",
    classes: [
      { name: "SGC (Small Gas Carrier)", min: 1000, max: 15000, typical: "3,500-12,000 cbm", notes: "Pressurised or semi-refrigerated LPG and petrochemical gases." },
      { name: "Handysize LPG", min: 15000, max: 30000, typical: "20,000-22,000 cbm", notes: "Semi-refrigerated; ethylene and ammonia too." },
      { name: "MGC (Medium Gas Carrier)", min: 30000, max: 45000, typical: "35,000-40,000 cbm", notes: "Fully refrigerated LPG and ammonia." },
      { name: "LGC (Large Gas Carrier)", min: 45000, max: 70000, typical: "55,000-60,000 cbm", notes: "LPG." },
      { name: "VLGC", min: 70000, max: 100000, typical: "84,000-91,000 cbm", notes: "Very Large Gas Carrier. US Gulf and Middle East Gulf LPG to Asia." },
      { name: "Small-scale LNG", min: 1000, max: 40000, typical: "7,500-30,000 cbm", notes: "LNG bunkering and regional supply." },
      { name: "Conventional LNG", min: 125000, max: 180000, typical: "170,000-174,000 cbm", notes: "Modern standard LNG carrier, Neopanamax size." },
      { name: "Q-Flex / Q-Max", min: 210000, max: 266000, typical: "216,000 / 266,000 cbm", notes: "Built for Qatar's LNG exports." },
    ],
  },
  {
    id: "container",
    title: "Konteyner gemileri",
    unit: "TEU",
    classes: [
      { name: "Small feeder", min: 100, max: 1000, typical: "500-1,000 TEU", notes: "Regional feeding, Black Sea and Med islands." },
      { name: "Feeder / Feedermax", min: 1000, max: 3000, typical: "1,700-2,800 TEU", notes: "Hub-to-port feeding." },
      { name: "Panamax", min: 3000, max: 5100, typical: "4,250-5,100 TEU, beam 32.2 m", notes: "Old Panama locks." },
      { name: "Post-Panamax", min: 5100, max: 10000, typical: "6,500-9,500 TEU", notes: "Intra-Asia, Med and Middle East services." },
      { name: "Neo-Panamax", min: 10000, max: 15000, typical: "13,000-14,500 TEU, beam 49-51 m", notes: "Largest ships for the new Panama locks (LOA 366 m)." },
      { name: "ULCV", min: 15000, max: 24500, typical: "20,000-24,000 TEU, LOA 400 m", notes: "Ultra Large Container Vessel. Asia-Europe trades." },
    ],
  },
];

export type CanalLimit = { name: string; limits: string };

export const CANAL_LIMITS: CanalLimit[] = [
  { name: "Panama Canal (old locks, Panamax)", limits: "LOA 294.1 m, beam 32.3 m, draft 12.0 m (TFW)" },
  { name: "Panama Canal (new locks, Neopanamax)", limits: "LOA 366 m, beam 51.25 m, draft 15.2 m (TFW)" },
  { name: "Suez Canal (Suezmax)", limits: "Draft up to 20.1 m (66 ft) depending on beam; no length limit; air draft 68 m" },
  { name: "Istanbul Strait (Bosphorus)", limits: "No fixed size limit; large ships and laden tankers follow Turkish Straits VTS rules (daylight and one-way transits, pilotage recommended)" },
  { name: "Canakkale Strait (Dardanelles)", limits: "Same Turkish Straits VTS rules as the Istanbul Strait" },
  { name: "Strait of Malacca (Malaccamax)", limits: "Draft about 20.5 m" },
  { name: "Kiel Canal", limits: "LOA 235 m, beam 32.5 m, draft 7.0 m (lower for larger beams)" },
  { name: "St Lawrence Seaway (Seawaymax)", limits: "LOA 225.6 m, beam 23.8 m, draft 8.1 m" },
];

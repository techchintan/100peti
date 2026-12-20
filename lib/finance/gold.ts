/** Gold maths. Weights are stored in grams; tola is always derived. */

export const GOLD_TYPES = [
  {value: "ornament", label: "Ornament", plural: "Ornaments"},
  {value: "bullion", label: "Bullion", plural: "Bullion"},
] as const;

export type GoldType = (typeof GOLD_TYPES)[number]["value"];

export const GOLD_CATEGORIES: Record<GoldType, {value: string; label: string}[]> = {
  ornament: [
    {value: "necklace", label: "Necklace or set"},
    {value: "mangalsutra", label: "Mangalsutra"},
    {value: "chain", label: "Chain"},
    {value: "bangles", label: "Bangles or patla"},
    {value: "bracelet", label: "Bracelet"},
    {value: "ring", label: "Ring"},
    {value: "earrings", label: "Earrings"},
    {value: "pendant", label: "Pendant"},
    {value: "other-ornament", label: "Other ornament"},
  ],
  bullion: [
    {value: "coin", label: "Coin"},
    {value: "bar", label: "Bar or biscuit"},
    {value: "other-bullion", label: "Other bullion"},
  ],
};

export const GOLD_PURITIES = [
  {value: "24k", label: "24K", hallmark: "999", karat: 24},
  {value: "22k", label: "22K", hallmark: "916", karat: 22},
  {value: "18k", label: "18K", hallmark: "750", karat: 18},
  {value: "14k", label: "14K", hallmark: "585", karat: 14},
] as const;

export type GoldPurity = (typeof GOLD_PURITIES)[number]["value"];

/** Traditional tola is 11.6638 g. Many jewellers in Gujarat round it to 10 g. */
export const TOLA_STANDARDS = [
  {value: "traditional", label: "11.664 g", grams: 11.6638},
  {value: "metric", label: "10 g", grams: 10},
] as const;

export type TolaStandard = (typeof TOLA_STANDARDS)[number]["value"];

export type GoldInvoice = {
  key: string;
  name: string;
  contentType: string;
  size: number;
  uploadedAt?: string;
};

export type GoldItem = {
  _id: string;
  itemName: string;
  goldType: GoldType;
  category?: string | null;
  weightGrams: number;
  purity: GoldPurity;
  purchaseDate?: string | null;
  purchasePrice: number;
  makingCharges?: number | null;
  valueOverride?: number | null;
  seller?: string | null;
  owner?: string | null;
  location?: string | null;
  huid?: string | null;
  notes?: string | null;
  invoices: GoldInvoice[];
};

export type GoldSettings = {
  /** 24K price for 10 grams, in rupees. Null until the first rate is saved. */
  ratePer10g: number | null;
  rateDate: string | null;
  tolaStandard: TolaStandard;
};

export const DEFAULT_GOLD_SETTINGS: GoldSettings = {
  ratePer10g: null,
  rateDate: null,
  tolaStandard: "traditional",
};

export type GoldTotals = {
  count: number;
  weight: number;
  fineWeight: number;
  paid: number;
  /** Today's value, falling back to the price paid for items with no rate. */
  value: number;
  gain: number;
  /** True when at least one item is counted at the price paid. */
  atCost: boolean;
  weightByType: Record<GoldType, number>;
};

export function tolaGrams(standard: TolaStandard) {
  return TOLA_STANDARDS.find((s) => s.value === standard)?.grams ?? TOLA_STANDARDS[0].grams;
}

export function gramsToTola(grams: number, standard: TolaStandard) {
  return grams / tolaGrams(standard);
}

export function purityFraction(purity?: string | null) {
  return (GOLD_PURITIES.find((p) => p.value === purity)?.karat ?? 24) / 24;
}

export function purityLabel(purity?: string | null) {
  const match = GOLD_PURITIES.find((p) => p.value === purity);
  return match ? `${match.label} (${match.hallmark})` : "Purity not set";
}

export function categoryLabel(type: GoldType, category?: string | null) {
  return (
    GOLD_CATEGORIES[type]?.find((c) => c.value === category)?.label ??
    GOLD_TYPES.find((t) => t.value === type)?.label ??
    "Gold"
  );
}

/** Value today, or null when there is neither a manual value nor a saved rate. */
export function goldItemValue(
  item: Pick<GoldItem, "weightGrams" | "purity" | "valueOverride">,
  ratePer10g: number | null,
): number | null {
  if (item.valueOverride != null) return item.valueOverride;
  if (!ratePer10g) return null;
  return Math.round((item.weightGrams / 10) * ratePer10g * purityFraction(item.purity));
}

export function summariseGold(items: GoldItem[], settings: GoldSettings): GoldTotals {
  const totals: GoldTotals = {
    count: items.length,
    weight: 0,
    fineWeight: 0,
    paid: 0,
    value: 0,
    gain: 0,
    atCost: false,
    weightByType: {ornament: 0, bullion: 0},
  };

  for (const item of items) {
    const value = goldItemValue(item, settings.ratePer10g);
    totals.weight += item.weightGrams;
    totals.fineWeight += item.weightGrams * purityFraction(item.purity);
    totals.paid += item.purchasePrice;
    totals.value += value ?? item.purchasePrice;
    totals.atCost ||= value == null;
    totals.weightByType[item.goldType] += item.weightGrams;
  }

  totals.gain = totals.value - totals.paid;
  return totals;
}

export function formatGrams(grams: number) {
  return `${grams.toLocaleString("en-IN", {maximumFractionDigits: 3})} g`;
}

export function formatTola(grams: number, standard: TolaStandard) {
  return `${gramsToTola(grams, standard).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  })} tola`;
}

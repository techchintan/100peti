import {
  GOLD_CATEGORIES,
  GOLD_PURITIES,
  GOLD_TYPES,
  TOLA_STANDARDS,
  type GoldPurity,
  type GoldType,
  type TolaStandard,
} from "./gold";

/** What the form sends. Runs in the browser for field errors and again on the server. */
export type GoldInput = {
  itemName: string;
  goldType: GoldType;
  category: string;
  weightGrams: number;
  purity: GoldPurity;
  purchaseDate: string;
  purchasePrice: number;
  makingCharges: number | null;
  valueOverride: number | null;
  seller: string | null;
  owner: string | null;
  location: string | null;
  huid: string | null;
  notes: string | null;
};

export type GoldInputErrors = Partial<Record<keyof GoldInput, string>>;

type Result<T, E> = {ok: true; data: T} | {ok: false; errors: E};

function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const number = Number(value.replace(/[,₹\s]/g, ""));
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  return value.trim().slice(0, max) || null;
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function parseGoldInput(raw: unknown, today: string): Result<GoldInput, GoldInputErrors> {
  const body = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const errors: GoldInputErrors = {};

  const itemName = toText(body.itemName, 120);
  if (!itemName) errors.itemName = "Give this item a name";

  const goldType = GOLD_TYPES.find((t) => t.value === body.goldType)?.value;
  if (!goldType) errors.goldType = "Choose ornament or bullion";

  const category = goldType && GOLD_CATEGORIES[goldType].find((c) => c.value === body.category);
  if (goldType && !category) errors.category = "Choose what it is";

  const weightGrams = toNumber(body.weightGrams);
  if (weightGrams == null || weightGrams <= 0) errors.weightGrams = "Enter the weight in grams";
  else if (weightGrams > 100_000) errors.weightGrams = "That weight looks too high. Check grams";

  const purity = GOLD_PURITIES.find((p) => p.value === body.purity)?.value;
  if (!purity) errors.purity = "Choose the purity";

  if (!isCalendarDate(body.purchaseDate)) errors.purchaseDate = "Enter the purchase date";
  else if (body.purchaseDate > today) errors.purchaseDate = "This date is in the future";

  const purchasePrice = toNumber(body.purchasePrice);
  if (purchasePrice == null || purchasePrice < 0) {
    errors.purchasePrice = "Enter the price paid. Use 0 for a gift";
  }

  const optionalMoney = (field: "makingCharges" | "valueOverride") => {
    const empty = body[field] == null || body[field] === "";
    const number = toNumber(body[field]);
    if (!empty && (number == null || number < 0)) errors[field] = "Enter an amount in rupees";
    return empty || number == null ? null : Math.round(number);
  };
  const makingCharges = optionalMoney("makingCharges");
  const valueOverride = optionalMoney("valueOverride");
  if (makingCharges != null && purchasePrice != null && makingCharges > purchasePrice) {
    errors.makingCharges = "Making charges are part of the price, so they can't be higher";
  }

  const huid = toText(body.huid, 20)?.toUpperCase() ?? null;
  if (huid && !/^[A-Z0-9]{6}$/.test(huid)) {
    errors.huid = "A HUID has 6 letters and numbers";
  }

  if (Object.keys(errors).length > 0) return {ok: false, errors};

  return {
    ok: true,
    data: {
      itemName: itemName!,
      goldType: goldType!,
      category: category!.value,
      weightGrams: Math.round(weightGrams! * 1000) / 1000,
      purity: purity!,
      purchaseDate: body.purchaseDate as string,
      purchasePrice: Math.round(purchasePrice!),
      makingCharges,
      valueOverride,
      seller: toText(body.seller, 120),
      owner: toText(body.owner, 80),
      location: toText(body.location, 120),
      huid,
      notes: toText(body.notes, 2000),
    },
  };
}

export type GoldRateInput = {ratePer10g: number; tolaStandard: TolaStandard};

export function parseGoldRate(raw: unknown): Result<GoldRateInput, string> {
  const body = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const ratePer10g = toNumber(body.ratePer10g);
  const tolaStandard = TOLA_STANDARDS.find((s) => s.value === body.tolaStandard)?.value;

  if (ratePer10g == null || ratePer10g < 1_000 || ratePer10g > 10_000_000) {
    return {ok: false, errors: "Enter the 24K price for 10 grams, like 1,30,000"};
  }
  if (!tolaStandard) return {ok: false, errors: "Choose how many grams make a tola"};
  return {ok: true, data: {ratePer10g: Math.round(ratePer10g), tolaStandard}};
}

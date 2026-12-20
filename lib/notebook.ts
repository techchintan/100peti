/** A note as Sanity stores it. */
export type StoredNote = {
  _id: string;
  _createdAt: string;
  _updatedAt: string;
  title: string;
  details?: string | null;
  amount?: number | null;
  isDone: boolean;
  doneAt?: string | null;
  statusChangedAt?: string | null;
  contentEditedAt?: string | null;
};

/** A note as the notebook shows it. */
export type Note = {
  id: string;
  title: string;
  details: string | null;
  amount: number | null;
  isDone: boolean;
  writtenAt: string;
  /** Null when the words were never changed after the note was written. */
  editedAt: string | null;
  doneAt: string | null;
};

const SAME_SITTING_MS = 10 * 60 * 1000;
const CLOCK_DRIFT_MS = 10 * 1000;

/**
 * When the words last changed. Sanity moves `_updatedAt` on every change, ticking a note off
 * included, so after a tick the real date is the one the website put aside.
 */
export function getLastContentChange(note: StoredNote): string {
  const lastWasTick =
    note.statusChangedAt != null &&
    Date.parse(note._updatedAt) <= Date.parse(note.statusChangedAt) + CLOCK_DRIFT_MS;
  return lastWasTick ? (note.contentEditedAt ?? note._createdAt) : note._updatedAt;
}

/** Changes made while first writing the note aren't worth calling an edit. */
function getEditedAt(note: StoredNote): string | null {
  const changedAt = getLastContentChange(note);
  const gap = Date.parse(changedAt) - Date.parse(note._createdAt);
  return gap > SAME_SITTING_MS ? changedAt : null;
}

export function toNote(stored: StoredNote): Note {
  return {
    id: stored._id,
    title: stored.title,
    details: stored.details?.trim() || null,
    amount: stored.amount ?? null,
    isDone: stored.isDone,
    writtenAt: stored._createdAt,
    editedAt: getEditedAt(stored),
    // Ticked in Studio: no exact moment was saved, so use the last change.
    doneAt: stored.isDone ? (stored.doneAt ?? stored._updatedAt) : null,
  };
}

const DAY_MS = 86_400_000;

/** Whole calendar days in India between two moments. */
export function daysBetween(from: string, to: string) {
  const day = (value: string) =>
    Date.parse(new Date(value).toLocaleDateString("en-CA", {timeZone: "Asia/Kolkata"}));
  return Math.max(0, Math.round((day(to) - day(from)) / DAY_MS));
}

/** "today", "1 day", "3 weeks", "5 months". */
export function formatSpan(days: number) {
  const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;
  if (days === 0) return "today";
  if (days < 14) return plural(days, "day");
  if (days < 60) return plural(Math.round(days / 7), "week");
  if (days < 730) return plural(Math.round(days / 30.4), "month");
  return plural(Math.round(days / 365.25), "year");
}

export function formatMoment(value: string, withYear: boolean) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(withYear && {year: "numeric"}),
    timeZone: "Asia/Kolkata",
  });
}

export function formatMomentFull(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

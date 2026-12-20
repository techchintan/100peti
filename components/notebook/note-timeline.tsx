import {daysBetween, formatMoment, formatMomentFull, formatSpan, type Note} from "@/lib/notebook";
import {cn} from "@/lib/utils";

/**
 * A note's life as a thread, from the day it was written to the day it was done (or today).
 * The edit sits where it really happened along the way.
 */
export function NoteTimeline({note, now}: {note: Note; now: string}) {
  const end = note.doneAt ?? now;
  const age = daysBetween(note.writtenAt, end);
  const withYear = note.writtenAt.slice(0, 4) !== end.slice(0, 4);

  const start = Date.parse(note.writtenAt);
  const length = Math.max(Date.parse(end) - start, 1);
  // Kept off the ends so the three labels never sit on top of each other.
  const editedAt = note.editedAt
    ? Math.min(62, Math.max(38, ((Date.parse(note.editedAt) - start) / length) * 100))
    : null;

  const waiting =
    age === 0
      ? note.isDone
        ? "Done the same day"
        : "Written today"
      : note.isDone
        ? `Took ${formatSpan(age)}`
        : `Waiting ${formatSpan(age)}`;

  return (
    <div className="mt-4 max-w-lg text-sm">
      <div className="relative h-3" aria-hidden>
        <div
          className={cn(
            "absolute inset-x-1.5 top-1/2 -translate-y-1/2",
            note.isDone
              ? "bg-in h-0.5"
              : "h-0 border-t-2 border-dashed border-[var(--notebook-rule)]",
          )}
        />
        <Dot className="bg-foreground left-0" />
        {editedAt != null ? (
          <Dot className="bg-card border-brass -translate-x-1/2 border-2" at={editedAt} />
        ) : null}
        <Dot className={cn("right-0", note.isDone ? "bg-in" : "bg-card border-input border-2")} />
      </div>

      <dl className="relative mt-1 flex justify-between gap-4">
        <Moment label="Written" at={note.writtenAt} withYear={withYear} />
        {note.editedAt && editedAt != null ? (
          <div className="absolute -translate-x-1/2 text-center" style={{left: `${editedAt}%`}}>
            <Moment label="Edited" at={note.editedAt} withYear={withYear} />
          </div>
        ) : null}
        <div className="text-right">
          {note.doneAt ? (
            <Moment label="Done" at={note.doneAt} withYear={withYear} />
          ) : (
            <>
              <dt className="text-muted-foreground">Today</dt>
              <dd className="font-medium">Still open</dd>
            </>
          )}
        </div>
      </dl>
      <p className={cn("mt-1", note.isDone ? "text-in" : "text-muted-foreground")}>{waiting}</p>
    </div>
  );
}

function Dot({className, at}: {className?: string; at?: number}) {
  return (
    <span
      className={cn("absolute top-1/2 size-3 -translate-y-1/2 rounded-full", className)}
      style={at == null ? undefined : {left: `${at}%`}}
    />
  );
}

function Moment({label, at, withYear}: {label: string; at: string; withYear: boolean}) {
  return (
    <div title={formatMomentFull(at)}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium whitespace-nowrap">
        <time dateTime={at}>{formatMoment(at, withYear)}</time>
      </dd>
    </div>
  );
}

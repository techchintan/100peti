"use client";

import {useOptimistic, useTransition} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Check} from "lucide-react";
import {toast} from "sonner";

import {Amount} from "@/components/finance/page-shell";
import {formatInr} from "@/lib/format";
import type {Note} from "@/lib/notebook";
import {requestJson} from "@/lib/request";
import {cn} from "@/lib/utils";

import {NoteTimeline} from "./note-timeline";

type Change = {id: string; done: boolean; at: string};

export function NotebookPages({notes, now}: {notes: Note[]; now: string}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  // A ticked note keeps its place until the page reloads its data, so it doesn't jump away.
  const [shown, applyChange] = useOptimistic(notes, (current, {id, done, at}: Change) =>
    current.map((note) =>
      note.id === id ? {...note, isDone: done, doneAt: done ? at : null} : note,
    ),
  );

  const groups = [
    {title: "To do", notes: shown.filter((note) => !byId(notes, note.id)?.isDone)},
    {
      title: "Done",
      notes: shown
        .filter((note) => byId(notes, note.id)?.isDone)
        .sort((a, b) => (b.doneAt ?? now).localeCompare(a.doneAt ?? now)),
    },
  ];
  const openCount = shown.filter((note) => !note.isDone).length;

  function toggle(note: Note) {
    const done = !note.isDone;
    startTransition(async () => {
      applyChange({id: note.id, done, at: new Date().toISOString()});
      const result = await requestJson(`/api/notes/${note.id}`, "PUT", {done});
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      startTransition(() => router.refresh());
    });
  }

  return (
    <div className="notebook-page panel overflow-hidden">
      <p className="text-muted-foreground border-b py-3 pr-5 pl-[4.75rem]" aria-live="polite">
        {openCount === 0 ? "All done" : `${openCount} to do`}, {shown.length - openCount} done
      </p>
      {groups.map(({title, notes: group}) =>
        group.length === 0 ? null : (
          <section key={title} className="border-b last:border-b-0">
            <h2 className="pt-5 pr-5 pl-[4.75rem] text-lg font-semibold">{title}</h2>
            <ul className="divide-y">
              {group.map((note) => (
                <NoteRow key={note.id} note={note} now={now} onToggle={() => toggle(note)} />
              ))}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}

function byId(notes: Note[], id: string) {
  return notes.find((note) => note.id === id);
}

function NoteRow({note, now, onToggle}: {note: Note; now: string; onToggle: () => void}) {
  const {isDone} = note;

  return (
    <li className="grid grid-cols-[3.75rem_1fr]">
      <div className="flex justify-center pt-3.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={isDone}
          aria-label={`${note.title}: ${isDone ? "done" : "to do"}`}
          onClick={onToggle}
          className="group grid size-11 cursor-pointer place-items-center rounded-md outline-none"
        >
          <span
            className={cn(
              "group-focus-visible:ring-ring/50 grid size-6 place-items-center rounded-[5px] border-2 transition-colors group-focus-visible:ring-[3px]",
              isDone
                ? "border-in bg-in text-card"
                : "border-input bg-card group-hover:border-foreground",
            )}
          >
            {isDone ? <Check className="size-4" strokeWidth={3} /> : null}
          </span>
        </button>
      </div>

      <div className="min-w-0 py-5 pr-5 pl-4">
        <div className={cn("transition-colors", isDone && "text-muted-foreground")}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <h3 className="text-lg leading-snug font-semibold">
              <span className="strike" data-done={isDone}>
                {note.title}
              </span>
            </h3>
            {note.amount ? (
              <Amount className="text-lg font-semibold">
                <span className="strike" data-done={isDone}>
                  {formatInr(note.amount)}
                </span>
              </Amount>
            ) : null}
          </div>
          {note.details ? (
            <p className="mt-0.5 max-w-[68ch] whitespace-pre-wrap">
              <span className="strike" data-done={isDone}>
                {note.details}
              </span>
            </p>
          ) : null}
        </div>

        <NoteTimeline note={note} now={now} />

        <Link
          href={`/studio/intent/edit/id=${note.id};type=note`}
          prefetch={false}
          className="text-primary mt-3 inline-block text-sm font-medium hover:underline"
        >
          Edit in Studio
        </Link>
      </div>
    </li>
  );
}

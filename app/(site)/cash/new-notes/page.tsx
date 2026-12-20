import {
  Amount,
  EmptyState,
  Figure,
  FigureStrip,
  PageHeader,
  StudioLink,
} from "@/components/finance/page-shell";
import {AddCashNoteButton, CashNoteMenu} from "@/components/records/list-actions";
import {getNotesPageData} from "@/lib/finance/data";
import {formatDate, formatInr, formatNumber, todayInIndia} from "@/lib/format";
import {NOTE_DENOMINATIONS} from "@/lib/records/record-inputs";

export const dynamic = "force-dynamic";
export const metadata = {title: "New notes"};

const STUDIO_HREF = "/studio/structure/cashNotes";

/** The colours of the Mahatma Gandhi (New) Series notes themselves. */
const noteColors: Record<number, {paper: string; ink: string}> = {
  10: {paper: "#c9a78c", ink: "#3d2413"},
  20: {paper: "#d7dc8c", ink: "#3a3d0d"},
  50: {paper: "#8fd0e6", ink: "#0d3846"},
  100: {paper: "#c5b7de", ink: "#2f2150"},
  200: {paper: "#f6cf5b", ink: "#4a3500"},
  500: {paper: "#c3c5bd", ink: "#2b2d27"},
};

export default async function NewNotesPage() {
  const {notes, portfolio} = await getNotesPageData();

  const sum = (pick: (note: (typeof notes)[number]) => number) =>
    notes.reduce((total, note) => total + pick(note), 0);

  const totalNotes = sum((note) => note.quantity);
  const totalValue = portfolio?.notesValue ?? sum((note) => note.totalValue);
  const bundles100 = portfolio?.notesBundles100 ?? sum((note) => note.bundles100Count);
  const bundles50 = portfolio?.notesBundles50 ?? sum((note) => note.bundles50 ?? 0);
  const today = todayInIndia();
  const listed = notes.map((note) => note.denomination);
  const canAdd = NOTE_DENOMINATIONS.some((value) => !listed.includes(value));
  const highest = Math.max(...notes.map((note) => note.totalValue), 1);

  return (
    <>
      <PageHeader title="New notes" description="Fresh notes kept at home, counted in bundles.">
        <StudioLink href={STUDIO_HREF}>Manage in Studio</StudioLink>
        {canAdd ? <AddCashNoteButton listed={listed} today={today} /> : null}
      </PageHeader>

      {notes.length === 0 ? (
        <EmptyState
          title="No notes counted yet"
          description="Add a denomination with its bundles of 100, bundles of 50 and loose notes."
        >
          <AddCashNoteButton listed={listed} today={today} />
        </EmptyState>
      ) : (
        <>
          <FigureStrip>
            <Figure label="Total value">
              <Amount>{formatInr(totalValue)}</Amount>
            </Figure>
            <Figure label="Notes">{formatNumber(totalNotes)}</Figure>
            <Figure label="Bundles of 100">{formatNumber(bundles100)}</Figure>
            <Figure label="Bundles of 50">{formatNumber(bundles50)}</Figure>
          </FigureStrip>

          <ul className="panel divide-y">
            {notes.map((note) => {
              const color = noteColors[note.denomination] ?? noteColors[500];
              const parts = [
                note.bundles100Count ? `${note.bundles100Count} × 100` : null,
                note.bundles50 ? `${note.bundles50} × 50` : null,
                note.looseNotes ? `${note.looseNotes} loose` : null,
              ].filter(Boolean);

              return (
                <li
                  key={note._id}
                  className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-x-3 gap-y-3 px-4 py-4 sm:gap-x-4 sm:px-5 md:grid-cols-[auto_14rem_1fr_auto_auto]"
                >
                  <span
                    className="figure-wide grid h-12 w-16 place-items-center rounded-[4px] text-lg font-semibold sm:w-24"
                    style={{background: color.paper, color: color.ink}}
                  >
                    ₹{note.denomination}
                  </span>
                  <div>
                    <p className="font-medium">{formatNumber(note.quantity)} notes</p>
                    <p className="text-muted-foreground text-sm">
                      {parts.join(" + ") || "None counted"}
                    </p>
                  </div>
                  <div
                    aria-hidden
                    className="bg-secondary order-last col-span-4 h-2 overflow-hidden rounded-full md:order-none md:col-span-1"
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(note.totalValue / highest) * 100}%`,
                        background: "var(--chart-notes)",
                      }}
                    />
                  </div>
                  <div className="text-right md:min-w-32">
                    <Amount className="text-lg font-semibold">{formatInr(note.totalValue)}</Amount>
                    <p className="text-muted-foreground text-sm">
                      {note.lastCounted
                        ? `Counted ${formatDate(note.lastCounted)}`
                        : "No count date"}
                    </p>
                  </div>
                  <CashNoteMenu note={note} listed={listed} today={today} />
                  {note.notes ? (
                    <p className="text-muted-foreground col-span-full text-sm">{note.notes}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

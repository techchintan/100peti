import {EmptyState, PageHeader, StudioLink} from "@/components/finance/page-shell";
import {NotebookPages} from "@/components/notebook/notebook-pages";
import {WriteNoteButton} from "@/components/records/list-actions";
import {getNotebookPageData} from "@/lib/finance/data";

export const dynamic = "force-dynamic";
export const metadata = {title: "Notebook"};

const STUDIO_HREF = "/studio/structure/note";

export default async function NotebookPage() {
  const notes = await getNotebookPageData();

  return (
    <>
      <PageHeader title="Notebook" description="Things to remember until they're done.">
        <StudioLink href={STUDIO_HREF}>Manage in Studio</StudioLink>
        <WriteNoteButton />
      </PageHeader>

      {notes.length === 0 ? (
        <EmptyState
          title="A fresh notebook"
          description="Write down what you need to remember, like money to return to your sister. Tick it off here when it's done."
        >
          <WriteNoteButton label="Write your first note" />
        </EmptyState>
      ) : (
        <NotebookPages notes={notes} now={new Date().toISOString()} />
      )}
    </>
  );
}

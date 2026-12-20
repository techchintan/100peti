import {EmptyState, PageHeader, StudioLink} from "@/components/finance/page-shell";
import {NotebookPages} from "@/components/notebook/notebook-pages";
import {getNotebookPageData} from "@/lib/finance/data";

export const dynamic = "force-dynamic";
export const metadata = {title: "Notebook"};

const NEW_NOTE_HREF = "/studio/intent/create/type=note;template=note";

export default async function NotebookPage() {
  const notes = await getNotebookPageData();

  return (
    <>
      <PageHeader title="Notebook" description="Things to remember until they're done.">
        <StudioLink href={NEW_NOTE_HREF}>Write a note in Studio</StudioLink>
      </PageHeader>

      {notes.length === 0 ? (
        <EmptyState
          title="A fresh notebook"
          description="Write down what you need to remember, like money to return to your sister. Tick it off here when it's done."
        >
          <StudioLink href={NEW_NOTE_HREF}>Write your first note</StudioLink>
        </EmptyState>
      ) : (
        <NotebookPages notes={notes} now={new Date().toISOString()} />
      )}
    </>
  );
}

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/tanstack-react-start";
import LoadError from "@/components/LoadError";
import { NotesQueries } from "./-data";
import NoteCard from "./-NoteCard";

// DEV_NOTE: The four states every list has (docs/ux.md, "States"). The page header stays put through all of them.
export default function NotesList() {
  const { getToken } = useAuth();
  const { data, isPending, isFetching, refetch } = useQuery(NotesQueries.list(getToken));

  if (isPending) {
    return (
      <div role="status" aria-label="Loading notes" className="flex flex-col gap-3">
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  // DEV_NOTE: Not isError: a failed background refetch keeps showing the notes already loaded
  if (!data?.notes) {
    return (
      <LoadError
        message="Your notes couldn't be loaded."
        onRetry={() => void refetch()}
        isRetrying={isFetching}
      />
    );
  }

  if (data.notes.length === 0) {
    return <p className="text-muted-foreground">No notes yet. Write your first one.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {data.notes.map((note) => (
        <NoteCard key={note.publicId} note={note} />
      ))}
    </div>
  );
}

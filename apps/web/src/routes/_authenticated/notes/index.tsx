import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/shadcn/ui/button";
import NotesList from "./-NotesList";

export const Route = createFileRoute("/_authenticated/notes/")({
  component: NotesPage,
});

function NotesPage() {
  return (
    <div className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Notes</h1>
        <Button asChild>
          <Link to="/notes/new">New note</Link>
        </Button>
      </div>
      <NotesList />
    </div>
  );
}

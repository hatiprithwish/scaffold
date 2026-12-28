import { Card, CardContent, CardHeader, CardTitle } from "@/shadcn/ui/card";
import type * as Schemas from "@app/schemas";
import { useDeleteNote } from "./-data";
import { Link } from "@tanstack/react-router";
import { Button } from "@/shadcn/ui/button";

// DEV_NOTE: The title's link covers the whole card (after:inset-0) and Delete sits above it. A button inside the link
// would be invalid HTML and would open the note as well.
const NoteCard = ({ note }: { note: Schemas.NoteWithStatus }) => {
  const deleteMutation = useDeleteNote();

  return (
    <Card className="relative">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="min-w-0 truncate">
          <Link
            to="/notes/$noteId"
            params={{ noteId: note.publicId }}
            className="after:absolute after:inset-0"
          >
            {note.title}
          </Link>
        </CardTitle>
        <Button
          variant="destructive"
          size="sm"
          className="relative"
          aria-label={`Delete ${note.title}`}
          disabled={deleteMutation.isPending}
          onClick={() => deleteMutation.mutate(note.publicId)}
        >
          Delete
        </Button>
      </CardHeader>
      {note.body && (
        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2">{note.body}</p>
        </CardContent>
      )}
    </Card>
  );
};
export default NoteCard;

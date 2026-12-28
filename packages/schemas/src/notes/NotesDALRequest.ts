import type { Note, NoteBase } from "./NotesCommon";

export type CreateNoteDALRequest = NoteBase & Pick<Note, "userId">;

// Params to find a note by its public ID and user ID (for authorization)
export type FindNoteDALRequest = Pick<Note, "publicId" | "userId">;

export type GetNotesDALRequest = Pick<Note, "userId">;

// Only user-editable fields. undefined leaves a field unchanged; null clears a nullable one.
export type UpdateNoteDALRequest = FindNoteDALRequest & Partial<NoteBase>;

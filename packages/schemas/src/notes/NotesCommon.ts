import { z } from "zod";

export enum NoteStatusIntEnum {
  Draft = 1,
  Published = 2,
  Archived = 3,
}

export enum NoteStatusLabelEnum {
  Draft = "Draft",
  Published = "Published",
  Archived = "Archived",
}

export const NOTE_STATUS_LABEL_MAP: Record<NoteStatusIntEnum, NoteStatusLabelEnum> = {
  [NoteStatusIntEnum.Draft]: NoteStatusLabelEnum.Draft,
  [NoteStatusIntEnum.Published]: NoteStatusLabelEnum.Published,
  [NoteStatusIntEnum.Archived]: NoteStatusLabelEnum.Archived,
};

// Create Note Body
export const ZNoteBase = z.object({
  title: z.string().trim().min(1, "Enter a title"),
  body: z.string().nullable().optional(),
});
export type NoteBase = z.infer<typeof ZNoteBase>;

// Whole Note Body — DB shape (status stored as integer)
// DEV_NOTE: id and userId are internal PKs — used by DAL/Repo only, NEVER sent to a client
export const ZNote = ZNoteBase.extend({
  id: z.number(),
  publicId: z.string(),
  userId: z.number(),
  status: z.enum(NoteStatusIntEnum),
  createdAt: z.date(),
  updatedAt: z.date().nullable(),
  deletedAt: z.date().nullable(),
});
export type Note = z.infer<typeof ZNote>;

// API response shape — both int and label, ISO strings for dates; internal fields are structurally omitted
export const ZNoteWithStatus = ZNote.omit({ id: true, userId: true, deletedAt: true })
  .extend({
    noteStatus: z.enum(NoteStatusIntEnum),
    noteStatusLabel: z.enum(NoteStatusLabelEnum),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime().nullable(),
  })
  .meta({ id: "Note" });
export type NoteWithStatus = z.infer<typeof ZNoteWithStatus>;

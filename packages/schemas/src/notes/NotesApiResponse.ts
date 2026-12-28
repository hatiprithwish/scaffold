import { z } from "zod";
import { ZApiResponse } from "../common";
import { ZNoteWithStatus } from "./NotesCommon";

// The payload is optional: a failed call answers with the same shape, without it
export const ZNoteApiResponse = ZApiResponse.extend({
  note: ZNoteWithStatus.optional(),
}).meta({ id: "NoteApiResponse" });
export type NoteApiResponse = z.infer<typeof ZNoteApiResponse>;

export const ZNotesApiResponse = ZApiResponse.extend({
  notes: z.array(ZNoteWithStatus).optional(),
}).meta({ id: "NotesApiResponse" });
export type NotesApiResponse = z.infer<typeof ZNotesApiResponse>;

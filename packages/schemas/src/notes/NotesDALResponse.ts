import type { ApiResponse } from "../common";
import type { Note } from "./NotesCommon";

// DAL responses carry raw DB rows (status as int, includes internal id).
// The Repo maps these to NoteWithStatus before they reach a client.
export interface NoteDALResponse extends ApiResponse {
  note?: Note;
}

export interface NotesDALResponse extends ApiResponse {
  notes?: Note[];
}

import NotesDAL from "@/data-access-layer/NotesDAL";
import type { DbClient } from "@/db/dbClient";
import * as Schemas from "@app/schemas";

// DEV_NOTE: Several DAL calls that must succeed together run in one db.transaction: pass `tx` to each, and throw
// TxRollbackError (db/TxRollbackError.ts) when one answers isSuccess: false. See tests/transactions.test.ts.
export default class NotesRepo {
  private dal: NotesDAL;

  constructor(db: DbClient) {
    this.dal = new NotesDAL(db);
  }

  private withStatusLabel(note: Schemas.Note): Schemas.NoteWithStatus {
    const { id: _id, userId: _userId, deletedAt: _deletedAt, ...rest } = note;
    return {
      ...rest,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt?.toISOString() ?? null,
      noteStatus: note.status,
      noteStatusLabel: Schemas.NOTE_STATUS_LABEL_MAP[note.status],
    };
  }

  private toApiResponse(result: Schemas.NoteDALResponse): Schemas.NoteApiResponse {
    const { note, ...response } = result;
    return note ? { ...response, note: this.withStatusLabel(note) } : response;
  }

  async createNote(
    params: Schemas.CreateNoteApiRequest & { userId: number },
  ): Promise<Schemas.NoteApiResponse> {
    return this.toApiResponse(await this.dal.createNote({ userId: params.userId, ...params.note }));
  }

  async getNoteDetails(params: Schemas.FindNoteDALRequest): Promise<Schemas.NoteApiResponse> {
    return this.toApiResponse(await this.dal.getNoteDetails(params));
  }

  async getNotes(params: { userId: number }): Promise<Schemas.NotesApiResponse> {
    const { notes, ...response } = await this.dal.getNotes(params);
    return notes
      ? { ...response, notes: notes.map((note) => this.withStatusLabel(note)) }
      : response;
  }

  async updateNote(
    params: Schemas.UpdateNoteApiRequest & Schemas.FindNoteDALRequest,
  ): Promise<Schemas.NoteApiResponse> {
    const { note, ...target } = params;
    return this.toApiResponse(await this.dal.updateNote({ ...target, ...note }));
  }

  async deleteNote(params: Schemas.FindNoteDALRequest): Promise<Schemas.ApiResponse> {
    return await this.dal.deleteNote(params);
  }

  async restoreNote(params: Schemas.FindNoteDALRequest): Promise<Schemas.NoteApiResponse> {
    return this.toApiResponse(await this.dal.restoreNote(params));
  }
}

import { and, eq, isNotNull, isNull } from "drizzle-orm";
import type { DbClient, DbExecutor } from "@/db/dbClient";
import { notes } from "@/db/tables";
import * as Schemas from "@app/schemas";
import Utility from "@/utils/Utility";
import { failed, notFound } from "./dalResponses";

// DEV_NOTE: user_id is the only thing keeping one user's rows from another, and deleted_at keeps deleted rows out, so
// every query goes through liveNotes(). The one exception is restoreNote, which looks for the user's deleted row.
const liveNotes = (userId: number) => and(eq(notes.userId, userId), isNull(notes.deletedAt));

export default class NotesDAL {
  private db: DbClient;

  constructor(db: DbClient) {
    this.db = db;
  }

  async createNote(params: Schemas.CreateNoteDALRequest, tx?: DbExecutor) {
    const response: Schemas.NoteDALResponse = { isSuccess: false };

    try {
      const [note] = await (tx ?? this.db)
        .insert(notes)
        .values({
          publicId: Utility.generatePublicId(),
          userId: params.userId,
          title: params.title,
          body: params.body,
          createdAt: new Date(),
        })
        .returning();

      response.isSuccess = true;
      response.message = "Note created successfully";
      response.note = note;
      return response;
    } catch (error) {
      const message = "Unknown error in creating note";
      return failed(response, Schemas.LogAction.CreateNote, message, error, params);
    }
  }

  async getNoteDetails(params: Schemas.FindNoteDALRequest, tx?: DbExecutor) {
    const response: Schemas.NoteDALResponse = { isSuccess: false };

    try {
      const [note] = await (tx ?? this.db)
        .select()
        .from(notes)
        .where(and(eq(notes.publicId, params.publicId), liveNotes(params.userId)))
        .limit(1);
      if (!note) {
        return notFound(response, Schemas.LogAction.GetNoteDetails, "Note not found", params);
      }

      response.isSuccess = true;
      response.message = "Note fetched successfully";
      response.note = note;
      return response;
    } catch (error) {
      const message = "Unknown error in fetching note";
      return failed(response, Schemas.LogAction.GetNoteDetails, message, error, params);
    }
  }

  async getNotes(params: Schemas.GetNotesDALRequest, tx?: DbExecutor) {
    const response: Schemas.NotesDALResponse = { isSuccess: false };

    try {
      response.notes = await (tx ?? this.db).select().from(notes).where(liveNotes(params.userId));
      response.isSuccess = true;
      response.message = "Notes fetched successfully";
      return response;
    } catch (error) {
      const message = "Unknown error in listing notes";
      return failed(response, Schemas.LogAction.ListNotes, message, error, params);
    }
  }

  async updateNote(params: Schemas.UpdateNoteDALRequest, tx?: DbExecutor) {
    const response: Schemas.NoteDALResponse = { isSuccess: false };

    try {
      const [note] = await (tx ?? this.db)
        .update(notes)
        // DEV_NOTE: drizzle skips undefined (unchanged) and writes null (cleared)
        .set({ title: params.title, body: params.body, updatedAt: new Date() })
        .where(and(eq(notes.publicId, params.publicId), liveNotes(params.userId)))
        .returning();
      if (!note) {
        return notFound(response, Schemas.LogAction.UpdateNote, "Note not found", params);
      }

      response.isSuccess = true;
      response.message = "Note updated successfully";
      response.note = note;
      return response;
    } catch (error) {
      const message = "Unknown error in updating note";
      return failed(response, Schemas.LogAction.UpdateNote, message, error, params);
    }
  }

  async deleteNote(params: Schemas.FindNoteDALRequest, tx?: DbExecutor) {
    const response: Schemas.ApiResponse = { isSuccess: false };

    try {
      const [note] = await (tx ?? this.db)
        .update(notes)
        .set({ deletedAt: new Date() })
        .where(and(eq(notes.publicId, params.publicId), liveNotes(params.userId)))
        .returning({ id: notes.id });
      if (!note) {
        return notFound(response, Schemas.LogAction.DeleteNote, "Note not found", params);
      }

      response.isSuccess = true;
      response.message = "Note deleted successfully";
      return response;
    } catch (error) {
      const message = "Unknown error in deleting note";
      return failed(response, Schemas.LogAction.DeleteNote, message, error, params);
    }
  }

  async restoreNote(params: Schemas.FindNoteDALRequest, tx?: DbExecutor) {
    const response: Schemas.NoteDALResponse = { isSuccess: false };

    try {
      const [note] = await (tx ?? this.db)
        .update(notes)
        .set({ deletedAt: null })
        .where(
          and(
            eq(notes.publicId, params.publicId),
            eq(notes.userId, params.userId),
            isNotNull(notes.deletedAt),
          ),
        )
        .returning();
      if (!note) {
        return notFound(response, Schemas.LogAction.RestoreNote, "Note not found", params);
      }

      response.isSuccess = true;
      response.message = "Note restored successfully";
      response.note = note;
      return response;
    } catch (error) {
      const message = "Unknown error in restoring note";
      return failed(response, Schemas.LogAction.RestoreNote, message, error, params);
    }
  }
}

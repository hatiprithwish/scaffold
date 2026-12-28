import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/tanstack-react-start";
import { apiClient } from "@/providers/apiClient";
import type * as Schemas from "@app/schemas";
import { toast } from "sonner";

export class NotesQueries {
  // DEV_NOTE: Keys form a hierarchy — detail extends all. Invalidating all() also invalidates every detail, so one call clears the entire notes cache.
  static readonly keys = {
    all: () => ["notes"] as const,
    detail: (publicId: string) => ["notes", publicId] as const,
  };

  static list(getToken: () => Promise<string | null>) {
    return queryOptions({
      queryKey: NotesQueries.keys.all(),
      queryFn: ({ signal }) =>
        apiClient<Schemas.GetNotesApiResponse>("/notes", getToken, { signal }),
    });
  }

  static detail(publicId: string, getToken: () => Promise<string | null>) {
    return queryOptions({
      queryKey: NotesQueries.keys.detail(publicId),
      queryFn: ({ signal }) =>
        apiClient<Schemas.GetNoteApiResponse>(`/notes/${publicId}`, getToken, {
          signal,
        }),
    });
  }
}

export function useCreateNote() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: Schemas.CreateNoteApiRequest) =>
      apiClient<Schemas.CreateNoteApiResponse>("/notes", getToken, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: NotesQueries.keys.all(),
      });
    },
    onError: () => {
      toast.error("Failed to create note. Please try again.");
    },
  });
}

export function useUpdateNote() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ publicId, body }: { publicId: string; body: Schemas.UpdateNoteApiRequest }) =>
      apiClient<Schemas.UpdateNoteApiResponse>(`/notes/${publicId}`, getToken, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: async (response) => {
      if (response.note) {
        queryClient.setQueryData(NotesQueries.keys.detail(response.note.publicId), response);
      }
      await queryClient.invalidateQueries({
        queryKey: NotesQueries.keys.all(),
      });
    },
    onError: () => {
      toast.error("Failed to update note. Please try again.");
    },
  });
}

// DEV_NOTE: No confirm dialog: a delete is undone from its toast (docs/ux.md, "Destructive actions")
export function useDeleteNote() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const { mutate: restore } = useRestoreNote();

  return useMutation({
    mutationFn: (publicId: string) =>
      apiClient<Schemas.ApiResponse>(`/notes/${publicId}`, getToken, { method: "DELETE" }),
    onSuccess: async (_data, publicId) => {
      toast("Note deleted", { action: { label: "Undo", onClick: () => restore(publicId) } });
      // DEV_NOTE: The detail page may still be open, so its query is only marked stale: refetching it would flash a 404
      await queryClient.invalidateQueries({
        queryKey: NotesQueries.keys.detail(publicId),
        refetchType: "none",
      });
      await queryClient.invalidateQueries({ queryKey: NotesQueries.keys.all(), exact: true });
    },
    onError: () => {
      toast.error("Failed to delete note. Please try again.");
    },
  });
}

export function useRestoreNote() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (publicId: string) =>
      apiClient<Schemas.RestoreNoteApiResponse>(`/notes/${publicId}/restore`, getToken, {
        method: "POST",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: NotesQueries.keys.all() });
    },
    onError: () => {
      toast.error("Failed to restore note. Please try again.");
    },
  });
}

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "sonner";
import NotesList from "@/routes/_authenticated/notes/-NotesList";

const { mockApiClient } = vi.hoisted(() => ({ mockApiClient: vi.fn() }));

vi.mock("@/providers/apiClient", () => ({
  apiClient: (...args: unknown[]) => mockApiClient(...args),
}));

vi.mock("@clerk/tanstack-react-start", () => ({ useAuth: () => ({ getToken: vi.fn() }) }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a href="/">{children}</a>,
}));

const note = { publicId: "n_1", title: "Groceries", body: null };

function renderList() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <NotesList />
      <Toaster />
    </QueryClientProvider>,
  );
}

beforeEach(() => mockApiClient.mockReset());

describe("NotesList", () => {
  it("shows the loading, then the empty state", async () => {
    mockApiClient.mockResolvedValue({ isSuccess: true, notes: [] });
    renderList();

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByText(/no notes yet/i)).toBeInTheDocument();
  });

  it("loads again from the error state", async () => {
    mockApiClient.mockRejectedValueOnce(new Error("down"));
    renderList();

    const retry = await screen.findByRole("button", { name: "Try again" });
    mockApiClient.mockResolvedValue({ isSuccess: true, notes: [note] });
    await userEvent.click(retry);

    expect(await screen.findByText("Groceries")).toBeInTheDocument();
  });

  it("deletes without asking and restores from the toast", async () => {
    mockApiClient.mockResolvedValue({ isSuccess: true, notes: [note] });
    renderList();

    await userEvent.click(await screen.findByRole("button", { name: "Delete Groceries" }));
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    const calls = mockApiClient.mock.calls.map(([path, , options]) => [path, options.method]);
    expect(calls).toContainEqual(["/notes/n_1", "DELETE"]);
    expect(calls).toContainEqual(["/notes/n_1/restore", "POST"]);
  });
});

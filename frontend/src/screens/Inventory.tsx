import * as React from "react";
import { useNavigate as useRouterNavigate } from "react-router-dom";

import { Button, Input, Label } from "@/lib/ui";
import { useNavigate } from "@/lib/navigate";
import { clearSessionToken } from "@/lib/api";
import { api } from "@/api/client";
import type { components } from "@/api/schema";

type Item = components["schemas"]["ItemRead"];

const EMPTY_TITLE = "No items yet. Add your first item.";
const GENERIC_ERROR_MESSAGE = "Something went wrong on our end. Try again in a moment.";
const NAME_REQUIRED_MESSAGE = "A name is required";

type Status = "loading" | "error" | "ready";
type ModalKind = "none" | "add" | "edit" | "remove";

// My kitchen (US-006.2, US-007, US-008, US-009): the signed-in account's inventory
// list, read through GET /items via the generated client. Each item shows its name
// and its note/category when one was entered (AC-016). With no items yet, an
// empty-state message invites the user to add their first item (AC-017). From here
// the user can add a new item (AC-018, AC-019, AC-020), edit an existing one
// (AC-021, AC-022, AC-023), and remove one with a confirmation step (AC-024, AC-025).
export default function Screen() {
  const navigate = useNavigate();
  const routerNavigate = useRouterNavigate();
  const [items, setItems] = React.useState<Item[]>([]);
  const [status, setStatus] = React.useState<Status>("loading");

  const [modal, setModal] = React.useState<ModalKind>("none");
  const [activeItem, setActiveItem] = React.useState<Item | null>(null);

  const [addName, setAddName] = React.useState("");
  const [addNote, setAddNote] = React.useState("");
  const [addError, setAddError] = React.useState("");
  const [addSaving, setAddSaving] = React.useState(false);

  const [editName, setEditName] = React.useState("");
  const [editNote, setEditNote] = React.useState("");
  const [editError, setEditError] = React.useState("");
  const [editSaving, setEditSaving] = React.useState(false);

  const [removeError, setRemoveError] = React.useState("");
  const [removeSaving, setRemoveSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setStatus("loading");
    const { data, error, response } = await api.GET("/items");
    if (error || !data) {
      // AC-012, AC-013: a revoked or expired session is treated as signed out and
      // the user is sent to Sign in with the session-ended message, never shown
      // whatever inventory data might otherwise have come back.
      if (response.status === 401) {
        clearSessionToken();
        routerNavigate("/sign-in?reason=session-ended", { replace: true });
        return;
      }
      setStatus("error");
      return;
    }
    setItems(data.items);
    setStatus("ready");
  }, [routerNavigate]);

  React.useEffect(() => {
    void load();
  }, [load]);

  function closeModal() {
    setModal("none");
    setActiveItem(null);
  }

  function openAdd() {
    setAddName("");
    setAddNote("");
    setAddError("");
    setModal("add");
  }

  function openEdit(item: Item) {
    setActiveItem(item);
    setEditName(item.name);
    setEditNote(item.note ?? "");
    setEditError("");
    setModal("edit");
  }

  async function saveAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = addName.trim();
    if (!name) {
      setAddError(NAME_REQUIRED_MESSAGE);
      return;
    }
    const note = addNote.trim();
    setAddError("");
    setAddSaving(true);
    const { data, error, response } = await api.POST("/items", {
      body: { name, note: note ? note : null },
    });
    setAddSaving(false);
    if (error || !data) {
      if (response.status === 401) {
        clearSessionToken();
        routerNavigate("/sign-in?reason=session-ended", { replace: true });
        return;
      }
      setAddError(GENERIC_ERROR_MESSAGE);
      return;
    }
    setItems((previous) => [...previous, data]);
    closeModal();
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeItem) return;
    const name = editName.trim();
    if (!name) {
      // AC-022: clearing the name and saving does not save the change; the user
      // sees the name-required message and the modal stays open.
      setEditError(NAME_REQUIRED_MESSAGE);
      return;
    }
    const note = editNote.trim();
    const id = activeItem.id;
    setEditError("");
    setEditSaving(true);
    // AC-021, AC-023: update the name and/or note/category, where an empty note is
    // saved as no note/category.
    const { data, error, response } = await api.PUT("/items/{item_id}", {
      params: { path: { item_id: id } },
      body: { name, note: note ? note : null },
    });
    setEditSaving(false);
    if (error || !data) {
      if (response.status === 401) {
        clearSessionToken();
        routerNavigate("/sign-in?reason=session-ended", { replace: true });
        return;
      }
      setEditError(GENERIC_ERROR_MESSAGE);
      return;
    }
    setItems((previous) => previous.map((item) => (item.id === id ? data : item)));
    closeModal();
  }

  function openRemoveConfirm() {
    setRemoveError("");
    setModal("remove");
  }

  function cancelRemove() {
    // AC-025: cancelling instead of confirming leaves the item unchanged; go back
    // to the edit modal without calling the API.
    setRemoveError("");
    setModal("edit");
  }

  async function confirmRemove() {
    if (!activeItem) return;
    const id = activeItem.id;
    setRemoveError("");
    setRemoveSaving(true);
    // AC-024: confirming deletes the item from the account's inventory through
    // DELETE /items/{id}; it is then removed from the list and no longer appears.
    const { error, response } = await api.DELETE("/items/{item_id}", {
      params: { path: { item_id: id } },
    });
    setRemoveSaving(false);
    if (error) {
      if (response.status === 401) {
        clearSessionToken();
        routerNavigate("/sign-in?reason=session-ended", { replace: true });
        return;
      }
      setRemoveError(GENERIC_ERROR_MESSAGE);
      return;
    }
    setItems((previous) => previous.filter((item) => item.id !== id));
    closeModal();
  }

  return (
    <div className="min-h-screen w-full bg-white px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1
            data-testid="my-kitchen-title"
            className="text-[28px] font-bold tracking-tight sm:text-[32px]"
          >
            My kitchen
          </h1>
          <Button data-testid="add-item-btn" type="button" onClick={openAdd}>
            Add item
          </Button>
        </div>

        <div className="mt-8">
          {status === "loading" ? (
            <p role="status" className="text-sm text-slate-500">
              Loading your items…
            </p>
          ) : status === "error" ? (
            <div role="alert" className="text-sm text-red-700">
              <p>{GENERIC_ERROR_MESSAGE}</p>
              <Button type="button" className="mt-3" onClick={() => void load()}>
                Try again
              </Button>
            </div>
          ) : items.length > 0 ? (
            <ul data-testid="12-items-list" className="divide-y divide-slate-200">
              {items.map((item) => (
                <li key={item.id} className="py-3">
                  <button type="button" onClick={() => openEdit(item)} className="w-full text-left">
                    <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                    {item.note ? (
                      <p className="mt-0.5 text-sm text-slate-500">{item.note}</p>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div
              data-testid="no-items-yet-add-your-first-item-empty"
              className="flex flex-col items-center justify-center gap-2 rounded-[var(--brand-radius)] border border-dashed border-slate-300 px-6 py-12 text-center"
            >
              <p className="text-sm font-medium text-slate-900">{EMPTY_TITLE}</p>
            </div>
          )}
        </div>

        <p className="mt-8 text-center">
          <button
            type="button"
            data-testid="new-here-read-the-getting-started-n-link"
            onClick={() => navigate("getting-started")}
            className="text-sm font-semibold underline underline-offset-4"
          >
            New here? Read the getting-started notes
          </button>
        </p>
      </div>

      {modal === "add" ? (
        <div
          data-testid="add-item-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 px-4"
        >
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-[var(--brand-radius)] bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-900">Add item</h2>
            <form
              data-testid="form-1"
              className="mt-4 flex flex-col gap-4"
              onSubmit={(event) => void saveAdd(event)}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="add-item-name">Name</Label>
                <Input
                  id="add-item-name"
                  data-testid="name-input"
                  value={addName}
                  onChange={(event) => setAddName(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="add-item-note">Note/category (optional)</Label>
                <Input
                  id="add-item-note"
                  data-testid="note-category-optional-input"
                  value={addNote}
                  onChange={(event) => setAddNote(event.target.value)}
                />
              </div>
              {addError ? (
                <p role="alert" className="text-sm text-red-700">
                  {addError}
                </p>
              ) : null}
              <div className="mt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  data-testid="cancel-btn"
                  className="w-full sm:w-auto"
                  onClick={closeModal}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  data-testid="save-item-btn"
                  className="w-full sm:w-auto"
                  disabled={addSaving}
                >
                  Save item
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {modal === "edit" && activeItem ? (
        <div
          data-testid="edit-item-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 px-4"
        >
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-[var(--brand-radius)] bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-900">Edit item</h2>
            <form
              data-testid="form-2"
              className="mt-4 flex flex-col gap-4"
              onSubmit={(event) => void saveEdit(event)}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-item-name">Name</Label>
                <Input
                  id="edit-item-name"
                  data-testid="name-input-2"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-item-note">Note/category (optional)</Label>
                <Input
                  id="edit-item-note"
                  data-testid="note-category-optional-input-2"
                  value={editNote}
                  onChange={(event) => setEditNote(event.target.value)}
                />
              </div>
              {editError ? (
                <p role="alert" className="text-sm text-red-700">
                  {editError}
                </p>
              ) : null}
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="danger"
                  data-testid="remove-item-btn"
                  className="w-full sm:w-auto"
                  onClick={openRemoveConfirm}
                >
                  Remove item
                </Button>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="cancel-btn-2"
                    className="w-full sm:w-auto"
                    onClick={closeModal}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    data-testid="save-changes-btn"
                    className="w-full sm:w-auto"
                    disabled={editSaving}
                  >
                    Save changes
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {modal === "remove" && activeItem ? (
        <div
          data-testid="remove-olive-oil-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 px-4"
        >
          <div className="w-full max-w-sm rounded-[var(--brand-radius)] bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-900">Remove item</h2>
            <p className="mt-2 text-sm text-slate-600">
              Remove “{activeItem.name}” from your inventory? This cannot be undone.
            </p>
            {removeError ? (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {removeError}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                data-testid="cancel-btn-3"
                onClick={cancelRemove}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                data-testid="remove-btn"
                disabled={removeSaving}
                onClick={() => void confirmRemove()}
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

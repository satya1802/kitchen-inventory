import * as React from "react";

import { Button } from "@/lib/ui";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import type { components } from "@/api/schema";

type Item = components["schemas"]["ItemRead"];

const EMPTY_TITLE = "No items yet. Add your first item.";
const GENERIC_ERROR_MESSAGE = "Something went wrong on our end. Try again in a moment.";

type Status = "loading" | "error" | "ready";

// My kitchen (US-006.2): the signed-in account's inventory list, read through
// GET /items via the generated client. Each item shows its name and its note/category
// when one was entered (AC-016). With no items yet, an empty-state message invites the
// user to add their first item (AC-017).
export default function Screen() {
  const navigate = useNavigate();
  const [items, setItems] = React.useState<Item[]>([]);
  const [status, setStatus] = React.useState<Status>("loading");

  const load = React.useCallback(async () => {
    setStatus("loading");
    const { data, error } = await api.GET("/items");
    if (error || !data) {
      setStatus("error");
      return;
    }
    setItems(data.items);
    setStatus("ready");
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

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
          <Button data-testid="add-item-btn" type="button">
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
                  <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                  {item.note ? <p className="mt-0.5 text-sm text-slate-500">{item.note}</p> : null}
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
    </div>
  );
}

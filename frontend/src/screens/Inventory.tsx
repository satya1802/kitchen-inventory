// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const { Button, Input, Textarea, Label, Table, THead, TBody, TR, TH, TD, Empty } = UI;

const { Plus, X, Trash, Edit, AlertCircle } = Icons;

const TODAY = "08 Dec";

const SEED_ITEMS = [
  {
    id: "it-01",
    wf: "i-1-0-0",
    name: "Olive oil",
    note: "Pantry, 500ml bottle",
    updated: "02 Dec",
  },
  { id: "it-02", wf: "i-1-0-1", name: "Basmati rice", note: "Pantry", updated: "27 Nov" },
  {
    id: "it-03",
    wf: "i-1-0-2",
    name: "Greek yoghurt",
    note: "Fridge, opened 6 Dec",
    updated: "06 Dec",
  },
  { id: "it-04", wf: "i-1-0-3", name: "Paprika", note: "Spice rack", updated: "19 Nov" },
  { id: "it-05", wf: "i-1-0-4", name: "Tinned tomatoes", note: "", updated: "01 Dec" },
  { id: "it-06", name: "Sourdough starter", note: "Fridge, fed Sunday", updated: TODAY },
  { id: "it-07", name: "Frozen peas", note: "Freezer, top drawer", updated: "24 Nov" },
  { id: "it-08", name: "Ground coffee", note: "Pantry, decaf for evenings", updated: TODAY },
];

const CSS = `
.kx :focus-visible { outline: 3px solid var(--kx-accent); outline-offset: 1px; }
.kx-row:hover { background: color-mix(in srgb, var(--kx-ink) 4%, transparent); }
.kx-ghost:hover { background: color-mix(in srgb, var(--kx-ink) 7%, transparent); }
.kx-solid:hover { background: color-mix(in srgb, var(--kx-ink) 86%, var(--kx-bg)); }
.kx-solid:active { background: color-mix(in srgb, var(--kx-ink) 76%, var(--kx-bg)); }
.kx-link:hover { color: var(--kx-ink); text-decoration-thickness: 2px; }
@keyframes kx-in { from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: none; } }
@keyframes kx-sheet { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes kx-pulse { 0%,100% { opacity: .30 } 50% { opacity: .12 } }
.kx-new { animation: kx-in 240ms ease-out; }
.kx-dialog { animation: kx-sheet 170ms ease-out; }
.kx-skel { background: var(--kx-ink); animation: kx-pulse 1.2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .kx-new, .kx-dialog, .kx-skel { animation: none; } }
`;

export default function Screen() {
  const navigate = useNavigate();
  const [items, setItems] = React.useState(SEED_ITEMS);
  const [status, setStatus] = React.useState("loading");
  const [modal, setModal] = React.useState(null);
  const [form, setForm] = React.useState({ name: "", note: "" });
  const [fieldError, setFieldError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [flash, setFlash] = React.useState("");
  const [touchedId, setTouchedId] = React.useState(null);

  const dialogRef = React.useRef(null);
  const firstFieldRef = React.useRef(null);
  const openerRef = React.useRef(null);
  const timers = React.useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  React.useEffect(() => {
    later(() => setStatus("ready"), 700);
    return () => timers.current.forEach(clearTimeout);
  }, []);

  React.useEffect(() => {
    if (!modal) return;
    const t = setTimeout(() => {
      const node = firstFieldRef.current || dialogRef.current;
      if (node) node.focus();
    }, 20);
    return () => clearTimeout(t);
  }, [modal]);

  const ink = brand.primaryColor;
  const muted = brand.neutralColor;
  const accent = brand.accentColor;
  const hairline = "1px solid color-mix(in srgb, var(--kx-ink) 16%, transparent)";
  const radius = brand.radius;

  const btn =
    "inline-flex items-center justify-center gap-2 border-2 px-4 text-sm font-semibold transition-colors min-h-[44px]";
  const solid = {
    backgroundColor: ink,
    color: brand.backgroundColor,
    borderColor: ink,
    borderRadius: radius,
  };
  const ghost = {
    backgroundColor: "transparent",
    color: ink,
    borderColor: ink,
    borderRadius: radius,
  };
  const quiet = {
    backgroundColor: "transparent",
    color: ink,
    borderColor: "transparent",
    borderRadius: radius,
  };
  const fieldStyle = {
    borderColor: ink,
    borderRadius: radius,
    borderWidth: 2,
    borderStyle: "solid",
    color: ink,
    backgroundColor: brand.backgroundColor,
  };
  const label = "block text-xs font-semibold uppercase tracking-[0.16em]";

  function openModal(next) {
    openerRef.current = typeof document !== "undefined" ? document.activeElement : null;
    setFieldError("");
    setBusy(false);
    if (next.mode === "add") setForm({ name: "", note: "" });
    if (next.mode === "edit") setForm({ name: next.item.name, note: next.item.note || "" });
    setModal(next);
  }

  function closeModal() {
    const el = openerRef.current;
    setModal(null);
    setBusy(false);
    setFieldError("");
    if (el && el.focus) later(() => el.focus(), 0);
  }

  function onDialogKey(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeModal();
      return;
    }
    if (e.key !== "Tab" || !dialogRef.current) return;
    const nodes = Array.from(
      dialogRef.current.querySelectorAll(
        'button, input, textarea, select, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((n) => !n.disabled);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function submitItem(e) {
    e.preventDefault();
    const name = form.name.trim();
    const note = form.note.trim();
    if (!name) {
      setFieldError("Enter a name for this item. The note is the only optional part.");
      if (firstFieldRef.current) firstFieldRef.current.focus();
      return;
    }
    setBusy(true);
    const isAdd = modal.mode === "add";
    const target = isAdd ? null : modal.item;
    later(() => {
      if (isAdd) {
        const id = "it-" + Math.random().toString(36).slice(2, 8);
        setItems((prev) => [{ id, name, note, updated: TODAY }, ...prev]);
        setTouchedId(id);
        setFlash("Added " + name + ". It is at the top of your list.");
      } else {
        setItems((prev) =>
          prev.map((it) => (it.id === target.id ? { ...it, name, note, updated: TODAY } : it)),
        );
        setTouchedId(target.id);
        setFlash("Saved changes to " + name + (note ? "." : ". The note is now empty."));
      }
      setBusy(false);
      closeModal();
    }, 420);
  }

  function confirmRemove() {
    const target = modal.item;
    setBusy(true);
    later(() => {
      setItems((prev) => prev.filter((it) => it.id !== target.id));
      setFlash("Removed " + target.name + " from your kitchen. You can add it again any time.");
      setBusy(false);
      closeModal();
    }, 380);
  }

  function retry() {
    setStatus("loading");
    later(() => setStatus("ready"), 800);
  }

  const count = items.length;
  const dialogShell = "relative w-full border-2 kx-dialog sm:max-w-lg";

  return (
    <div
      className="kx min-h-full px-4 py-6 sm:px-8 sm:py-10"
      style={{
        "--kx-ink": ink,
        "--kx-accent": accent,
        "--kx-bg": brand.backgroundColor,
        backgroundColor: brand.backgroundColor,
        color: ink,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{CSS}</style>

      <div className="mx-auto w-full max-w-5xl">
        {/* Row 1 */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div data-wf="b-0-0" className="sm:w-2/3">
            <h1
              className="text-[32px] font-bold leading-none tracking-tight sm:text-[40px]"
              style={{ fontFamily: brand.fontHeading }}
            >
              My kitchen
            </h1>
            <p className="mt-3 text-sm" style={{ color: muted }}>
              Your private list. Only this account can see it. Last saved 08 Dec, 07:58.
            </p>
          </div>
          <div className="sm:w-1/3 sm:text-right">
            <Button
              data-wf="b-0-1"
              type="button"
              className={btn + " kx-solid w-full sm:w-auto"}
              style={solid}
              onClick={() => openModal({ mode: "add" })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add item
            </Button>
          </div>
        </div>

        <div className="mt-5 h-[2px] w-full" style={{ backgroundColor: ink }} />

        <div role="status" aria-live="polite">
          {flash ? (
            <p
              className="kx-new mt-4 border-l-2 py-1 pl-3 text-sm font-medium"
              style={{ borderColor: accent }}
            >
              {flash}
            </p>
          ) : null}
        </div>

        {/* Row 2 */}
        <section data-wf="b-1-0" className="mt-6" aria-labelledby="kx-count">
          <div className="flex items-baseline justify-between">
            <h2 id="kx-count" className="text-xs font-semibold uppercase tracking-[0.18em]">
              {status === "ready" ? count + (count === 1 ? " item" : " items") : "Items"}
            </h2>
            <p className="text-xs" style={{ color: muted }}>
              Name, note, last change
            </p>
          </div>

          {status === "loading" ? (
            <div className="mt-3" aria-busy="true">
              <p className="sr-only">Loading your kitchen items.</p>
              <div className="h-[2px] w-full" style={{ backgroundColor: ink }} />
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="flex items-center gap-4 py-4"
                  style={{ borderBottom: hairline }}
                >
                  <span className="kx-skel h-3 w-40" />
                  <span className="kx-skel hidden h-3 w-56 sm:block" />
                  <span className="kx-skel ml-auto h-3 w-16" />
                </div>
              ))}
            </div>
          ) : status === "error" ? (
            <div className="mt-3 border-2 p-6" style={{ borderColor: ink, borderRadius: radius }}>
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-semibold">Your list did not come back</h3>
                  <p className="mt-2 max-w-prose text-sm" style={{ color: muted }}>
                    The connection dropped while loading your items. Nothing was lost, your kitchen
                    is still stored on your account. Try loading it again.
                  </p>
                  <Button
                    type="button"
                    className={btn + " kx-ghost mt-4"}
                    style={ghost}
                    onClick={retry}
                  >
                    Load my items again
                  </Button>
                </div>
              </div>
            </div>
          ) : count > 0 ? (
            <div className="mt-3 overflow-hidden">
              <Table className="w-full text-left" style={{ fontVariantNumeric: "tabular-nums" }}>
                <THead>
                  <TR style={{ borderBottom: "2px solid " + ink }}>
                    <TH className="py-2 text-xs font-semibold uppercase tracking-[0.16em]">Item</TH>
                    <TH className="hidden py-2 text-xs font-semibold uppercase tracking-[0.16em] sm:table-cell">
                      Note / category
                    </TH>
                    <TH className="hidden py-2 text-xs font-semibold uppercase tracking-[0.16em] md:table-cell">
                      Updated
                    </TH>
                    <TH className="py-2 text-right">
                      <span className="sr-only">Actions for each item</span>
                    </TH>
                  </TR>
                </THead>
                <TBody>
                  {items.map((item) => (
                    <TR
                      key={item.id}
                      className={
                        "kx-row transition-colors " + (item.id === touchedId ? "kx-new" : "")
                      }
                      style={{ borderBottom: hairline }}
                    >
                      <TD className="py-2 align-middle">
                        <span className="block text-[15px] font-semibold leading-snug">
                          {item.name}
                        </span>
                        <span className="mt-0.5 block text-sm sm:hidden" style={{ color: muted }}>
                          {item.note ? item.note : "No note"}
                          {item.updated === TODAY ? " · updated today" : ""}
                        </span>
                      </TD>
                      <TD
                        className="hidden py-2 align-middle text-sm sm:table-cell"
                        style={{ color: muted }}
                      >
                        {item.note ? item.note : "No note"}
                      </TD>
                      <TD className="hidden py-2 align-middle text-sm md:table-cell">
                        {item.updated === TODAY ? (
                          <span className="inline-flex items-center gap-2 font-semibold">
                            <span
                              aria-hidden="true"
                              className="inline-block h-2 w-2"
                              style={{ backgroundColor: accent }}
                            />
                            Today
                          </span>
                        ) : (
                          <span style={{ color: muted }}>{item.updated}</span>
                        )}
                      </TD>
                      <TD className="py-1 text-right align-middle">
                        <div className="flex justify-end gap-1">
                          <Button
                            data-wf={item.wf}
                            type="button"
                            className={btn + " kx-ghost px-3 text-xs uppercase tracking-[0.12em]"}
                            style={quiet}
                            onClick={() => openModal({ mode: "edit", item })}
                          >
                            <Edit className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">Edit</span>
                            <span className="sr-only">Edit {item.name}</span>
                          </Button>
                          <Button
                            type="button"
                            className={btn + " kx-ghost px-3 text-xs uppercase tracking-[0.12em]"}
                            style={quiet}
                            onClick={() => openModal({ mode: "remove", item })}
                          >
                            <Trash className="h-4 w-4" aria-hidden="true" />
                            <span className="hidden sm:inline">Remove</span>
                            <span className="sr-only">Remove {item.name}</span>
                          </Button>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          ) : null}
        </section>

        {/* Row 3 */}
        {status === "ready" && count === 0 ? (
          <div
            data-wf="b-2-0"
            className="mt-3 border-2 p-2"
            style={{ borderColor: ink, borderRadius: radius }}
          >
            <Empty
              title="No items yet. Add your first item."
              description="A name is all you need, like Olive oil or Tinned tomatoes. Add a note such as Fridge, opened 6 Dec when it helps you remember."
              action={
                <Button
                  type="button"
                  className={btn + " kx-solid"}
                  style={solid}
                  onClick={() => openModal({ mode: "add" })}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add item
                </Button>
              }
            />
          </div>
        ) : null}

        {/* Row 4 */}
        <p className="mt-8">
          <button
            data-wf="b-3-0"
            type="button"
            className="kx-link inline-flex min-h-[44px] items-center text-sm font-medium underline underline-offset-4"
            style={{ color: muted }}
            onClick={() => navigate("getting-started")}
          >
            New here? Read the getting-started notes
          </button>
        </p>
      </div>

      {/* Rows 5 to 7: Add item */}
      {modal && modal.mode === "add" ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
          <div
            className="absolute inset-0"
            aria-hidden="true"
            style={{ backgroundColor: "color-mix(in srgb, var(--kx-ink) 45%, transparent)" }}
            onClick={closeModal}
          />
          <div
            data-wf="b-4-0"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="kx-add-title"
            tabIndex={-1}
            onKeyDown={onDialogKey}
            className={dialogShell}
            style={{
              backgroundColor: brand.backgroundColor,
              borderColor: ink,
              borderRadius: radius,
            }}
          >
            <div
              className="flex items-center justify-between border-b-2 px-5 py-4"
              style={{ borderColor: ink }}
            >
              <h2
                id="kx-add-title"
                className="text-xl font-bold tracking-tight"
                style={{ fontFamily: brand.fontHeading }}
              >
                Add item
              </h2>
              <Button
                type="button"
                aria-label="Close add item"
                className={btn + " kx-ghost px-3"}
                style={quiet}
                onClick={closeModal}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <form data-wf="b-5-0" onSubmit={submitItem} className="px-5 py-5" noValidate>
              <div>
                <Label htmlFor="kx-add-name" className={label}>
                  Name
                </Label>
                <p className="mt-1 text-xs" style={{ color: muted }}>
                  What you call it in the kitchen.
                </p>
                <Input
                  data-wf="i-5-0-0"
                  id="kx-add-name"
                  ref={firstFieldRef}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  aria-invalid={fieldError ? "true" : undefined}
                  aria-describedby={fieldError ? "kx-add-error" : undefined}
                  className="mt-2 h-11 w-full px-3 text-base"
                  style={fieldStyle}
                />
                {fieldError ? (
                  <p
                    id="kx-add-error"
                    className="mt-2 border-l-2 pl-2 text-sm font-medium"
                    style={{ borderColor: accent }}
                  >
                    {fieldError}
                  </p>
                ) : null}
              </div>
              <div className="mt-5">
                <Label htmlFor="kx-add-note" className={label}>
                  Note / category (optional)
                </Label>
                <p className="mt-1 text-xs" style={{ color: muted }}>
                  Where it lives, when you opened it, anything else.
                </p>
                <Textarea
                  data-wf="i-5-0-1"
                  id="kx-add-note"
                  rows={3}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="mt-2 w-full px-3 py-2 text-base"
                  style={fieldStyle}
                />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button
                  data-wf="b-6-0"
                  type="submit"
                  disabled={busy}
                  className={btn + " kx-solid"}
                  style={{ ...solid, opacity: busy ? 0.65 : 1 }}
                >
                  {busy ? "Saving" : "Save item"}
                </Button>
                <Button
                  data-wf="b-6-1"
                  type="button"
                  className={btn + " kx-ghost"}
                  style={ghost}
                  onClick={closeModal}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Rows 8 to 10: Edit item */}
      {modal && modal.mode === "edit" ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
          <div
            className="absolute inset-0"
            aria-hidden="true"
            style={{ backgroundColor: "color-mix(in srgb, var(--kx-ink) 45%, transparent)" }}
            onClick={closeModal}
          />
          <div
            data-wf="b-7-0"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="kx-edit-title"
            tabIndex={-1}
            onKeyDown={onDialogKey}
            className={dialogShell}
            style={{
              backgroundColor: brand.backgroundColor,
              borderColor: ink,
              borderRadius: radius,
            }}
          >
            <div
              className="flex items-center justify-between border-b-2 px-5 py-4"
              style={{ borderColor: ink }}
            >
              <div>
                <h2
                  id="kx-edit-title"
                  className="text-xl font-bold tracking-tight"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  Edit item
                </h2>
                <p
                  className="mt-1 text-xs"
                  style={{ color: muted, fontVariantNumeric: "tabular-nums" }}
                >
                  Added to your kitchen on {modal.item.updated}
                </p>
              </div>
              <Button
                type="button"
                aria-label="Close edit item"
                className={btn + " kx-ghost px-3"}
                style={quiet}
                onClick={closeModal}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <form data-wf="b-8-0" onSubmit={submitItem} className="px-5 py-5" noValidate>
              <div>
                <Label htmlFor="kx-edit-name" className={label}>
                  Name
                </Label>
                <Input
                  data-wf="i-8-0-0"
                  id="kx-edit-name"
                  ref={firstFieldRef}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  aria-invalid={fieldError ? "true" : undefined}
                  aria-describedby={fieldError ? "kx-edit-error" : undefined}
                  className="mt-2 h-11 w-full px-3 text-base"
                  style={fieldStyle}
                />
                {fieldError ? (
                  <p
                    id="kx-edit-error"
                    className="mt-2 border-l-2 pl-2 text-sm font-medium"
                    style={{ borderColor: accent }}
                  >
                    {fieldError}
                  </p>
                ) : null}
              </div>
              <div className="mt-5">
                <Label htmlFor="kx-edit-note" className={label}>
                  Note / category (optional)
                </Label>
                <p className="mt-1 text-xs" style={{ color: muted }}>
                  Clear this field to save the item with no note.
                </p>
                <Textarea
                  data-wf="i-8-0-1"
                  id="kx-edit-note"
                  rows={3}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="mt-2 w-full px-3 py-2 text-base"
                  style={fieldStyle}
                />
              </div>
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Button
                  data-wf="b-9-0"
                  type="submit"
                  disabled={busy}
                  className={btn + " kx-solid"}
                  style={{ ...solid, opacity: busy ? 0.65 : 1 }}
                >
                  {busy ? "Saving" : "Save changes"}
                </Button>
                <Button
                  data-wf="b-9-1"
                  type="button"
                  className={btn + " kx-ghost"}
                  style={{ ...ghost, borderColor: accent }}
                  onClick={() => openModal({ mode: "remove", item: modal.item })}
                >
                  <Trash className="h-4 w-4" aria-hidden="true" />
                  Remove item
                </Button>
                <Button
                  data-wf="b-9-2"
                  type="button"
                  className={btn + " kx-ghost"}
                  style={ghost}
                  onClick={closeModal}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Rows 11 to 13: Remove confirmation */}
      {modal && modal.mode === "remove" ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
          <div
            className="absolute inset-0"
            aria-hidden="true"
            style={{ backgroundColor: "color-mix(in srgb, var(--kx-ink) 45%, transparent)" }}
            onClick={closeModal}
          />
          <div
            data-wf="b-10-0"
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="kx-remove-title"
            aria-describedby="kx-remove-text"
            tabIndex={-1}
            onKeyDown={onDialogKey}
            className="relative w-full border-2 kx-dialog sm:max-w-md"
            style={{
              backgroundColor: brand.backgroundColor,
              borderColor: ink,
              borderRadius: radius,
            }}
          >
            <div className="border-b-2 px-5 py-4" style={{ borderColor: ink }}>
              <h2
                id="kx-remove-title"
                className="flex items-center gap-2 text-xl font-bold tracking-tight"
                style={{ fontFamily: brand.fontHeading }}
              >
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
                Remove {modal.item.name}?
              </h2>
            </div>
            <div className="px-5 py-5">
              <p
                data-wf="b-11-0"
                id="kx-remove-text"
                className="text-sm leading-relaxed"
                style={{ color: muted }}
              >
                This item will be deleted from your inventory. You can add it again later.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button
                  data-wf="b-12-0"
                  type="button"
                  disabled={busy}
                  className={btn + " kx-solid"}
                  style={{ ...solid, opacity: busy ? 0.65 : 1 }}
                  onClick={confirmRemove}
                >
                  {busy ? "Removing" : "Remove"}
                </Button>
                <Button
                  data-wf="b-12-1"
                  type="button"
                  className={btn + " kx-ghost"}
                  style={ghost}
                  onClick={closeModal}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

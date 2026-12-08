// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Button } = UI;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Plus, Check, Package, Trash, Edit, ArrowRight } = Icons;

const NOTES = [
  {
    key: "add",
    cardId: "b-2-0",
    textId: "b-3-0",
    Icon: Plus,
    title: "Add an item",
    body: "Tap Add item on My kitchen, type a name such as Olive oil, add an optional note or category, then save.",
    hint: "The note is free text: use it for a shelf, a brand or a category such as Baking.",
  },
  {
    key: "view",
    cardId: "b-2-1",
    textId: "b-3-1",
    Icon: Package,
    title: "View your list",
    body: "My kitchen shows every item you have saved, with its note or category underneath the name.",
    hint: "On a phone the list runs in one column, so nothing slides off the side of the screen.",
  },
  {
    key: "edit",
    cardId: "b-4-0",
    textId: "b-5-0",
    Icon: Edit,
    title: "Edit an item",
    body: "Tap any item to change its name or note. A name is always required; the note can be left empty.",
    hint: "Saving with an empty name is refused and the list keeps the name it had.",
  },
  {
    key: "remove",
    cardId: "b-4-1",
    textId: "b-5-1",
    Icon: Trash,
    title: "Remove an item",
    body: "Open an item and choose Remove item, then confirm. Cancel instead and the item stays unchanged.",
    hint: "Removing takes the item off your list for good, so it is worth a second look.",
  },
];

export default function Screen() {
  const navigate = useNavigate();
  const [read, setRead] = React.useState({ add: true, view: false, edit: false, remove: false });

  const count = NOTES.filter((n) => read[n.key]).length;
  const allRead = count === NOTES.length;

  const toggle = (key) => setRead((prev) => ({ ...prev, [key]: !prev[key] }));

  const css = `
    .ki-mark:focus-visible, .ki-cta:focus-visible { outline: 2px solid ${brand.primaryColor}; outline-offset: 3px; }
    .ki-mark { transition: background-color 150ms ease, color 150ms ease; }
    .ki-cta { transition: opacity 150ms ease; }
    .ki-cta:hover { opacity: .88; }
    .ki-bar { transform-origin: top; animation: ki-grow 200ms ease-out; }
    .ki-done { animation: ki-fade 200ms ease-out; }
    @keyframes ki-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
    @keyframes ki-fade { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) {
      .ki-bar, .ki-done { animation: none; }
      .ki-mark, .ki-cta { transition: none; }
    }
  `;

  return (
    <div
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 sm:py-12"
      style={{
        fontFamily: brand.fontBody,
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
      }}
    >
      <style>{css}</style>

      <header
        data-wf="b-0-0"
        className="flex flex-wrap items-end justify-between gap-4 border-b-2 pb-4"
        style={{ borderColor: brand.primaryColor }}
      >
        <h1
          className="text-3xl font-bold leading-none tracking-tight sm:text-4xl"
          style={{ fontFamily: brand.fontHeading }}
        >
          Getting started
        </h1>
        <p
          className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em]"
          style={{ color: brand.neutralColor, fontVariantNumeric: "tabular-nums" }}
          aria-live="polite"
        >
          <span>{count} of {NOTES.length} notes read</span>
          <span className="flex gap-[3px]" aria-hidden="true">
            {NOTES.map((n) => (
              <span
                key={n.key}
                className="block h-3 w-5 border-2"
                style={{
                  borderColor: brand.primaryColor,
                  backgroundColor: read[n.key] ? brand.accentColor : "transparent",
                }}
              />
            ))}
          </span>
        </p>
      </header>

      <p data-wf="b-1-0" className="mt-6 max-w-[62ch] text-base leading-relaxed sm:text-lg">
        Kitchen Inventory keeps one private list of what you have in your kitchen. Everything works in your phone browser at the counter.
      </p>

      <ol
        className="mt-8 grid gap-[2px] border-2 sm:grid-cols-2"
        style={{ borderColor: brand.primaryColor, backgroundColor: brand.primaryColor }}
      >
        {NOTES.map((note) => {
          const isRead = read[note.key];
          const NoteIcon = note.Icon;
          return (
            <li
              key={note.key}
              className="relative p-5 sm:p-6"
              style={{ backgroundColor: brand.backgroundColor }}
            >
              {isRead ? (
                <span
                  aria-hidden="true"
                  className="ki-bar absolute inset-y-0 left-0 w-[6px]"
                  style={{ backgroundColor: brand.accentColor }}
                />
              ) : null}

              <div data-wf={note.cardId} className="flex items-start justify-between gap-4">
                <h2
                  className="flex items-center gap-2 text-lg font-bold tracking-tight"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  <NoteIcon size={18} aria-hidden="true" />
                  {note.title}
                </h2>
                <button
                  type="button"
                  className="ki-mark inline-flex min-h-[44px] shrink-0 items-center gap-2 border-2 px-3 text-[11px] font-bold uppercase tracking-[0.14em]"
                  style={{
                    borderColor: brand.primaryColor,
                    backgroundColor: isRead ? brand.accentColor : brand.backgroundColor,
                    color: brand.primaryColor,
                    borderRadius: brand.radius,
                  }}
                  aria-pressed={isRead}
                  onClick={() => toggle(note.key)}
                >
                  {isRead ? <Check size={14} aria-hidden="true" /> : null}
                  {isRead ? "Read" : "Mark as read"}
                </button>
              </div>

              <p data-wf={note.textId} className="mt-3 max-w-[46ch] text-[15px] leading-relaxed">
                {note.body}
              </p>
              <p className="mt-2 max-w-[46ch] text-[13px] leading-relaxed" style={{ color: brand.neutralColor }}>
                {note.hint}
              </p>
            </li>
          );
        })}
      </ol>

      <p
        data-wf="b-6-0"
        className="mt-8 max-w-[70ch] border-t-2 pt-6 text-[15px] leading-relaxed"
        style={{ borderColor: brand.primaryColor, color: brand.neutralColor }}
      >
        Your list is private to your account and the app is free to use, so you are never asked for payment details.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button
          data-wf="b-7-0"
          className="ki-cta h-14 w-full px-8 text-base font-bold tracking-tight sm:w-auto"
          style={{
            backgroundColor: brand.primaryColor,
            color: brand.backgroundColor,
            borderRadius: brand.radius,
            border: `2px solid ${brand.primaryColor}`,
          }}
          onClick={() => navigate("inventory")}
        >
          Go to my kitchen
          <ArrowRight size={16} aria-hidden="true" className="ml-2" />
        </Button>

        {allRead ? (
          <p className="ki-done flex items-center gap-2 text-sm font-medium">
            <Check size={16} aria-hidden="true" style={{ color: brand.accentColor }} />
            All four notes read. Add Olive oil and you have a list.
          </p>
        ) : (
          <p className="text-sm" style={{ color: brand.neutralColor }}>
            Keep these notes open while you add your first few items.
          </p>
        )}
      </div>
    </div>
  );
}

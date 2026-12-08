import type { SlotTheme } from "./types";

export const slotTheme: SlotTheme = {
  AuthForm: {
    error: "text-xs text-red-600",
    field: "flex flex-col gap-1",
    form: "flex flex-col gap-3",
    input:
      "h-9 w-full rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    label: "text-[11px] font-semibold uppercase tracking-widest text-[var(--brand-fg-muted)]",
    link: "text-xs uppercase tracking-widest text-[var(--brand-fg)] underline underline-offset-4 hover:text-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    notice:
      "mt-3 border-2 border-[var(--brand-border)] px-2 py-1.5 text-xs text-[var(--brand-fg-muted)]",
    root: "mx-auto w-full max-w-sm border-2 border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    sso: "mt-4 flex flex-col gap-2 border-t-2 border-[var(--brand-border)] pt-4",
    ssoButton:
      "h-9 w-full rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] text-sm font-medium text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    submit:
      "h-9 w-full rounded-[var(--brand-radius)] border-2 border-[var(--brand-primary)] bg-[var(--brand-primary)] text-sm font-semibold uppercase tracking-widest text-[var(--brand-bg)] hover:bg-[var(--brand-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    title:
      "mb-5 text-xl font-semibold tracking-tight text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)]",
  },
  DataForm: {
    actions:
      "mt-5 flex items-center justify-end gap-2 border-t-2 border-[var(--brand-border)] pt-3",
    checkbox:
      "h-4 w-4 rounded-none border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] accent-[var(--brand-primary)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    error: "text-xs text-red-600",
    field: "mb-3 flex flex-col gap-1",
    input:
      "h-9 w-full rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    label: "text-[11px] font-semibold uppercase tracking-widest text-[var(--brand-fg-muted)]",
    notice:
      "mb-3 border-2 border-[var(--brand-border)] px-2 py-1.5 text-xs text-[var(--brand-fg-muted)]",
    root: "w-full border-2 border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    select:
      "h-9 w-full rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    submit:
      "h-9 rounded-[var(--brand-radius)] border-2 border-[var(--brand-primary)] bg-[var(--brand-primary)] px-4 text-sm font-semibold uppercase tracking-widest text-[var(--brand-bg)] hover:bg-[var(--brand-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2",
    textarea:
      "min-h-24 w-full rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 py-1.5 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
  },
  DataList: {
    action:
      "h-7 rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 text-xs uppercase tracking-widest text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    badge:
      "rounded-[var(--brand-radius)] border-2 border-[var(--brand-accent)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--brand-accent)]",
    empty: "px-3 py-10 text-center text-sm uppercase tracking-widest text-[var(--brand-fg-muted)]",
    error: "px-3 py-4 text-sm text-red-600",
    image:
      "h-9 w-9 shrink-0 rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] object-cover",
    item: "flex items-center gap-3 px-3 py-2 hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-primary)]",
    itemMeta: "ml-auto text-xs tabular-nums text-[var(--brand-fg-muted)]",
    itemSubtitle: "text-xs text-[var(--brand-fg-muted)]",
    itemTitle:
      "text-sm font-semibold tracking-tight text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)]",
    list: "divide-y divide-[var(--brand-border)]",
    root: "w-full border-2 border-[var(--brand-border)] bg-[var(--brand-surface)] font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    search:
      "h-8 w-full rounded-[var(--brand-radius)] border-b-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-primary)]",
    skeleton: "h-9 w-full animate-pulse rounded-[var(--brand-radius)] bg-[var(--brand-hover)]",
  },
  DataTable: {
    cell: "px-3 py-1.5 align-middle text-[var(--brand-fg)] tabular-nums",
    empty: "px-3 py-10 text-center text-sm uppercase tracking-widest text-[var(--brand-fg-muted)]",
    error: "px-3 py-4 text-sm text-red-600",
    filter:
      "h-8 rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 text-xs uppercase tracking-wider text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    head: "border-b-2 border-[var(--brand-border)] bg-[var(--brand-surface)]",
    headCell:
      "px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-widest text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)]",
    pageButton:
      "h-7 min-w-7 rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 text-xs text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] disabled:opacity-40",
    pagination:
      "flex items-center justify-end gap-2 border-t-2 border-[var(--brand-border)] px-3 py-2 text-xs tabular-nums text-[var(--brand-fg)]",
    root: "w-full border-2 border-[var(--brand-border)] bg-[var(--brand-surface)] font-[family-name:var(--brand-font-body)] text-[var(--brand-fg)]",
    row: "border-b border-[var(--brand-border)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-primary)]",
    search:
      "h-8 w-56 rounded-[var(--brand-radius)] border-2 border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]",
    skeleton: "h-4 w-full animate-pulse rounded-[var(--brand-radius)] bg-[var(--brand-hover)]",
    table: "w-full border-collapse text-sm tabular-nums",
    toolbar: "flex flex-wrap items-center gap-2 border-b-2 border-[var(--brand-border)] px-3 py-2",
  },
};

import { createContext, useContext, useState, type ReactNode } from "react";
import { ArrowRight, Bookmark, CheckCircle2, Circle, Cpu, GitBranch, Lock, StickyNote } from "lucide-react";
import { FOUNDATION_TOPIC_COUNT, LAB_DIRECTORY, topicByNumber } from "@/manual/syllabus";

type CompletionContextValue = {
  completedSet: Set<number>;
  toggleTopic: (n: number) => void;
  completeAndNext: (n: number) => void;
  advancedUnlocked: boolean;
  bookmarkSet: Set<number>;
  toggleBookmark: (n: number) => void;
  notes: Record<number, string>;
  saveNote: (n: number, text: string) => void;
  jumpToId: (id: string) => void;
};

const CompletionContext = createContext<CompletionContextValue | null>(null);

export function CompletionProvider({
  value,
  children,
}: {
  value: CompletionContextValue;
  children: ReactNode;
}) {
  return <CompletionContext.Provider value={value}>{children}</CompletionContext.Provider>;
}

export function Chapter({
  id,
  n,
  title,
  kicker,
  children,
}: {
  id: string;
  n: number;
  title: string;
  kicker: string;
  children: ReactNode;
}) {
  const ctx = useContext(CompletionContext);
  const done = ctx?.completedSet.has(n) ?? false;
  const bookmarked = ctx?.bookmarkSet.has(n) ?? false;
  const noteText = ctx?.notes[n] ?? "";
  const [noteOpen, setNoteOpen] = useState(false);

  const topicMeta = topicByNumber(n);
  const prereqs = topicMeta?.prereqs ?? [];
  const leadsTo = topicMeta?.leadsTo ?? [];
  const labInfo = topicMeta?.labId ? LAB_DIRECTORY[topicMeta.labId] : undefined;
  const canAdvance = n < 62 || (n === 62 && (ctx?.advancedUnlocked || !done)) || (n >= 63 && n < 73);

  return (
    <article id={id} className="scroll-mt-24 border-b border-border pb-14">
      <header className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">
            Topic {String(n).padStart(2, "0")}
          </p>
          {ctx ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => ctx.toggleBookmark(n)}
                aria-pressed={bookmarked}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[0.7rem] transition-colors ${
                  bookmarked
                    ? "border-accent/60 bg-accent/15 text-accent"
                    : "border-border bg-surface text-muted hover:border-accent hover:text-fg"
                }`}
              >
                <Bookmark className="size-3.5" />
                <span>{bookmarked ? "Bookmarked" : "Bookmark"}</span>
              </button>
              <button
                type="button"
                onClick={() => setNoteOpen((v) => !v)}
                aria-expanded={noteOpen}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[0.7rem] transition-colors ${
                  noteText.trim().length > 0
                    ? "border-trace-bl/60 bg-trace-bl/15 text-trace-bl"
                    : "border-border bg-surface text-muted hover:border-accent hover:text-fg"
                }`}
              >
                <StickyNote className="size-3.5" />
                <span>{noteText.trim().length > 0 ? "Margin Note (Saved)" : "Margin Note"}</span>
              </button>
              <button
                type="button"
                onClick={() => ctx.toggleTopic(n)}
                aria-pressed={done}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[0.7rem] transition-colors ${
                  done
                    ? "border-good/50 bg-good/15 text-good"
                    : "border-border bg-surface text-muted hover:border-accent hover:text-fg"
                }`}
              >
                {done ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3.5" />}
                <span>{done ? "Completed" : "Mark Complete"}</span>
              </button>
            </div>
          ) : null}
        </div>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-fg md:text-3xl">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted">{kicker}</p>

        {/* Inline Margin Note Drawer */}
        {ctx && noteOpen ? (
          <div className="mt-3 max-w-3xl rounded-lg border border-trace-bl/40 bg-surface-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[0.68rem] tracking-wider text-trace-bl uppercase">
                Architect’s Margin Note · Topic {String(n).padStart(2, "0")} (Auto-saved locally)
              </p>
              <button
                type="button"
                onClick={() => setNoteOpen(false)}
                className="font-mono text-[0.68rem] text-muted hover:text-fg"
              >
                Close
              </button>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => ctx.saveNote(n, e.target.value)}
              rows={3}
              placeholder="Write equations to memorize, RTL assertions, or PMU observations for this topic..."
              className="mt-2 w-full rounded border border-border bg-bg p-2 text-xs text-fg outline-none placeholder:text-muted focus:border-accent"
            />
          </div>
        ) : null}

        {/* Relationship Sequence Bar: Prerequisites -> Downstream -> Interactive Lab */}
        {ctx && (prereqs.length > 0 || leadsTo.length > 0 || labInfo) ? (
          <div className="mt-3 flex max-w-3xl flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2/60 px-3 py-2 text-[0.72rem]">
            <span className="inline-flex items-center gap-1 font-mono text-[0.66rem] font-semibold tracking-wider text-muted uppercase">
              <GitBranch className="size-3 text-accent" />
              Sequence:
            </span>
            {prereqs.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-mono text-[0.66rem] text-muted">From</span>
                {prereqs.map((pNum) => {
                  const pTopic = topicByNumber(pNum);
                  if (!pTopic) return null;
                  return (
                    <button
                      key={`pre-${pNum}`}
                      type="button"
                      title={`Prerequisite: ${pTopic.title}`}
                      onClick={() => ctx.jumpToId(pTopic.anchor)}
                      className="rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[0.68rem] text-muted hover:border-accent hover:text-fg"
                    >
                      T{String(pNum).padStart(2, "0")}
                    </button>
                  );
                })}
              </div>
            ) : null}
            {leadsTo.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-mono text-[0.66rem] text-muted">→ Leads to</span>
                {leadsTo.map((dNum) => {
                  const dTopic = topicByNumber(dNum);
                  if (!dTopic) return null;
                  const locked = !ctx.advancedUnlocked && dNum > FOUNDATION_TOPIC_COUNT;
                  return (
                    <button
                      key={`next-${dNum}`}
                      type="button"
                      title={locked ? "Unlock Modules 7–9 to open" : `Downstream: ${dTopic.title}`}
                      onClick={() => ctx.jumpToId(locked ? "unlock-gate" : dTopic.anchor)}
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[0.68rem] ${
                        locked
                          ? "border-border/60 bg-bg text-muted/60 hover:border-accent"
                          : "border-border bg-bg text-accent hover:border-accent"
                      }`}
                    >
                      {locked ? <Lock className="size-2.5" /> : null}
                      <span>T{String(dNum).padStart(2, "0")}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {labInfo && topicMeta?.labId ? (
              <button
                type="button"
                onClick={() =>
                  ctx.jumpToId(labInfo.gated && !ctx.advancedUnlocked ? "unlock-gate" : topicMeta.labId!)
                }
                className="ml-auto inline-flex items-center gap-1 rounded border border-accent/50 bg-accent/10 px-2 py-0.5 font-mono text-[0.68rem] font-medium text-fg hover:bg-accent/20"
              >
                <Cpu className="size-3 text-accent" />
                <span>{labInfo.title}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </header>
      <div className="prose-manual max-w-3xl text-[0.97rem] text-fg/95">{children}</div>
      {ctx ? (
        <div className="mt-8 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
          <div className="text-xs text-muted">
            {done ? (
              <span className="font-medium text-good">
                Topic {String(n).padStart(2, "0")} marked complete.
              </span>
            ) : (
              <span>
                Finished reviewing Topic {String(n).padStart(2, "0")}? Mark it complete toward unlocking Modules 7–9.
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => ctx.toggleTopic(n)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
                done
                  ? "border-good/50 bg-good/15 text-good hover:bg-good/20"
                  : "border-border bg-surface-2 text-fg hover:border-accent"
              }`}
            >
              {done ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3.5" />}
              <span>{done ? "Completed" : "Mark Complete"}</span>
            </button>
            {canAdvance ? (
              <button
                type="button"
                onClick={() => ctx.completeAndNext(n)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-fg transition-opacity hover:opacity-90"
              >
                <span>{done ? `Next: Topic ${String(n + 1).padStart(2, "0")}` : "Complete & Next"}</span>
                <ArrowRight className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function Layer({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mt-8" aria-label={`Layer ${n}: ${title}`}>
      <h3 className="flex items-baseline gap-3 border-t border-border pt-4 text-lg font-semibold text-fg">
        <span className="font-mono text-xs font-medium text-accent">L{n}</span>
        <span>{title}</span>
      </h3>
      {children}
    </section>
  );
}

export function Callout({
  kind,
  title,
  children,
}: {
  kind: "insight" | "warning" | "timing";
  title: string;
  children: ReactNode;
}) {
  const label =
    kind === "insight" ? "Architect’s insight" : kind === "warning" ? "Silicon warning" : "Cycle timing";
  const tone =
    kind === "warning"
      ? "border-bad/50 bg-bad/10"
      : kind === "timing"
        ? "border-trace-bl/40 bg-surface-2"
        : "border-accent/50 bg-accent/10";
  return (
    <aside className={`my-4 rounded-lg border px-4 py-3 ${tone}`}>
      <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted uppercase">
        {label}
        <span className="text-fg"> — {title}</span>
      </p>
      <div className="mt-1 text-sm leading-relaxed text-fg">{children}</div>
    </aside>
  );
}

export function Equation({
  label,
  expr,
  note,
}: {
  label: string;
  expr: string;
  note?: string;
}) {
  return (
    <figure className="my-4 overflow-x-auto rounded-lg border border-border bg-surface-2 px-4 py-3">
      <figcaption className="font-mono text-[0.7rem] tracking-[0.14em] text-accent uppercase">
        {label}
      </figcaption>
      <p className="mt-1 font-mono text-sm text-fg md:text-base">{expr}</p>
      {note ? <p className="mt-2 text-xs leading-relaxed text-muted">{note}</p> : null}
    </figure>
  );
}

export function Matrix({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: string[];
  rows: string[][];
}) {
  return (
    <div className="my-4 overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
        <caption className="border-b border-border bg-surface-2 px-3 py-2 text-left font-mono text-[0.7rem] tracking-[0.12em] text-muted uppercase">
          {caption}
        </caption>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 font-medium text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-t border-border">
              {row.map((cell, i) => (
                <td key={`${row[0]}-${i}`} className="px-3 py-2 align-top text-fg">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Checklist({ items }: { items: string[] }) {
  return (
    <ul className="my-3 list-none space-y-2 pl-0">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-sm">
          <span className="mt-1 font-mono text-xs text-accent" aria-hidden>
            CHK
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function DiagramFrame({
  title,
  children,
  wide,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <figure
      className={`my-4 rounded-lg border border-border bg-surface p-3 ${wide ? "max-w-none" : ""}`}
    >
      <figcaption className="mb-2 font-mono text-[0.7rem] tracking-[0.14em] text-muted uppercase">
        {title}
      </figcaption>
      {children}
    </figure>
  );
}

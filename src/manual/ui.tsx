import {
  cloneElement,
  createContext,
  Fragment,
  isValidElement,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Cpu,
  GitBranch,
  Lightbulb,
  StickyNote,
} from "lucide-react";
import { LAB_DIRECTORY, topicByNumber } from "@/manual/syllabus";
import { STUDENT_GUIDES } from "@/manual/studentGuides";
import { GLOSSARY_MATCH_REGEX, resolveGlossaryMatch } from "@/manual/glossaryData";

export type ReadingMode = "full" | "essentials";

type CompletionContextValue = {
  completedSet?: Set<number>;
  toggleTopic?: (n: number) => void;
  completeAndNext?: (n: number) => void;
  advancedUnlocked: boolean;
  readingMode?: ReadingMode;
  bookmarkSet?: Set<number>;
  toggleBookmark?: (n: number) => void;
  notes?: Record<number, string>;
  saveNote?: (n: number, text: string) => void;
  jumpToId?: (id: string) => void;
  jumpToGlossary?: (glossaryId: string, returnAnchor: string, returnLabel: string) => void;
};

const CompletionContext = createContext<CompletionContextValue | null>(null);
const ChapterOriginContext = createContext<{ anchor: string; label: string }>({
  anchor: "t01",
  label: "Topic 01",
});

export function CompletionProvider({
  value,
  children,
}: {
  value: CompletionContextValue;
  children: ReactNode;
}) {
  return <CompletionContext.Provider value={value}>{children}</CompletionContext.Provider>;
}

const SKIP_HTML_TAGS = new Set([
  "svg",
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "option",
  "pre",
  "kbd",
]);

function linkTextWithGlossary(
  text: string,
  onWordClick: (glossaryId: string) => void,
  keyPrefix: string,
): ReactNode {
  if (!text) return text;
  const regex = new RegExp(GLOSSARY_MATCH_REGEX.source, "gi");
  const out: ReactNode[] = [];
  let cursor = 0;
  let linkCount = 0;

  for (const match of text.matchAll(regex)) {
    const matched = match[0];
    const entry = resolveGlossaryMatch(matched);
    if (!entry) continue;

    const start = match.index ?? 0;
    if (start > cursor) {
      out.push(text.slice(cursor, start));
    }
    const currentIdx = linkCount++;
    out.push(
      <a
        key={`${keyPrefix}-g-${currentIdx}`}
        href={`#glossary-${entry.id}`}
        title={`${entry.term} — ${entry.plain} (Click to jump to glossary)`}
        onClick={(e) => {
          e.preventDefault();
          onWordClick(entry.id);
        }}
        className="cursor-pointer underline decoration-accent/55 decoration-dotted underline-offset-[3px] transition-colors hover:text-accent hover:decoration-accent hover:decoration-solid"
      >
        {matched}
      </a>,
    );
    cursor = start + matched.length;
  }

  if (linkCount === 0) return text;
  if (cursor < text.length) {
    out.push(text.slice(cursor));
  }
  return <Fragment key={keyPrefix}>{out}</Fragment>;
}

function linkGlossaryNodes(
  node: ReactNode,
  onWordClick: ((glossaryId: string) => void) | undefined,
  keyPrefix = "gl",
): ReactNode {
  if (!onWordClick || node == null || typeof node === "boolean" || typeof node === "number") {
    return node;
  }
  if (typeof node === "string") {
    return linkTextWithGlossary(node, onWordClick, keyPrefix);
  }
  if (Array.isArray(node)) {
    return node.map((child, idx) => linkGlossaryNodes(child, onWordClick, `${keyPrefix}-${idx}`));
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    if (typeof node.type === "string" && SKIP_HTML_TAGS.has(node.type)) {
      return node;
    }
    if (
      node.type === DiagramFrame ||
      node.type === Callout ||
      node.type === Equation ||
      node.type === Matrix ||
      node.type === Checklist
    ) {
      return node;
    }
    if (node.props && node.props.children !== undefined) {
      const nextChildren = linkGlossaryNodes(node.props.children, onWordClick, keyPrefix);
      if (nextChildren === node.props.children) return node;
      return cloneElement(node, undefined, nextChildren);
    }
    return node;
  }
  return node;
}

function useGlossaryClick() {
  const ctx = useContext(CompletionContext);
  const origin = useContext(ChapterOriginContext);
  const jumpToGlossary = ctx?.jumpToGlossary;
  return useCallback(
    (glossaryId: string) => {
      jumpToGlossary?.(glossaryId, origin.anchor, origin.label);
    },
    [jumpToGlossary, origin.anchor, origin.label],
  );
}

const FRIENDLY_LAYER_TITLES: Record<string, string> = {
  "First-principles problem statement": "The Core Problem (Why We Need This)",
  "Deep microarchitectural and gate/circuit mechanics": "How It Works Inside the Chip",
  "Regressive sub-topic and edge-case analysis": "Edge Cases & Common Traps",
  "Mathematical formulation and worked silicon example": "Key Formulas & Worked Example",
  "Visual diagram or interactive simulator": "Visual Diagram & Walkthrough",
  "Principal architect’s trade-off matrix": "Design Trade-Offs (Pros & Cons)",
  "Quick-reference verification checklist": "Quick Review Checklist",
};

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
  const done = ctx?.completedSet?.has(n) ?? false;
  const bookmarked = ctx?.bookmarkSet?.has(n) ?? false;
  const noteText = ctx?.notes?.[n] ?? "";
  const [noteOpen, setNoteOpen] = useState(false);

  const topicMeta = topicByNumber(n);
  const prereqs = topicMeta?.prereqs ?? [];
  const leadsTo = topicMeta?.leadsTo ?? [];
  const labInfo = topicMeta?.labId ? LAB_DIRECTORY[topicMeta.labId] : undefined;
  const guide = STUDENT_GUIDES[n];
  const canAdvance = n < 73;

  const origin = useMemo(
    () => ({ anchor: id, label: `Topic ${String(n).padStart(2, "0")}: ${title}` }),
    [id, n, title],
  );
  const jumpToGlossary = ctx?.jumpToGlossary;
  const onWordClick = useMemo(
    () =>
      jumpToGlossary
        ? (glossaryId: string) => jumpToGlossary(glossaryId, origin.anchor, origin.label)
        : undefined,
    [jumpToGlossary, origin.anchor, origin.label],
  );

  return (
    <ChapterOriginContext.Provider value={origin}>
      <article id={id} className="scroll-mt-24 border-b border-border pb-14">
        <header className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">
              Topic {String(n).padStart(2, "0")} of 73
            </p>
            {ctx ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {ctx.toggleBookmark ? (
                  <button
                    type="button"
                    onClick={() => ctx.toggleBookmark?.(n)}
                    aria-pressed={bookmarked}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[0.7rem] transition-colors ${
                      bookmarked
                        ? "border-accent/60 bg-accent/15 text-accent"
                        : "border-border bg-surface text-muted hover:border-accent hover:text-fg"
                    }`}
                  >
                    <Bookmark className="size-3.5" />
                    <span>{bookmarked ? "Saved" : "Save"}</span>
                  </button>
                ) : null}
                {ctx.saveNote ? (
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
                    <span>{noteText.trim().length > 0 ? "Note (Saved)" : "Add Note"}</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => ctx.toggleTopic?.(n)}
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
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            {linkGlossaryNodes(kicker, onWordClick, `ch-${n}-kick`)}
          </p>

        {/* Inline Margin Note Drawer */}
        {ctx?.saveNote && noteOpen ? (
          <div className="mt-3 max-w-3xl rounded-lg border border-trace-bl/40 bg-surface-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[0.68rem] tracking-wider text-trace-bl uppercase">
                My Study Note · Topic {String(n).padStart(2, "0")} (Saved automatically in your browser)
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
              onChange={(e) => ctx.saveNote?.(n, e.target.value)}
              rows={3}
              placeholder="Write down key formulas, questions to review, or examples in your own words..."
              className="mt-2 w-full rounded border border-border bg-bg p-2 text-xs text-fg outline-none placeholder:text-muted focus:border-accent"
            />
          </div>
        ) : null}

        {/* Relationship Sequence Bar: Prerequisites -> Next topics -> Interactive Lab */}
        {ctx?.jumpToId && (prereqs.length > 0 || leadsTo.length > 0 || labInfo) ? (
          <div className="mt-3 flex max-w-3xl flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2/60 px-3 py-2 text-[0.75rem]">
            <span className="inline-flex items-center gap-1 font-mono text-[0.68rem] font-semibold tracking-wider text-muted uppercase">
              <GitBranch className="size-3 text-accent" />
              Study Path:
            </span>
            {prereqs.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-xs text-muted">Review first:</span>
                {prereqs.map((pNum) => {
                  const pTopic = topicByNumber(pNum);
                  if (!pTopic) return null;
                  return (
                    <button
                      key={`pre-${pNum}`}
                      type="button"
                      title={`Prerequisite: ${pTopic.title}`}
                      onClick={() => ctx.jumpToId?.(pTopic.anchor)}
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
                <span className="text-xs text-muted">→ Connects to:</span>
                {leadsTo.map((dNum) => {
                  const dTopic = topicByNumber(dNum);
                  if (!dTopic) return null;
                  return (
                    <button
                      key={`next-${dNum}`}
                      type="button"
                      title={`Next topic: ${dTopic.title}`}
                      onClick={() => ctx.jumpToId?.(dTopic.anchor)}
                      className="inline-flex items-center gap-1 rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[0.68rem] text-accent hover:border-accent"
                    >
                      <span>T{String(dNum).padStart(2, "0")}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {labInfo && topicMeta?.labId ? (
              <button
                type="button"
                onClick={() => ctx.jumpToId?.(topicMeta.labId!)}
                className="ml-auto inline-flex items-center gap-1 rounded border border-accent/50 bg-accent/10 px-2.5 py-0.5 font-mono text-[0.68rem] font-medium text-fg hover:bg-accent/20"
              >
                <Cpu className="size-3 text-accent" />
                <span>Try {labInfo.title}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      {/* Plain-English Student Guide for every topic */}
      {guide ? (
        <section
          aria-label={`Plain-English guide for Topic ${n}`}
          className="mb-7 max-w-3xl rounded-xl border border-accent/35 bg-surface p-4 md:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[0.72rem] font-semibold tracking-wider text-accent uppercase">
              <Lightbulb className="size-3.5" />
              In Plain English — Start Here
            </span>
            <span className="text-[0.72rem] text-muted">Student overview</span>
          </div>

          <p className="mt-3 text-[0.96rem] leading-relaxed text-fg">
            {linkGlossaryNodes(guide.plainEnglish, onWordClick, `ch-${n}-plain`)}
          </p>

          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border/70 bg-surface-2/60 px-3.5 py-2.5">
              <p className="font-mono text-[0.66rem] font-semibold tracking-wider text-trace-bl uppercase">
                Everyday Analogy
              </p>
              <p className="mt-1 text-xs leading-relaxed text-fg/95">
                {linkGlossaryNodes(guide.analogy, onWordClick, `ch-${n}-analogy`)}
              </p>
            </div>
            <div className="rounded-lg border border-border/70 bg-surface-2/60 px-3.5 py-2.5">
              <p className="font-mono text-[0.66rem] font-semibold tracking-wider text-good uppercase">
                Why It Matters
              </p>
              <p className="mt-1 text-xs leading-relaxed text-fg/95">
                {linkGlossaryNodes(guide.whyItMatters, onWordClick, `ch-${n}-why`)}
              </p>
            </div>
          </div>

          {guide.terms.length > 0 ? (
            <div className="mt-3.5 border-t border-border/70 pt-3">
              <p className="inline-flex items-center gap-1.5 font-mono text-[0.66rem] font-semibold tracking-wider text-muted uppercase">
                <BookOpen className="size-3 text-accent" />
                Key Terms in This Topic
              </p>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                {guide.terms.map((item, idx) => (
                  <div key={item.term} className="rounded border border-border/60 bg-bg/70 px-2.5 py-2">
                    <dt className="font-mono text-xs font-semibold text-accent">
                      {linkGlossaryNodes(item.term, onWordClick, `ch-${n}-kt-${idx}`)}
                    </dt>
                    <dd className="mt-0.5 text-xs leading-relaxed text-muted">
                      {linkGlossaryNodes(item.plain, onWordClick, `ch-${n}-kp-${idx}`)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="prose-manual max-w-3xl text-[0.97rem] text-fg/95">{children}</div>

      {ctx ? (
        <div className="mt-8 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
          <div className="text-xs text-muted">
            {done ? (
              <span className="font-medium text-good">
                Topic {String(n).padStart(2, "0")} completed.
              </span>
            ) : (
              <span>
                Finished studying Topic {String(n).padStart(2, "0")}? Mark it complete to track your progress.
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => ctx.toggleTopic?.(n)}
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
                onClick={() => ctx.completeAndNext?.(n)}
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
    </ChapterOriginContext.Provider>
  );
}

export function Layer({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const ctx = useContext(CompletionContext);
  const onWordClick = useGlossaryClick();
  const readingMode = ctx?.readingMode ?? "full";
  const [expanded, setExpanded] = useState(false);

  const friendlyTitle = FRIENDLY_LAYER_TITLES[title] ?? title;
  const isDeepProseLayer = n <= 3;

  const linkedChildren = useMemo(
    () => linkGlossaryNodes(children, ctx?.jumpToGlossary ? onWordClick : undefined, `l-${n}`),
    [children, ctx?.jumpToGlossary, onWordClick, n],
  );

  if (readingMode === "essentials" && isDeepProseLayer && !expanded) {
    return (
      <section className="mt-4" aria-label={`Step ${n}: ${friendlyTitle}`}>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3.5 py-2 text-left text-xs text-muted transition-colors hover:border-accent hover:text-fg"
        >
          <span className="inline-flex items-center gap-2">
            <span className="font-mono text-[0.7rem] font-semibold text-accent">Step {n}</span>
            <span className="font-medium text-fg/90">{friendlyTitle}</span>
            <span className="hidden sm:inline text-muted">(Optional deep hardware details)</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted" />
        </button>
      </section>
    );
  }

  return (
    <section className="mt-8" aria-label={`Step ${n}: ${friendlyTitle}`}>
      <h3 className="flex items-baseline justify-between gap-3 border-t border-border pt-4 text-lg font-semibold text-fg">
        <span className="flex items-baseline gap-2.5">
          <span className="font-mono text-xs font-medium text-accent">Step {n}</span>
          <span>{friendlyTitle}</span>
        </span>
        {readingMode === "essentials" && isDeepProseLayer ? (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="font-mono text-[0.68rem] font-normal text-muted hover:text-accent"
          >
            Hide details
          </button>
        ) : null}
      </h3>
      {linkedChildren}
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
  const ctx = useContext(CompletionContext);
  const onWordClick = useGlossaryClick();
  const linked = useMemo(
    () => linkGlossaryNodes(children, ctx?.jumpToGlossary ? onWordClick : undefined, `co-${title}`),
    [children, ctx?.jumpToGlossary, onWordClick, title],
  );
  const label =
    kind === "insight" ? "Key Takeaway" : kind === "warning" ? "Watch Out" : "Timing Note";
  const tone =
    kind === "warning"
      ? "border-bad/50 bg-bad/10"
      : kind === "timing"
        ? "border-trace-bl/40 bg-surface-2"
        : "border-accent/50 bg-accent/10";
  return (
    <aside className={`my-4 rounded-lg border px-4 py-3 ${tone}`}>
      <p className="font-mono text-[0.7rem] tracking-[0.12em] text-muted uppercase">
        {label}
        <span className="text-fg"> — {title}</span>
      </p>
      <div className="mt-1 text-sm leading-relaxed text-fg">{linked}</div>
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
  const ctx = useContext(CompletionContext);
  const onWordClick = useGlossaryClick();
  const linkedNote = useMemo(
    () => (note ? linkGlossaryNodes(note, ctx?.jumpToGlossary ? onWordClick : undefined, `eq-${label}`) : null),
    [note, ctx?.jumpToGlossary, onWordClick, label],
  );

  return (
    <figure className="my-4 overflow-x-auto rounded-lg border border-border bg-surface-2 px-4 py-3">
      <figcaption className="font-mono text-[0.7rem] tracking-[0.12em] text-accent uppercase">
        {label}
      </figcaption>
      <p className="mt-1 font-mono text-sm text-fg md:text-base">{expr}</p>
      {linkedNote ? <p className="mt-2 text-xs leading-relaxed text-muted">{linkedNote}</p> : null}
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
  const ctx = useContext(CompletionContext);
  const onWordClick = useGlossaryClick();
  const handler = ctx?.jumpToGlossary ? onWordClick : undefined;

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
          {rows.map((row, rIdx) => (
            <tr key={`${row[0]}-${rIdx}`} className="border-t border-border">
              {row.map((cell, i) => (
                <td key={`${row[0]}-${rIdx}-${i}`} className="px-3 py-2 align-top text-fg">
                  {linkGlossaryNodes(cell, handler, `mx-${rIdx}-${i}`)}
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
  const ctx = useContext(CompletionContext);
  const onWordClick = useGlossaryClick();
  const handler = ctx?.jumpToGlossary ? onWordClick : undefined;

  return (
    <ul className="my-3 list-none space-y-2.5 pl-0">
      {items.map((item, idx) => (
        <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed">
          <Check className="mt-1 size-4 shrink-0 text-good" aria-hidden />
          <span>{linkGlossaryNodes(item, handler, `chk-${idx}`)}</span>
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
      <figcaption className="mb-2 font-mono text-[0.7rem] tracking-[0.12em] text-muted uppercase">
        {title}
      </figcaption>
      {children}
    </figure>
  );
}

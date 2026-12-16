import { createContext, useContext, type ReactNode } from "react";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";

type CompletionContextValue = {
  completedSet: Set<number>;
  toggleTopic: (n: number) => void;
  completeAndNext: (n: number) => void;
  advancedUnlocked: boolean;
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
  const canAdvance = n < 62 || (n === 62 && (ctx?.advancedUnlocked || !done)) || (n >= 63 && n < 73);

  return (
    <article id={id} className="scroll-mt-24 border-b border-border pb-14">
      <header className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">
            Topic {String(n).padStart(2, "0")}
          </p>
          {ctx ? (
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
          ) : null}
        </div>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-fg md:text-3xl">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted">{kicker}</p>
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

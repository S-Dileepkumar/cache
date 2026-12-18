import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Search, X } from "lucide-react";
import {
  GLOSSARY_CATEGORIES,
  TOTAL_GLOSSARY,
  type GlossaryCategory,
  type GlossaryEntry,
} from "@/manual/glossaryData";
import { topicByNumber } from "@/manual/syllabus";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function TotalWordGlossary({
  id = "total-glossary",
  activeGlossaryId,
  returnTarget,
  onReturn,
  onJumpToTopic,
}: {
  id?: string;
  activeGlossaryId?: string | null;
  returnTarget?: { anchor: string; label: string } | null;
  onReturn?: (anchor: string) => void;
  onJumpToTopic: (anchor: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | GlossaryCategory>("All");

  // Ensure a term clicked from any chapter is never hidden behind an active filter
  useEffect(() => {
    if (!activeGlossaryId) return;
    setQuery("");
    setCategory("All");
  }, [activeGlossaryId]);

  const sortedEntries = useMemo(
    () => [...TOTAL_GLOSSARY].sort((a, b) => a.term.localeCompare(b.term)),
    [],
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedEntries.filter((entry) => {
      if (category !== "All" && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.plain.toLowerCase().includes(q) ||
        entry.aliases.some((alias) => alias.toLowerCase().includes(q)) ||
        entry.category.toLowerCase().includes(q)
      );
    });
  }, [sortedEntries, category, query]);

  const groupedByLetter = useMemo(() => {
    const groups = new Map<string, GlossaryEntry[]>();
    for (const entry of filteredEntries) {
      const firstChar = entry.term.charAt(0).toUpperCase();
      const letter = /[A-Z]/.test(firstChar) ? firstChar : "#";
      const list = groups.get(letter) ?? [];
      list.push(entry);
      groups.set(letter, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredEntries]);

  const availableLetters = useMemo(
    () => new Set(groupedByLetter.map(([letter]) => letter)),
    [groupedByLetter],
  );

  const jumpToLetter = (letter: string) => {
    const el = document.getElementById(`glossary-letter-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id={id}
      aria-label="Total Word Glossary"
      className="scroll-mt-20 mt-12 border-t-2 border-border pt-10 pb-16"
    >
      <header className="max-w-4xl">
        <p className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.14em] text-accent uppercase">
          <BookOpen className="size-3.5" />
          Reference Appendix · {TOTAL_GLOSSARY.length} Plain-English Definitions
        </p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight text-fg">
          Total Word Glossary (A–Z)
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-muted">
          Every underlined hardware word or acronym anywhere in this textbook links directly here.
          Click any unfamiliar word while reading to jump straight to its plain-English meaning, then
          return to your exact chapter in one click.
        </p>

        {returnTarget && onReturn ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/50 bg-accent/10 px-4 py-2.5">
            <p className="text-xs text-fg">
              Jumped from <span className="font-semibold text-accent">{returnTarget.label}</span>
            </p>
            <button
              type="button"
              onClick={() => onReturn(returnTarget.anchor)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-accent px-3 font-mono text-xs font-semibold text-accent-fg transition-opacity hover:opacity-90"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to {returnTarget.label}</span>
            </button>
          </div>
        ) : null}
      </header>

      {/* Search + Category Filter + A-Z Strip */}
      <div className="mt-6 max-w-4xl space-y-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-w-[16rem] flex-1 items-center gap-2 rounded-md border border-border bg-bg px-3">
            <Search className="size-4 shrink-0 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Filter all ${TOTAL_GLOSSARY.length} terms (e.g. SRAM, Tag, TLB, HBM, Spectre)...`}
              className="min-h-10 w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear glossary search"
                onClick={() => setQuery("")}
                className="text-muted hover:text-fg"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <span className="font-mono text-xs text-muted tabular-nums">
            Showing {filteredEntries.length} of {TOTAL_GLOSSARY.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter glossary by category">
          <button
            type="button"
            onClick={() => setCategory("All")}
            className={`min-h-8 rounded border px-2.5 text-xs transition-colors ${
              category === "All"
                ? "border-accent bg-accent/15 font-medium text-fg"
                : "border-border bg-bg text-muted hover:text-fg"
            }`}
          >
            All Categories
          </button>
          {GLOSSARY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-8 rounded border px-2.5 text-xs transition-colors ${
                category === cat
                  ? "border-accent bg-accent/15 font-medium text-fg"
                  : "border-border bg-bg text-muted hover:text-fg"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <nav className="flex flex-wrap gap-1 border-t border-border/70 pt-3" aria-label="Alphabetical index">
          {ALPHABET.map((letter) => {
            const enabled = availableLetters.has(letter);
            return (
              <button
                key={letter}
                type="button"
                disabled={!enabled}
                onClick={() => jumpToLetter(letter)}
                className={`min-h-8 min-w-8 rounded border font-mono text-xs transition-colors ${
                  enabled
                    ? "border-border bg-bg text-fg hover:border-accent hover:text-accent"
                    : "cursor-default border-transparent bg-transparent text-muted/35"
                }`}
              >
                {letter}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Grouped A-Z Cards */}
      <div className="mt-6 max-w-4xl space-y-8">
        {groupedByLetter.map(([letter, entries]) => (
          <section
            key={letter}
            id={`glossary-letter-${letter}`}
            aria-label={`Glossary terms starting with ${letter}`}
            className="scroll-mt-24"
          >
            <div className="mb-3 flex items-baseline justify-between border-b border-border pb-1.5">
              <h3 className="font-mono text-lg font-semibold text-accent">{letter}</h3>
              <span className="font-mono text-[0.7rem] text-muted">
                {entries.length} {entries.length === 1 ? "term" : "terms"}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {entries.map((entry) => {
                const isActive = activeGlossaryId === entry.id;
                return (
                  <article
                    key={entry.id}
                    id={`glossary-${entry.id}`}
                    className={`scroll-mt-24 rounded-lg border p-4 transition-colors ${
                      isActive
                        ? "border-accent bg-accent/10 ring-2 ring-accent/40"
                        : "border-border bg-surface"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h4 className="font-mono text-sm font-semibold text-fg">{entry.term}</h4>
                      {isActive && returnTarget && onReturn ? (
                        <button
                          type="button"
                          onClick={() => onReturn(returnTarget.anchor)}
                          className="inline-flex items-center gap-1 rounded border border-accent/60 bg-bg px-2 py-0.5 font-mono text-[0.68rem] font-medium text-accent hover:bg-accent hover:text-accent-fg"
                        >
                          <ArrowLeft className="size-3" />
                          <span>Return</span>
                        </button>
                      ) : null}
                    </div>

                    <p className="mt-1 font-mono text-[0.68rem] text-muted">{entry.category}</p>
                    <p className="mt-2 text-sm leading-relaxed text-fg/95">{entry.plain}</p>

                    {entry.topics.length > 0 ? (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5 text-xs">
                        <span className="font-mono text-[0.66rem] text-muted uppercase">
                          See in:
                        </span>
                        {entry.topics.map((topicNum) => {
                          const topic = topicByNumber(topicNum);
                          if (!topic) return null;
                          return (
                            <button
                              key={`${entry.id}-t-${topicNum}`}
                              type="button"
                              title={`Topic ${String(topicNum).padStart(2, "0")}: ${topic.title}`}
                              onClick={() => onJumpToTopic(topic.anchor)}
                              className="rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[0.68rem] text-accent transition-colors hover:border-accent hover:bg-accent/10"
                            >
                              T{String(topicNum).padStart(2, "0")}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        {groupedByLetter.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-muted">
            No glossary term matches "{query}".{" "}
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
              className="font-medium text-accent underline underline-offset-4"
            >
              Reset filters
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  GitBranch,
  GraduationCap,
  Printer,
  Search,
  StickyNote,
  Trash2,
} from "lucide-react";
import {
  allTopics,
  LAB_DIRECTORY,
  moduleOf,
  modules,
  topicByNumber,
} from "@/manual/syllabus";
import { LEARNING_TRACKS, REFERENCE_ENTRIES } from "@/manual/referenceData";
import { TOTAL_GLOSSARY } from "@/manual/glossaryData";

type CheatTab = "glossary" | "equations" | "tracks" | "bookmarks" | "notes";

export function CheatSheetView({
  completedSet,
  bookmarkSet,
  notes,
  onToggleBookmark,
  onSaveNote,
  onJumpToTopic,
  onClose,
}: {
  advancedUnlocked?: boolean;
  completedSet: Set<number>;
  bookmarkSet: Set<number>;
  notes: Record<number, string>;
  onToggleBookmark: (n: number) => void;
  onSaveNote: (n: number, text: string) => void;
  onJumpToTopic: (anchor: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<CheatTab>("glossary");
  const [query, setQuery] = useState("");
  const [modFilter, setModFilter] = useState<number>(0);

  const sortedGlossary = useMemo(
    () => [...TOTAL_GLOSSARY].sort((a, b) => a.term.localeCompare(b.term)),
    [],
  );

  const filteredGlossary = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedGlossary;
    return sortedGlossary.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.plain.toLowerCase().includes(q) ||
        item.aliases.some((alias) => alias.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q),
    );
  }, [query, sortedGlossary]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTopics.filter((topic) => {
      const mod = moduleOf(topic.n);
      if (modFilter !== 0 && mod.n !== modFilter) return false;
      if (!q) return true;
      const ref = REFERENCE_ENTRIES[topic.n];
      const noteText = notes[topic.n] ?? "";
      return (
        String(topic.n) === q ||
        topic.title.toLowerCase().includes(q) ||
        ref.eqLabel.toLowerCase().includes(q) ||
        ref.eqExpr.toLowerCase().includes(q) ||
        ref.checklistRule.toLowerCase().includes(q) ||
        ref.tradeoffSummary.toLowerCase().includes(q) ||
        noteText.toLowerCase().includes(q)
      );
    });
  }, [modFilter, query, notes]);

  const bookmarkedTopics = useMemo(
    () => allTopics.filter((t) => bookmarkSet.has(t.n)),
    [bookmarkSet],
  );

  const notedTopics = useMemo(
    () => allTopics.filter((t) => (notes[t.n] ?? "").trim().length > 0),
    [notes],
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-8 print-cheat-root">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">
            Student Reference · 73 Topics · {TOTAL_GLOSSARY.length} Plain-English Definitions
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg md:text-3xl">
            Glossary, Formulas, Study Paths &amp; Personal Notes
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            Look up any unfamiliar hardware term in plain English, browse key formulas across all 9 modules, follow recommended study paths, or review your saved topics and notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 font-mono text-xs text-fg hover:border-accent"
          >
            <Printer className="size-4 text-accent" />
            <span>Print Summary</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-accent px-3.5 font-mono text-xs font-semibold text-accent-fg"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Manual</span>
          </button>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface p-1.5">
          {[
            { id: "glossary" as CheatTab, label: `Glossary (${TOTAL_GLOSSARY.length})`, icon: GraduationCap },
            { id: "equations" as CheatTab, label: `Formulas & Rules (${allTopics.length})`, icon: BookOpen },
            { id: "tracks" as CheatTab, label: "Study Paths (4)", icon: GitBranch },
            { id: "bookmarks" as CheatTab, label: `Saved (${bookmarkedTopics.length})`, icon: Bookmark },
            { id: "notes" as CheatTab, label: `My Notes (${notedTopics.length})`, icon: StickyNote },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded px-3 font-mono text-xs transition-colors ${
                  tab === item.id
                    ? "bg-accent text-accent-fg font-semibold"
                    : "text-muted hover:text-fg"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "equations" || tab === "glossary" ? (
          <label className="flex min-w-[16rem] items-center gap-2 rounded-md border border-border bg-surface px-3">
            <Search className="size-4 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tab === "glossary" ? "Search terms (e.g. SRAM, Tag, TLB)..." : "Search formula or topic..."}
              className="min-h-10 w-full bg-transparent text-xs text-fg outline-none placeholder:text-muted"
            />
          </label>
        ) : null}
      </div>

      {/* TAB 0: Plain-English Glossary */}
      {tab === "glossary" ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {filteredGlossary.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-border bg-surface p-4 break-inside-avoid"
            >
              <h2 className="font-mono text-sm font-semibold text-accent">{item.term}</h2>
              <p className="mt-0.5 font-mono text-[0.68rem] text-muted">{item.category}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg/95">{item.plain}</p>
              {item.topics.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-1 text-xs">
                  <span className="font-mono text-[0.65rem] text-muted">Topics:</span>
                  {item.topics.map((num) => {
                    const topic = topicByNumber(num);
                    if (!topic) return null;
                    return (
                      <button
                        key={`${item.id}-${num}`}
                        type="button"
                        title={topic.title}
                        onClick={() => onJumpToTopic(topic.anchor)}
                        className="rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[0.66rem] text-accent hover:border-accent"
                      >
                        T{String(num).padStart(2, "0")}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ))}
          {filteredGlossary.length === 0 ? (
            <p className="col-span-full py-10 text-center text-sm text-muted">
              No glossary term matches "{query}".
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Module filter strip when on equations tab */}
      {tab === "equations" ? (
        <div className="mt-3 flex flex-wrap gap-1.5 no-print">
          <button
            type="button"
            onClick={() => setModFilter(0)}
            className={`min-h-8 rounded border px-2.5 font-mono text-xs ${
              modFilter === 0 ? "border-accent bg-accent/15 text-fg font-semibold" : "border-border bg-surface text-muted"
            }`}
          >
            All Modules
          </button>
          {modules.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModFilter(m.n)}
              className={`inline-flex min-h-8 items-center gap-1 rounded border px-2.5 font-mono text-xs ${
                modFilter === m.n ? "border-accent bg-accent/15 text-fg font-semibold" : "border-border bg-surface text-muted"
              }`}
            >
              <span>M{m.n}</span>
            </button>
          ))}
        </div>
      ) : null}

      {/* TAB 1: Formulas & Key Rules */}
      {tab === "equations" ? (
        <div className="mt-5 space-y-3">
          {filteredEntries.map((topic) => {
            const ref = REFERENCE_ENTRIES[topic.n];
            const mod = moduleOf(topic.n);
            const isBookmarked = bookmarkSet.has(topic.n);
            const isDone = completedSet.has(topic.n);
            return (
              <article
                key={topic.n}
                className="rounded-lg border border-border bg-surface p-4 break-inside-avoid"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[0.7rem] text-accent uppercase">
                      Module {mod.n} · Topic {String(topic.n).padStart(2, "0")} · {ref.eqLabel}
                    </p>
                    <h2 className="mt-0.5 text-base font-semibold text-fg">{topic.title}</h2>
                  </div>
                  <div className="flex items-center gap-1.5 no-print">
                    {isDone ? <CheckCircle2 className="size-4 text-good" aria-label="Completed" /> : null}
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(topic.n)}
                      className={`inline-flex min-h-8 items-center gap-1 rounded border px-2 font-mono text-[0.7rem] ${
                        isBookmarked
                          ? "border-accent bg-accent/15 text-accent"
                          : "border-border bg-bg text-muted hover:text-fg"
                      }`}
                    >
                      <Bookmark className="size-3" />
                      <span>{isBookmarked ? "Saved" : "Save"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToTopic(topic.anchor)}
                      className="inline-flex min-h-8 items-center gap-1 rounded border border-border bg-surface-2 px-2.5 font-mono text-[0.7rem] text-fg hover:border-accent"
                    >
                      <span>Open Topic</span>
                      <ArrowRight className="size-3" />
                    </button>
                  </div>
                </div>

                <p className="mt-2 overflow-x-auto rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-fg">
                  {ref.eqExpr}
                </p>

                <div className="mt-2.5 grid gap-2 text-xs md:grid-cols-2">
                  <div className="rounded border border-border/60 bg-surface-2/50 p-2.5">
                    <span className="font-mono text-[0.65rem] font-semibold text-good uppercase">Key Rule: </span>
                    <span className="text-fg/95">{ref.checklistRule}</span>
                  </div>
                  <div className="rounded border border-border/60 bg-surface-2/50 p-2.5">
                    <span className="font-mono text-[0.65rem] font-semibold text-trace-bl uppercase">Trade-Off: </span>
                    <span className="text-muted">{ref.tradeoffSummary}</span>
                  </div>
                </div>
              </article>
            );
          })}
          {filteredEntries.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No matching formulas or rules.</p>
          ) : null}
        </div>
      ) : null}

      {/* TAB 2: Recommended Study Paths */}
      {tab === "tracks" ? (
        <div className="mt-5 space-y-5">
          {LEARNING_TRACKS.map((track) => (
            <section key={track.id} className="rounded-xl border border-border bg-surface p-5">
              <h2 className="text-lg font-semibold text-fg">{track.title}</h2>
              <p className="mt-1 text-xs text-muted">{track.subtitle}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {track.topicNums.map((num, idx) => {
                  const topic = topicByNumber(num);
                  if (!topic) return null;
                  const done = completedSet.has(num);
                  return (
                    <div key={num} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToTopic(topic.anchor)}
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
                          done
                            ? "border-good/50 bg-good/10 text-fg hover:border-good"
                            : "border-border bg-surface-2 text-fg hover:border-accent"
                        }`}
                      >
                        <span className="font-mono font-semibold text-accent">{String(num).padStart(2, "0")}</span>
                        <span className="max-w-[12rem] truncate">{topic.title}</span>
                      </button>
                      {idx < track.topicNums.length - 1 ? (
                        <ArrowRight className="size-3.5 shrink-0 text-muted" aria-hidden />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {/* Interactive Simulators Index */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold text-fg">All 12 Interactive Simulators</h2>
            <p className="mt-1 text-xs text-muted">
              Click any simulator below to jump directly to its interactive hardware lab.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(LAB_DIRECTORY).map(([id, meta]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onJumpToTopic(id)}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-border bg-bg px-3 py-2 text-left text-xs hover:border-accent"
                >
                  <span className="font-mono font-medium text-fg">{meta.title}</span>
                  <span className="font-mono text-[0.68rem] text-accent">T{String(meta.topicNum).padStart(2, "0")}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 3: Saved Topics */}
      {tab === "bookmarks" ? (
        <div className="mt-5 space-y-3">
          {bookmarkedTopics.map((topic) => {
            const ref = REFERENCE_ENTRIES[topic.n];
            return (
              <div
                key={topic.n}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-accent">Topic {String(topic.n).padStart(2, "0")}</p>
                  <h2 className="text-base font-semibold text-fg">{topic.title}</h2>
                  <p className="mt-1 font-mono text-xs text-muted">{ref.eqExpr}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(topic.n)}
                    className="inline-flex min-h-9 items-center gap-1 rounded border border-border bg-bg px-2.5 font-mono text-xs text-muted hover:text-bad"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToTopic(topic.anchor)}
                    className="inline-flex min-h-9 items-center gap-1 rounded bg-accent px-3 font-mono text-xs font-semibold text-accent-fg"
                  >
                    Open Chapter
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {bookmarkedTopics.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-muted">
              No saved topics yet. Click <strong>Save</strong> at the top of any chapter to pin important topics here for quick review.
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 4: Personal Study Notes */}
      {tab === "notes" ? (
        <div className="mt-5 space-y-3">
          {notedTopics.map((topic) => (
            <div key={topic.n} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-semibold text-accent">
                  Topic {String(topic.n).padStart(2, "0")} — {topic.title}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveNote(topic.n, "")}
                    className="inline-flex min-h-8 items-center gap-1 rounded border border-border bg-bg px-2 font-mono text-[0.7rem] text-muted hover:text-bad"
                  >
                    <Trash2 className="size-3" />
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToTopic(topic.anchor)}
                    className="inline-flex min-h-8 items-center gap-1 rounded border border-border bg-surface-2 px-2.5 font-mono text-[0.7rem] text-fg hover:border-accent"
                  >
                    Open Chapter
                    <ArrowRight className="size-3" />
                  </button>
                </div>
              </div>
              <textarea
                value={notes[topic.n] ?? ""}
                onChange={(e) => onSaveNote(topic.n, e.target.value)}
                rows={3}
                className="mt-2 w-full rounded border border-border bg-bg p-2.5 text-xs text-fg outline-none focus:border-accent"
              />
            </div>
          ))}
          {notedTopics.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-muted">
              No study notes yet. Click <strong>Add Note</strong> inside any chapter to write reminders or summaries in your own words.
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

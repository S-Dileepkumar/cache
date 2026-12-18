import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cpu,
  GraduationCap,
  Layers,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { LAB_DIRECTORY, modules, type Module } from "@/manual/syllabus";
import { LEARNING_TRACKS } from "@/manual/referenceData";
import { Module1 } from "@/manual/module1";
import { Module2 } from "@/manual/module2";
import { Module3 } from "@/manual/module3";
import { Module4 } from "@/manual/module4";
import { Module5 } from "@/manual/module5";
import { Module6 } from "@/manual/module6";
import { Module7 } from "@/manual/module7";
import { Module8 } from "@/manual/module8";
import { Module9 } from "@/manual/module9";
import { PrincipalQuiz } from "@/manual/PrincipalQuiz";
import { CheatSheetView } from "@/manual/CheatSheetDrawer";
import { TotalWordGlossary } from "@/manual/TotalWordGlossary";
import { CompletionProvider, type ReadingMode } from "@/manual/ui";

const LAB_TO_TOPIC: Record<string, string> = {
  "lab-sram": "t03",
  "lab-slicer": "t16",
  "lab-policy": "t25",
  "lab-mshr": "t35",
  "lab-viz-guide": "t50",
  "lab-coherence": "t50",
  "lab-snoop-dir": "t51",
  "lab-false-sharing": "t52",
  "lab-flit-atomic": "t54",
  "lab-vipt": "t59",
  "lab-litmus": "t62",
  "lab-security": "t69",
  "lab-roofline": "t72",
};

const COMPLETED_STORAGE_KEY = "st-completed-topics";
const BOOKMARKS_STORAGE_KEY = "st-bookmarks";
const NOTES_STORAGE_KEY = "st-notes";
const READING_MODE_KEY = "st-reading-mode";

function loadSavedBookmarks(): number[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 73)),
    ).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

function loadSavedNotes(): Record<number, string> {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const clean: Record<number, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const n = Number(k);
      if (Number.isInteger(n) && n >= 1 && n <= 73 && typeof v === "string" && v.length > 0) {
        clean[n] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function loadSavedCompleted(): number[] {
  try {
    const raw = localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 73);
    return Array.from(new Set(valid)).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

function saveCompleted(list: number[]) {
  try {
    localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* private mode */
  }
}

function applyTheme(theme: "dark" | "light") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("st-theme", theme);
  } catch {
    /* private mode */
  }
}

export function ManualApp() {
  const [mode, setMode] = useState<"manual" | "quiz" | "cheatsheet">("manual");
  const [readingMode, setReadingMode] = useState<ReadingMode>("full");
  const [labsOpen, setLabsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [active, setActive] = useState("t01");
  const [completed, setCompleted] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [activeGlossaryId, setActiveGlossaryId] = useState<string | null>(null);
  const [lastReadingTarget, setLastReadingTarget] = useState<{ anchor: string; label: string } | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const barRef = useRef<HTMLDivElement>(null);
  const pendingJumpRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("st-theme");
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.dataset.theme = saved;
      }
      const savedDepth = localStorage.getItem(READING_MODE_KEY);
      if (savedDepth === "full" || savedDepth === "essentials") {
        setReadingMode(savedDepth);
      }
    } catch {
      /* ignore */
    }
    setCompleted(loadSavedCompleted());
    setBookmarks(loadSavedBookmarks());
    setNotes(loadSavedNotes());
  }, []);

  const updateReadingMode = useCallback((next: ReadingMode) => {
    setReadingMode(next);
    try {
      localStorage.setItem(READING_MODE_KEY, next);
    } catch {
      /* private mode */
    }
  }, []);

  const completedSet = useMemo(() => new Set(completed), [completed]);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const advancedUnlocked = true;

  const scrollToElementId = useCallback((id: string) => {
    const root = mainRef.current;
    const el = document.getElementById(id);
    if (root && el) {
      const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 12;
      root.scrollTo({ top, behavior: "smooth" });
    }
  }, []);

  const jump = useCallback(
    (id: string) => {
      if (id !== "total-glossary" && !id.startsWith("glossary-")) {
        setActiveGlossaryId(null);
      }
      if (mode !== "manual") {
        pendingJumpRef.current = id;
        setMode("manual");
        setOpen(false);
        return;
      }
      scrollToElementId(id);
      setOpen(false);
      setActive(LAB_TO_TOPIC[id] ?? id);
    },
    [mode, scrollToElementId],
  );

  const jumpToGlossary = useCallback(
    (glossaryId: string, returnAnchor: string, returnLabel: string) => {
      setLastReadingTarget({ anchor: returnAnchor, label: returnLabel });
      setActiveGlossaryId(glossaryId);
      const targetId = `glossary-${glossaryId}`;
      if (mode !== "manual") {
        pendingJumpRef.current = targetId;
        setMode("manual");
        setOpen(false);
        return;
      }
      setOpen(false);
      setActive("total-glossary");
      if (document.getElementById(targetId)) {
        scrollToElementId(targetId);
      } else {
        // Wait for TotalWordGlossary filter-reset effect to render the element
        setTimeout(() => scrollToElementId(targetId), 60);
      }
    },
    [mode, scrollToElementId],
  );

  const toggleBookmark = useCallback((n: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(n) ? prev.filter((item) => item !== n) : [...prev, n].sort((a, b) => a - b);
      try {
        localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
      return next;
    });
  }, []);

  const saveNote = useCallback((n: number, text: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      if (text.trim().length === 0) {
        delete next[n];
      } else {
        next[n] = text;
      }
      try {
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
      return next;
    });
  }, []);

  const toggleTopic = useCallback((n: number) => {
    setCompleted((prev) => {
      const next = prev.includes(n)
        ? prev.filter((item) => item !== n)
        : [...prev, n].sort((a, b) => a - b);
      saveCompleted(next);
      return next;
    });
  }, []);

  const completeAndNext = useCallback(
    (n: number) => {
      setCompleted((prev) => {
        const next = prev.includes(n) ? prev : [...prev, n].sort((a, b) => a - b);
        if (!prev.includes(n)) saveCompleted(next);
        return next;
      });

      if (n < 73) {
        jump(`t${String(n + 1).padStart(2, "0")}`);
      }
    },
    [jump],
  );

  // Scroll-spy on right pane: keeps left-pane topic + module synced accurately
  useEffect(() => {
    if (mode !== "manual") {
      if (barRef.current) barRef.current.style.width = "100%";
      return;
    }
    const root = mainRef.current;
    if (!root) return;

    const resolveTarget = (rawId: string): string => LAB_TO_TOPIC[rawId] ?? rawId;

    const onScroll = () => {
      const max = root.scrollHeight - root.clientHeight;
      const p = max > 0 ? root.scrollTop / max : 0;
      if (barRef.current) barRef.current.style.width = `${Math.round(p * 1000) / 10}%`;

      const nodes = root.querySelectorAll<HTMLElement>(
        'article[id^="t"], section[id^="lab-"], section[id="total-glossary"]',
      );
      const origin = root.getBoundingClientRect().top;
      let current = "";
      nodes.forEach((node) => {
        if (node.getBoundingClientRect().top - origin <= 150) {
          current = resolveTarget(node.id);
        }
      });
      if (!current && nodes.length > 0) {
        current = resolveTarget(nodes[0].id);
      }
      if (current) setActive((prev) => (prev === current ? prev : current));
    };

    root.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => root.removeEventListener("scroll", onScroll);
  }, [mode]);

  // Auto-scroll the left navigation container whenever the highlighted topic changes
  useEffect(() => {
    if (mode !== "manual") return;
    const nav = navRef.current;
    const target = itemRefs.current[active];
    if (!nav || !target) return;

    const navRect = nav.getBoundingClientRect();
    const itemRect = target.getBoundingClientRect();
    if (navRect.height <= 0) return;

    const pad = 56;
    const above = itemRect.top < navRect.top + pad;
    const below = itemRect.bottom > navRect.bottom - pad;
    if (!above && !below) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const offsetInside = itemRect.top - navRect.top + nav.scrollTop;
    const centerTop = Math.max(0, offsetInside - navRect.height / 2 + itemRect.height / 2);
    nav.scrollTo({
      top: centerTop,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [active, mode]);

  // Execute deferred jump when returning from Quiz Mode to Manual Mode
  useEffect(() => {
    if (mode !== "manual" || !pendingJumpRef.current) return;
    const targetId = pendingJumpRef.current;
    pendingJumpRef.current = null;
    requestAnimationFrame(() => {
      scrollToElementId(targetId);
      setActive(LAB_TO_TOPIC[targetId] ?? targetId);
    });
  }, [mode, scrollToElementId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((mod) => ({
        ...mod,
        topics: mod.topics.filter(
          (topic) =>
            topic.title.toLowerCase().includes(q) ||
            topic.blurb.toLowerCase().includes(q) ||
            String(topic.n) === q,
        ),
      }))
      .filter((mod) => mod.topics.length > 0);
  }, [query]);

  const completionValue = useMemo(
    () => ({
      completedSet,
      toggleTopic,
      completeAndNext,
      advancedUnlocked,
      readingMode,
      bookmarkSet,
      toggleBookmark,
      notes,
      saveNote,
      jumpToId: jump,
      jumpToGlossary,
    }),
    [completedSet, toggleTopic, completeAndNext, advancedUnlocked, readingMode, bookmarkSet, toggleBookmark, notes, saveNote, jump, jumpToGlossary],
  );

  return (
    <CompletionProvider value={completionValue}>
      <div className="flex h-dvh flex-col bg-bg text-fg">
        <div className="h-1 shrink-0 bg-surface-2 no-print" aria-hidden>
          <div ref={barRef} className="h-full w-0 bg-accent transition-[width] duration-150" />
        </div>

        {/* 3-Zone Top Navigation Bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-3 py-2 md:gap-6 md:px-5 no-print">
          <div className="flex min-w-0 items-center gap-2.5">
            {mode === "manual" ? (
              <button
                type="button"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-border md:hidden"
                aria-label={open ? "Close topic list" : "Open topic list"}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? <X className="size-5" /> : <Menu className="size-5" />}
              </button>
            ) : null}
            <a
              href="#t01"
              onClick={(e) => {
                e.preventDefault();
                jump("t01");
              }}
              className="truncate text-sm font-semibold tracking-tight text-fg whitespace-nowrap md:text-base"
            >
              Cache &amp; Memory Study Guide
            </a>
          </div>

          <nav className="hidden items-center gap-3 text-xs font-medium text-muted xl:gap-4 xl:text-sm lg:flex" aria-label="Modules">
            {modules.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => jump(m.id)}
                title={`Module ${m.n}: ${m.title}`}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-fg"
              >
                <span>
                  M{m.n}: {m.title.split(" ")[0]}
                </span>
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMode((m) => (m === "cheatsheet" ? "manual" : "cheatsheet"))}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                mode === "cheatsheet"
                  ? "bg-accent text-accent-fg"
                  : "border border-border bg-surface text-fg hover:border-accent"
              }`}
            >
              <BookOpen className="size-4" />
              <span className="hidden sm:inline">{mode === "cheatsheet" ? "Back to Manual" : "Glossary & Formulas"}</span>
              <span className="sm:hidden">{mode === "cheatsheet" ? "Manual" : "Glossary"}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode((m) => (m === "quiz" ? "manual" : "quiz"))}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                mode === "quiz"
                  ? "bg-accent text-accent-fg"
                  : "border border-accent/60 bg-accent/10 text-fg hover:bg-accent/20"
              }`}
            >
              <GraduationCap className="size-4" />
              <span>{mode === "quiz" ? "Back to Manual" : "Practice Quiz"}</span>
            </button>
            <button
              type="button"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border px-3 text-xs whitespace-nowrap shrink-0"
              onClick={() => {
                const next = theme === "dark" ? "light" : "dark";
                setTheme(next);
                applyTheme(next);
              }}
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
            </button>
          </div>
        </header>

        {mode === "quiz" ? (
          <main className="scroll-thin min-w-0 flex-1 overflow-y-auto bg-bg">
            <PrincipalQuiz onJumpToTopic={jump} advancedUnlocked={advancedUnlocked} />
          </main>
        ) : mode === "cheatsheet" ? (
          <main className="scroll-thin min-w-0 flex-1 overflow-y-auto bg-bg">
            <CheatSheetView
              advancedUnlocked={advancedUnlocked}
              completedSet={completedSet}
              bookmarkSet={bookmarkSet}
              notes={notes}
              onToggleBookmark={toggleBookmark}
              onSaveNote={saveNote}
              onJumpToTopic={jump}
              onClose={() => setMode("manual")}
            />
          </main>
        ) : (
          <div className="relative flex min-h-0 flex-1">
            {open ? (
              <button
                type="button"
                aria-label="Dismiss topic list"
                className="absolute inset-0 z-20 bg-bg/70 md:hidden"
                onClick={() => setOpen(false)}
              />
            ) : null}
            <aside
              className={`absolute z-30 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-surface md:static md:z-0 md:w-80 md:max-w-none ${
                open ? "flex" : "hidden md:flex"
              }`}
            >
              <label className="flex items-center gap-2 border-b border-border px-3 py-2">
                <Search className="size-4 text-muted" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 73 topics..."
                  className="min-h-11 w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted"
                />
              </label>

              {/* Reading Depth & Progress Strip */}
              <div className="border-b border-border bg-surface-2/60 px-3 py-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[0.7rem] font-semibold tracking-wide text-good uppercase">
                    Your Progress
                  </span>
                  <span className="font-mono text-[0.7rem] text-fg tabular-nums">
                    {completed.length}/73 Topics
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-bg">
                  <div
                    className="h-full bg-good transition-[width] duration-300"
                    style={{
                      width: `${Math.round((completed.length / 73) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex items-center gap-1 rounded-md border border-border bg-bg p-1 text-[0.7rem]">
                  <button
                    type="button"
                    onClick={() => updateReadingMode("full")}
                    className={`flex-1 rounded px-2 py-1 font-medium transition-colors ${
                      readingMode === "full"
                        ? "bg-accent text-accent-fg"
                        : "text-muted hover:text-fg"
                    }`}
                  >
                    Full Guide
                  </button>
                  <button
                    type="button"
                    onClick={() => updateReadingMode("essentials")}
                    className={`flex-1 rounded px-2 py-1 font-medium transition-colors ${
                      readingMode === "essentials"
                        ? "bg-accent text-accent-fg"
                        : "text-muted hover:text-fg"
                    }`}
                  >
                    Quick Summary
                  </button>
                </div>
              </div>

              <nav ref={navRef} className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2" aria-label="Topics">
                {filtered.map((mod) => (
                  <ModuleNav
                    key={mod.id}
                    mod={mod}
                    active={active}
                    completedSet={completedSet}
                    onJump={jump}
                    registerRef={(anchor, el) => {
                      itemRefs.current[anchor] = el;
                    }}
                  />
                ))}
                {filtered.length === 0 ? (
                  <p className="px-2 py-6 text-sm text-muted">No topic matches "{query}".</p>
                ) : null}
              </nav>

              <div className="border-t border-border bg-surface-2/60 p-2">
                <button
                  ref={(el) => {
                    itemRefs.current["total-glossary"] = el;
                  }}
                  type="button"
                  onClick={() => jump("total-glossary")}
                  className={`flex w-full min-h-10 items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    active === "total-glossary"
                      ? "bg-accent/20 text-fg ring-1 ring-inset ring-accent/40"
                      : "text-fg/90 hover:bg-surface-2 hover:text-accent"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <BookOpen className="size-3.5 text-accent" />
                    <span>Total Word Glossary (A–Z)</span>
                  </span>
                  <span className="font-mono text-[0.65rem] text-muted">End</span>
                </button>
              </div>
            </aside>

            <main ref={mainRef} className="scroll-thin min-w-0 flex-1 overflow-y-auto">
              <div className="border-b border-border px-4 py-8 md:px-10">
                <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">
                  Student-Friendly Edition · 9 Modules · 73 Topics · 12 Interactive Simulators · 45 Practice Questions
                </p>
                <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
                  Computer Memory &amp; Caches, Explained Clearly
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted md:text-base">
                  Learn how computer memory works from the ground up — starting with plain-English explanations, everyday analogies, and key term definitions for every single topic, followed by diagrams, formulas, and hands-on simulators.
                </p>

                {/* Primary Actions */}
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
                    onClick={() => jump("t01")}
                  >
                    Start Learning at Topic 01
                  </button>
                  <button
                    type="button"
                    className="min-h-11 rounded-md border border-accent px-4 text-sm font-medium text-fg hover:bg-accent/15"
                    onClick={() => setMode("quiz")}
                  >
                    Practice Quiz (45 Questions)
                  </button>
                  <button
                    type="button"
                    className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium text-fg hover:border-accent"
                    onClick={() => jump("total-glossary")}
                  >
                    Total Word Glossary (A–Z)
                  </button>
                  <button
                    type="button"
                    className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium text-fg hover:border-accent"
                    onClick={() => setMode("cheatsheet")}
                  >
                    Formulas &amp; Notes Drawer
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateReadingMode(readingMode === "full" ? "essentials" : "full")
                    }
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 text-xs font-medium text-fg hover:border-accent"
                  >
                    <Layers className="size-4 text-accent" />
                    <span>
                      {readingMode === "essentials"
                        ? "Reading View: Quick Student Summary"
                        : "Reading View: Full Textbook + Guides"}
                    </span>
                  </button>
                </div>

                {/* Guided Study Paths for New Students */}
                <div className="mt-6 max-w-4xl">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[0.7rem] font-semibold tracking-wider text-muted uppercase">
                    <Sparkles className="size-3.5 text-accent" />
                    Where Should I Start? Pick a Study Path
                  </p>
                  <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {LEARNING_TRACKS.map((track) => {
                      const firstNum = track.topicNums[0] ?? 1;
                      const firstAnchor = `t${String(firstNum).padStart(2, "0")}`;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => jump(firstAnchor)}
                          className="rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:border-accent"
                        >
                          <p className="font-mono text-[0.68rem] font-semibold text-accent">
                            Starts at Topic {String(firstNum).padStart(2, "0")}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-fg leading-snug">{track.title}</p>
                          <p className="mt-1 text-xs text-muted line-clamp-2">{track.subtitle}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Collapsible Clean Grid for the 12 Interactive Simulators */}
                <div className="mt-5 max-w-4xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLabsOpen((v) => !v)}
                      aria-expanded={labsOpen}
                      className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-3.5 text-xs font-medium text-fg hover:border-accent"
                    >
                      <Cpu className="size-4 text-accent" />
                      <span>Browse All 12 Interactive Simulators</span>
                      <ChevronDown className={`size-4 text-muted transition-transform ${labsOpen ? "rotate-180" : ""}`} />
                    </button>
                    <a
                      href="./coherence-lab.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center rounded-md border border-accent/60 bg-accent/10 px-3 font-mono text-xs text-fg hover:bg-accent/20"
                    >
                      Standalone Coherence Lab ↗
                    </a>
                  </div>

                  {labsOpen ? (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {Object.entries(LAB_DIRECTORY).map(([id, meta]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => jump(id)}
                          className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-left text-xs transition-colors hover:border-accent"
                        >
                          <span className="font-medium text-fg">{meta.title}</span>
                          <span className="font-mono text-[0.68rem] text-accent">
                            Topic {String(meta.topicNum).padStart(2, "0")}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="px-4 py-8 md:px-10">
                <Module1 />
                <Module2 />
                <Module3 />
                <Module4 />
                <Module5 />
                <Module6 />
                <Module7 />
                <Module8 />
                <Module9 />
                <TotalWordGlossary
                  id="total-glossary"
                  activeGlossaryId={activeGlossaryId}
                  returnTarget={lastReadingTarget}
                  onReturn={(anchor) => {
                    setActiveGlossaryId(null);
                    jump(anchor);
                  }}
                  onJumpToTopic={(anchor) => {
                    setActiveGlossaryId(null);
                    jump(anchor);
                  }}
                />
              </div>
            </main>
          </div>
        )}
      </div>
    </CompletionProvider>
  );
}

function ModuleNav({
  mod,
  active,
  completedSet,
  onJump,
  registerRef,
}: {
  mod: Module;
  active: string;
  completedSet: Set<number>;
  onJump: (id: string) => void;
  registerRef: (anchor: string, el: HTMLElement | null) => void;
}) {
  const isActiveMod = mod.topics.some((topic) => topic.anchor === active);
  const doneInMod = mod.topics.filter((t) => completedSet.has(t.n)).length;

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => onJump(mod.id)}
        className={`flex w-full min-h-11 items-baseline justify-between gap-2 rounded-md px-2 text-left transition-colors ${
          isActiveMod ? "bg-surface-2 text-fg" : "text-fg/85 hover:bg-surface-2"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
          <span>
            {mod.n}. {mod.title}
          </span>
        </span>
        <span
          className={`shrink-0 font-mono text-[0.62rem] uppercase tabular-nums ${
            isActiveMod ? "text-accent font-semibold" : "text-muted"
          }`}
        >
          {isActiveMod ? "Reading" : `${doneInMod}/${mod.topics.length}`}
        </span>
      </button>
      <ul className="mt-1 space-y-0.5">
        {mod.topics.map((topic) => {
          const on = active === topic.anchor;
          const done = completedSet.has(topic.n);
          return (
            <li key={topic.anchor}>
              <button
                ref={(el) => registerRef(topic.anchor, el)}
                type="button"
                onClick={() => onJump(topic.anchor)}
                className={`flex w-full min-h-10 items-start gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors ${
                  on
                    ? "bg-accent/20 font-medium text-fg ring-1 ring-inset ring-accent/40"
                    : "text-muted hover:bg-surface-2 hover:text-fg"
                }`}
              >
                <span className={`font-mono text-xs tabular-nums ${on ? "font-semibold text-accent" : "text-accent/80"}`}>
                  {String(topic.n).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1 leading-snug">{topic.title}</span>
                {done ? (
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-good" aria-label="Completed" />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

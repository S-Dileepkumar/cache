import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, CheckCircle2, GraduationCap, Lock, Menu, Moon, Search, Sun, Unlock, X } from "lucide-react";
import {
  FOUNDATION_TOPIC_COUNT,
  foundationTopics,
  modules,
  type Module,
} from "@/manual/syllabus";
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
import { CompletionProvider } from "@/manual/ui";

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
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [active, setActive] = useState("t01");
  const [completed, setCompleted] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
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
    } catch {
      /* ignore */
    }
    setCompleted(loadSavedCompleted());
    setBookmarks(loadSavedBookmarks());
    setNotes(loadSavedNotes());
  }, []);

  const completedSet = useMemo(() => new Set(completed), [completed]);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const remainingFoundation = useMemo(
    () => foundationTopics.filter((t) => !completedSet.has(t.n)),
    [completedSet],
  );

  const foundationDoneCount = FOUNDATION_TOPIC_COUNT - remainingFoundation.length;
  const advancedUnlocked = foundationDoneCount === FOUNDATION_TOPIC_COUNT;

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
      const isGatedTarget =
        !advancedUnlocked &&
        (id === "m7" ||
          id === "m8" ||
          id === "m9" ||
          id === "lab-security" ||
          id === "lab-roofline" ||
          (/^t\d{2}$/.test(id) && Number(id.slice(1)) > FOUNDATION_TOPIC_COUNT));

      const effectiveId = isGatedTarget ? "unlock-gate" : id;

      if (mode !== "manual") {
        pendingJumpRef.current = effectiveId;
        setMode("manual");
        setOpen(false);
        return;
      }
      scrollToElementId(effectiveId);
      setOpen(false);
      if (effectiveId !== "unlock-gate") {
        setActive(LAB_TO_TOPIC[effectiveId] ?? effectiveId);
      }
    },
    [advancedUnlocked, mode, scrollToElementId],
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
      let all62NowDone = advancedUnlocked;
      setCompleted((prev) => {
        const next = prev.includes(n) ? prev : [...prev, n].sort((a, b) => a - b);
        if (!prev.includes(n)) saveCompleted(next);
        const set = new Set(next);
        all62NowDone = foundationTopics.every((t) => set.has(t.n));
        return next;
      });

      if (n < FOUNDATION_TOPIC_COUNT) {
        jump(`t${String(n + 1).padStart(2, "0")}`);
      } else if (n === FOUNDATION_TOPIC_COUNT) {
        if (all62NowDone) {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              scrollToElementId("t63");
              setActive("t63");
            });
          });
        } else {
          scrollToElementId("unlock-gate");
        }
      } else if (n >= 63 && n < 73) {
        jump(`t${String(n + 1).padStart(2, "0")}`);
      }
    },
    [advancedUnlocked, jump, scrollToElementId],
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

      const nodes = root.querySelectorAll<HTMLElement>('article[id^="t"], section[id^="lab-"]');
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
  }, [mode, advancedUnlocked]);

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
      if (targetId !== "unlock-gate") {
        setActive(LAB_TO_TOPIC[targetId] ?? targetId);
      }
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
      bookmarkSet,
      toggleBookmark,
      notes,
      saveNote,
      jumpToId: jump,
    }),
    [completedSet, toggleTopic, completeAndNext, advancedUnlocked, bookmarkSet, toggleBookmark, notes, saveNote, jump],
  );

  return (
    <CompletionProvider value={completionValue}>
      <div className="flex h-dvh flex-col bg-bg text-fg">
        <div className="h-1 shrink-0 bg-surface-2 no-print" aria-hidden>
          <div ref={barRef} className="h-full w-0 bg-accent transition-[width] duration-150" />
        </div>

        {/* 3-Zone Top Navigation Bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-3 py-2 md:gap-8 md:px-5 no-print">
          <div className="flex min-w-0 items-center gap-2.5">
            {mode === "manual" ? (
              <button
                type="button"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-border md:hidden"
                aria-label={open ? "Close contents" : "Open contents"}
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
              Silicon Trenches — Cache &amp; Memory
            </a>
          </div>

          <nav className="hidden items-center gap-3.5 text-xs font-medium text-muted xl:gap-5 xl:text-sm lg:flex" aria-label="Primary">
            {modules.map((m) => {
              const isLocked = Boolean(m.gated && !advancedUnlocked);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => jump(m.id)}
                  title={isLocked ? `Complete all 62 foundation topics to unlock Module ${m.n}` : m.title}
                  className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                    isLocked ? "text-muted/60 hover:text-accent" : "hover:text-fg"
                  }`}
                >
                  {isLocked ? <Lock className="size-3 text-accent/70" /> : null}
                  <span>
                    M{m.n}: {m.title.split(" ")[0]}
                  </span>
                </button>
              );
            })}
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
              <span className="hidden sm:inline">{mode === "cheatsheet" ? "Back to Manual" : "Cheat Sheet & Notes"}</span>
              <span className="sm:hidden">{mode === "cheatsheet" ? "Manual" : "Cheat Sheet"}</span>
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
              <span>{mode === "quiz" ? "Back to Manual" : "Principal Quiz"}</span>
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
                aria-label="Dismiss contents"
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
                  placeholder="Filter 73 topics"
                  className="min-h-11 w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted"
                />
              </label>

              {/* Foundation Mastery / Unlock Progress Strip */}
              <div className="border-b border-border bg-surface-2/60 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[0.7rem] tracking-wide uppercase">
                    {advancedUnlocked ? (
                      <>
                        <Unlock className="size-3.5 text-good" />
                        <span className="font-semibold text-good">Modules 7–9 Unlocked</span>
                      </>
                    ) : (
                      <>
                        <Lock className="size-3.5 text-accent" />
                        <span className="text-muted">Modules 7–9 Locked</span>
                      </>
                    )}
                  </span>
                  <span className="font-mono text-[0.7rem] text-fg tabular-nums">
                    {advancedUnlocked ? `${completed.length}/73` : `${foundationDoneCount}/62`}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg">
                  <div
                    className={`h-full transition-[width] duration-300 ${
                      advancedUnlocked ? "bg-good" : "bg-accent"
                    }`}
                    style={{
                      width: `${Math.round((foundationDoneCount / FOUNDATION_TOPIC_COUNT) * 100)}%`,
                    }}
                  />
                </div>
                {!advancedUnlocked ? (
                  <button
                    type="button"
                    onClick={() => jump("unlock-gate")}
                    className="mt-1.5 text-[0.72rem] text-muted underline-offset-2 hover:text-accent hover:underline"
                  >
                    {remainingFoundation.length} foundation topics left to unlock M7–M9
                  </button>
                ) : null}
              </div>

              <nav ref={navRef} className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2" aria-label="Topics">
                {filtered.map((mod) => (
                  <ModuleNav
                    key={mod.id}
                    mod={mod}
                    active={active}
                    completedSet={completedSet}
                    advancedUnlocked={advancedUnlocked}
                    onJump={jump}
                    registerRef={(anchor, el) => {
                      itemRefs.current[anchor] = el;
                    }}
                  />
                ))}
                {filtered.length === 0 ? (
                  <p className="px-2 py-6 text-sm text-muted">No topic matches that filter.</p>
                ) : null}
              </nav>
            </aside>

            <main ref={mainRef} className="scroll-thin min-w-0 flex-1 overflow-y-auto">
              <div className="border-b border-border px-4 py-8 md:px-10">
                <p className="font-mono text-xs tracking-[0.18em] text-accent uppercase">
                  Complete Edition · 9 Modules · 73 Topics · 12 Interactive Labs · {advancedUnlocked ? "45-Scenario Full Quiz" : "36+9 Scenario Principal Quiz"}
                </p>
                <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
                  Memory, from the capacitor up
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted md:text-base">
                  A working manual for people who time wordlines, size MSHRs, and verify memory ordering. Complete all 62
                  foundation topics across Modules 1–6 to unlock Advanced Modules 7–9 (HBM/CXL/UCIe fabrics, security &amp; RAS, and Roofline performance modeling).
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
                    onClick={() => jump("t01")}
                  >
                    Start at Topic 01
                  </button>
                  <button
                    type="button"
                    className="min-h-11 rounded-md border border-accent px-4 text-sm font-medium text-fg hover:bg-accent/15"
                    onClick={() => setMode("quiz")}
                  >
                    Open Principal Quiz ({advancedUnlocked ? 45 : 36})
                  </button>
                  <button
                    type="button"
                    className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm font-medium text-fg hover:border-accent"
                    onClick={() => setMode("cheatsheet")}
                  >
                    Cheat Sheet &amp; Sequences
                  </button>
                  {[
                    ["lab-sram", "Lab 1: 6T SRAM"],
                    ["lab-slicer", "Lab 2: Tag Matcher"],
                    ["lab-policy", "Lab 3: Replacement/Write"],
                    ["lab-mshr", "Lab 4: MSHR & SB"],
                    ["lab-coherence", "Lab 5a: MOESI/SWMR"],
                    ["lab-snoop-dir", "Lab 5b: Snoop vs Dir"],
                    ["lab-false-sharing", "Lab 5c: False Sharing"],
                    ["lab-flit-atomic", "Lab 5d: Flits & Atomics"],
                    ["lab-vipt", "Lab 6: VIPT Aliasing"],
                    ["lab-litmus", "Lab 7: Consistency Litmus"],
                    ...(advancedUnlocked
                      ? [
                          ["lab-security", "Lab 8: Side-Channel & CAT"],
                          ["lab-roofline", "Lab 9: Roofline & PMU"],
                        ]
                      : []),
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className="min-h-11 rounded-md border border-border px-3 font-mono text-xs hover:border-accent"
                      onClick={() => jump(id)}
                    >
                      {label}
                    </button>
                  ))}
                  <a
                    href="./coherence-lab.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-md border border-accent/60 bg-accent/10 px-3 font-mono text-xs text-fg hover:bg-accent/20"
                  >
                    Coherence HTML Lab ↗
                  </a>
                </div>
              </div>
              <div className="px-4 py-8 md:px-10">
                <Module1 />
                <Module2 />
                <Module3 />
                <Module4 />
                <Module5 />
                <Module6 />

                {!advancedUnlocked ? (
                  <UnlockGatePanel
                    doneCount={foundationDoneCount}
                    remaining={remainingFoundation}
                    onJump={jump}
                  />
                ) : (
                  <>
                    <section className="my-12 max-w-3xl rounded-lg border border-good/50 bg-good/10 px-5 py-4">
                      <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-good uppercase">
                        <Unlock className="size-4" />
                        <span>All 62 Foundation Topics Complete — Modules 7–9 Unlocked</span>
                      </p>
                      <p className="mt-1.5 text-sm text-fg/90">
                        Topics 63–73 are now open: Modern Memory Fabrics (HBM/CXL/UCIe/PIM), Microarchitectural Security &amp; RAS, and Roofline Performance Modeling.
                      </p>
                    </section>
                    <Module7 />
                    <Module8 />
                    <Module9 />
                  </>
                )}
              </div>
            </main>
          </div>
        )}
      </div>
    </CompletionProvider>
  );
}

function UnlockGatePanel({
  doneCount,
  remaining,
  onJump,
}: {
  doneCount: number;
  remaining: { n: number; title: string; anchor: string }[];
  onJump: (id: string) => void;
}) {
  const gatedModules = modules.filter((m) => m.gated);
  const pct = Math.round((doneCount / FOUNDATION_TOPIC_COUNT) * 100);

  return (
    <section
      id="unlock-gate"
      className="scroll-mt-24 my-14 max-w-3xl rounded-xl border border-accent/40 bg-surface p-6"
      aria-label="Modules 7 to 9 Locked"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.16em] text-accent uppercase">
            <Lock className="size-4" />
            <span>Modules 7–9 Locked · Foundation Gate</span>
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fg">
            Complete all 62 foundation topics to unlock Advanced Modules 7–9
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Mark each chapter complete as you finish Modules 1–6 ({doneCount} of {FOUNDATION_TOPIC_COUNT} completed,{" "}
            {remaining.length} remaining). Topics 63–73 unlock automatically the instant Topic 62/62 is complete.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface-2 px-4 py-2.5 text-right font-mono">
          <div className="text-lg font-semibold text-accent tabular-nums">
            {doneCount} / {FOUNDATION_TOPIC_COUNT}
          </div>
          <div className="text-[0.68rem] text-muted uppercase">{pct}% Complete</div>
        </div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {gatedModules.map((mod) => (
          <div key={mod.id} className="rounded-lg border border-border bg-surface-2/60 p-3.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[0.7rem] text-accent uppercase">
              <Lock className="size-3" />
              <span>Module {mod.n}</span>
            </p>
            <h3 className="mt-1 text-sm font-semibold text-fg">{mod.title}</h3>
            <ul className="mt-2 space-y-1 text-xs text-muted">
              {mod.topics.map((topic) => (
                <li key={topic.anchor}>
                  {String(topic.n).padStart(2, "0")}. {topic.title}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {remaining.length > 0 ? (
        <div className="mt-6 border-t border-border pt-4">
          <p className="font-mono text-[0.7rem] tracking-[0.12em] text-muted uppercase">
            Remaining Incomplete Topics ({remaining.length}) — Click to Jump
          </p>
          <div className="mt-2.5 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {remaining.map((topic) => (
              <button
                key={topic.anchor}
                type="button"
                onClick={() => onJump(topic.anchor)}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2.5 py-1 text-left font-mono text-xs text-fg transition-colors hover:border-accent hover:text-accent"
              >
                <span className="text-accent">{String(topic.n).padStart(2, "0")}</span>
                <span className="max-w-[14rem] truncate font-sans">{topic.title}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ModuleNav({
  mod,
  active,
  completedSet,
  advancedUnlocked,
  onJump,
  registerRef,
}: {
  mod: Module;
  active: string;
  completedSet: Set<number>;
  advancedUnlocked: boolean;
  onJump: (id: string) => void;
  registerRef: (anchor: string, el: HTMLElement | null) => void;
}) {
  const isLocked = Boolean(mod.gated && !advancedUnlocked);
  const isActiveMod = !isLocked && mod.topics.some((topic) => topic.anchor === active);
  const doneInMod = mod.topics.filter((t) => completedSet.has(t.n)).length;

  return (
    <div className={`mb-3 ${isLocked ? "opacity-70" : ""}`}>
      <button
        type="button"
        onClick={() => onJump(isLocked ? "unlock-gate" : mod.id)}
        className={`flex w-full min-h-11 items-baseline justify-between gap-2 rounded-md px-2 text-left transition-colors ${
          isActiveMod ? "bg-surface-2 text-fg" : "text-fg/85 hover:bg-surface-2"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {isLocked ? <Lock className="size-3.5 shrink-0 text-accent" /> : null}
          <span>
            {mod.n}. {mod.title}
          </span>
        </span>
        <span
          className={`shrink-0 font-mono text-[0.62rem] uppercase tabular-nums ${
            isLocked ? "text-accent" : isActiveMod ? "text-accent font-semibold" : "text-muted"
          }`}
        >
          {isLocked ? "Locked" : isActiveMod ? "Reading" : `${doneInMod}/${mod.topics.length}`}
        </span>
      </button>
      <ul className="mt-1 space-y-0.5">
        {mod.topics.map((topic) => {
          const on = !isLocked && active === topic.anchor;
          const done = !isLocked && completedSet.has(topic.n);
          return (
            <li key={topic.anchor}>
              <button
                ref={(el) => registerRef(topic.anchor, el)}
                type="button"
                onClick={() => onJump(isLocked ? "unlock-gate" : topic.anchor)}
                className={`flex w-full min-h-10 items-start gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors ${
                  on
                    ? "bg-accent/20 font-medium text-fg ring-1 ring-inset ring-accent/40"
                    : isLocked
                      ? "text-muted/75 hover:bg-surface-2 hover:text-muted"
                      : "text-muted hover:bg-surface-2 hover:text-fg"
                }`}
              >
                <span className={`font-mono text-xs tabular-nums ${on ? "font-semibold text-accent" : "text-accent/80"}`}>
                  {String(topic.n).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1 leading-snug">{topic.title}</span>
                {done ? (
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-good" aria-label="Completed" />
                ) : isLocked ? (
                  <Lock className="mt-0.5 size-3 shrink-0 text-muted/60" aria-label="Locked" />
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

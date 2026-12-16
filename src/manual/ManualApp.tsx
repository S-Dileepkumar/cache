import { useEffect, useMemo, useRef, useState } from "react";
import { GraduationCap, Menu, Moon, Search, Sun, X } from "lucide-react";
import { modules, type Module } from "@/manual/syllabus";
import { Module1 } from "@/manual/module1";
import { Module2 } from "@/manual/module2";
import { Module3 } from "@/manual/module3";
import { Module4 } from "@/manual/module4";
import { Module5 } from "@/manual/module5";
import { Module6 } from "@/manual/module6";
import { PrincipalQuiz } from "@/manual/PrincipalQuiz";

const LAB_TO_TOPIC: Record<string, string> = {
  "lab-sram": "t03",
  "lab-slicer": "t16",
  "lab-policy": "t25",
  "lab-mshr": "t35",
  "lab-coherence": "t53",
  "lab-vipt": "t59",
};

function applyTheme(theme: "dark" | "light") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("st-theme", theme);
  } catch {
    /* private mode */
  }
}

export function ManualApp() {
  const [mode, setMode] = useState<"manual" | "quiz">("manual");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [active, setActive] = useState("t01");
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
  }, []);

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
      const root = mainRef.current;
      const el = document.getElementById(targetId);
      if (root && el) {
        const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 12;
        root.scrollTo({ top, behavior: "smooth" });
      }
      setActive(LAB_TO_TOPIC[targetId] ?? targetId);
    });
  }, [mode]);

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

  function jump(id: string) {
    if (mode !== "manual") {
      pendingJumpRef.current = id;
      setMode("manual");
      setOpen(false);
      return;
    }
    const root = mainRef.current;
    const el = document.getElementById(id);
    if (root && el) {
      const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 12;
      root.scrollTo({ top, behavior: "smooth" });
    }
    setOpen(false);
    setActive(LAB_TO_TOPIC[id] ?? id);
  }

  return (
    <div className="flex h-dvh flex-col bg-bg text-fg">
      <div className="h-1 shrink-0 bg-surface-2" aria-hidden>
        <div ref={barRef} className="h-full w-0 bg-accent transition-[width] duration-150" />
      </div>

      {/* 3-Zone Top Navigation Bar */}
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-3 py-2 md:gap-8 md:px-5">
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

        <nav className="hidden items-center gap-5 text-sm font-medium text-muted lg:flex" aria-label="Primary">
          {modules.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => jump(m.id)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-fg"
            >
              M{m.n}: {m.title.split(" ")[0]}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMode((m) => (m === "manual" ? "quiz" : "manual"))}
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
          <PrincipalQuiz onJumpToTopic={jump} />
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
                placeholder="Filter 62 topics"
                className="min-h-11 w-full bg-transparent text-sm text-fg outline-none placeholder:text-muted"
              />
            </label>
            <nav ref={navRef} className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2" aria-label="Topics">
              {filtered.map((mod) => (
                <ModuleNav
                  key={mod.id}
                  mod={mod}
                  active={active}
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
                Complete Edition · 6 Modules · 62 Topics · 6 Interactive Labs · 18-Scenario Principal Quiz
              </p>
              <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
                Memory, from the capacitor up
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted md:text-base">
                A working manual for people who time wordlines, size MSHRs, and verify memory ordering. All 62
                topics across 6 modules are live in full seven-layer depth alongside six clock-stepped silicon labs and an interactive verification exam.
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
                  Open Principal Quiz (18)
                </button>
                {[
                  ["lab-sram", "Lab 1: 6T SRAM"],
                  ["lab-slicer", "Lab 2: Tag Matcher"],
                  ["lab-policy", "Lab 3: Replacement/Write"],
                  ["lab-mshr", "Lab 4: MSHR & SB"],
                  ["lab-coherence", "Lab 5: MOESI"],
                  ["lab-vipt", "Lab 6: VIPT Aliasing"],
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
              </div>
            </div>
            <div className="px-4 py-8 md:px-10">
              <Module1 />
              <Module2 />
              <Module3 />
              <Module4 />
              <Module5 />
              <Module6 />
            </div>
          </main>
        </div>
      )}
    </div>
  );
}

function ModuleNav({
  mod,
  active,
  onJump,
  registerRef,
}: {
  mod: Module;
  active: string;
  onJump: (id: string) => void;
  registerRef: (anchor: string, el: HTMLElement | null) => void;
}) {
  const isActiveMod = mod.topics.some((topic) => topic.anchor === active);

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => onJump(mod.id)}
        className={`flex w-full min-h-11 items-baseline justify-between gap-2 rounded-md px-2 text-left transition-colors ${
          isActiveMod ? "bg-surface-2 text-fg" : "text-fg/85 hover:bg-surface-2"
        }`}
      >
        <span className="text-sm font-semibold">
          {mod.n}. {mod.title}
        </span>
        <span className={`shrink-0 font-mono text-[0.62rem] uppercase tabular-nums ${isActiveMod ? "text-accent font-semibold" : "text-muted"}`}>
          {isActiveMod ? "Reading" : `${mod.topics.length}T`}
        </span>
      </button>
      <ul className="mt-1 space-y-0.5">
        {mod.topics.map((topic) => {
          const on = active === topic.anchor;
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
                <span className="leading-snug">{topic.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

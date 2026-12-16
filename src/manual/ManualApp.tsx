import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { allTopics, modules, type Module } from "@/manual/syllabus";
import { Module1 } from "@/manual/module1";

const LAYERS = [
  "First-principles problem statement",
  "Deep microarchitectural and gate/circuit mechanics",
  "Regressive sub-topic and edge-case analysis",
  "Mathematical formulation and worked silicon example",
  "Visual diagram or interactive simulator",
  "Principal architect’s trade-off matrix",
  "Quick-reference verification checklist",
];

function applyTheme(theme: "dark" | "light") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("st-theme", theme);
  } catch {
    /* private mode */
  }
}

export function ManualApp() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [active, setActive] = useState("t01");
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const onScroll = () => {
      const max = root.scrollHeight - root.clientHeight;
      const p = max > 0 ? root.scrollTop / max : 0;
      if (barRef.current) barRef.current.style.width = `${Math.round(p * 1000) / 10}%`;
      const nodes = root.querySelectorAll<HTMLElement>("article[id], header[id], section[id]");
      const origin = root.getBoundingClientRect().top;
      let current = "";
      nodes.forEach((node) => {
        if (node.getBoundingClientRect().top - origin < 140) current = node.id;
      });
      if (current) setActive((prev) => (prev === current ? prev : current));
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => root.removeEventListener("scroll", onScroll);
  }, []);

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
    const root = mainRef.current;
    const el = document.getElementById(id);
    if (root && el) {
      const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - 12;
      root.scrollTo({ top, behavior: "smooth" });
    }
    setOpen(false);
    setActive(id);
  }

  return (
    <div className="flex h-dvh flex-col bg-bg text-fg">
      <div className="h-1 shrink-0 bg-surface-2" aria-hidden>
        <div ref={barRef} className="h-full w-0 bg-accent" />
      </div>
      <header className="flex shrink-0 items-center gap-3 border-b border-border px-3 py-2 md:px-4">
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border md:hidden"
          aria-label={open ? "Close contents" : "Open contents"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[0.65rem] tracking-[0.16em] text-accent uppercase">
            Technical reference · rev A0
          </p>
          <p className="truncate text-sm font-semibold">Silicon Trenches — Cache & Memory</p>
        </div>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm"
          onClick={() => {
            const next = theme === "dark" ? "light" : "dark";
            setTheme(next);
            applyTheme(next);
          }}
        >
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
        </button>
      </header>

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
          <nav className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2" aria-label="Topics">
            {filtered.map((mod) => (
              <ModuleNav key={mod.id} mod={mod} active={active} onJump={jump} queued={mod.n > 1} />
            ))}
            {filtered.length === 0 ? (
              <p className="px-2 py-6 text-sm text-muted">No topic matches that filter.</p>
            ) : null}
          </nav>
        </aside>

        <main ref={mainRef} className="scroll-thin min-w-0 flex-1 overflow-y-auto">
          <div className="border-b border-border px-4 py-8 md:px-10">
            <p className="font-mono text-xs tracking-[0.18em] text-accent uppercase">Batch 1 of 4 · sign-off copy</p>
            <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
              Memory, from the capacitor up
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted md:text-base">
              A working manual for people who time wordlines and argue about MSHRs. Module 1 is complete:
              seven chapters, seven layers each, and a clock-stepped 6T sense-amp lab. Topics 8–62 are in the
              contents so the anchors stay stable; their chapters land on the next tape-out. Say Continue
              when you want Modules 2 and 3.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
                onClick={() => jump("lab-sram")}
              >
                Open the sense-amp lab
              </button>
              <button
                type="button"
                className="min-h-11 rounded-md border border-border px-4 text-sm"
                onClick={() => jump("t01")}
              >
                Start at topic 01
              </button>
            </div>
          </div>
          <div className="px-4 py-8 md:px-10">
            <Module1 />
            <QueuedTopics />
          </div>
        </main>
      </div>
    </div>
  );
}

function ModuleNav({
  mod,
  active,
  onJump,
  queued,
}: {
  mod: Module;
  active: string;
  onJump: (id: string) => void;
  queued: boolean;
}) {
  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => onJump(mod.id)}
        className="flex w-full min-h-11 items-baseline justify-between gap-2 rounded-md px-2 text-left hover:bg-surface-2"
      >
        <span className="text-sm font-semibold">
          {mod.n}. {mod.title}
        </span>
        {queued ? (
          <span className="shrink-0 font-mono text-[0.6rem] tracking-wider text-muted uppercase">Queued</span>
        ) : (
          <span className="shrink-0 font-mono text-[0.6rem] tracking-wider text-accent uppercase">Live</span>
        )}
      </button>
      <ul className="mt-1">
        {mod.topics.map((topic) => {
          const on = active === topic.anchor;
          return (
            <li key={topic.anchor}>
              <button
                type="button"
                onClick={() => onJump(topic.anchor)}
                className={`flex w-full min-h-11 items-start gap-2 rounded-md px-2 py-2 text-left text-sm ${
                  on ? "bg-accent/15 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg"
                }`}
              >
                <span className="font-mono text-xs text-accent">{String(topic.n).padStart(2, "0")}</span>
                <span className="leading-snug">{topic.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function QueuedTopics() {
  const rest = allTopics.filter((topic) => topic.n > 7);
  return (
    <section id="queued" className="mt-12 max-w-3xl scroll-mt-24">
      <h2 className="text-2xl font-semibold">Tape-out hold — topics 08–62</h2>
      <p className="mt-2 text-sm text-muted">
        The navigation anchors are allocated. Each chapter below keeps its place in the manual. The seven-layer
        treatment, equations, and labs 2–6 are the next batches: Modules 2–3, then Module 4, then Modules 5–6.
      </p>
      <div className="mt-6 space-y-4">
        {rest.map((topic) => (
          <article key={topic.anchor} id={topic.anchor} className="scroll-mt-24 rounded-lg border border-border bg-surface px-4 py-3">
            <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted uppercase">
              Topic {String(topic.n).padStart(2, "0")} · queued
            </p>
            <h3 className="text-lg font-semibold">{topic.title}</h3>
            <p className="text-sm text-muted">{topic.blurb}</p>
            <ol className="mt-2 list-decimal pl-5 text-xs text-muted">
              {LAYERS.map((layer) => (
                <li key={layer}>{layer}</li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </section>
  );
}

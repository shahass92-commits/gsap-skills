import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { state, STATIONS } from "./state";

gsap.registerPlugin(ScrollTrigger, SplitText);

const all = <T extends HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
const one = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

/** The layout in which featured sections pin; must match the media query in global.css. */
const PINNED = "(min-width: 960px) and (min-height: 640px)";

/* ------------------------------------------------------------ scroll to scene */
function trackStations(still: boolean) {
  const enter: number[] = STATIONS.map((_, i) => (i ? 0 : 1));
  const links = all<HTMLAnchorElement>("[data-nav]");
  let current = "";
  const publish = () => {
    const p = enter.reduce((a, b) => a + b, -1);
    // Without motion the scene cuts between stations instead of travelling.
    state.progress = still ? Math.round(p) : p;
    const here = STATIONS[Math.round(p)]!;
    if (here !== current) {
      current = here;
      for (const a of links) {
        if (a.dataset.nav === here) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      }
    }
  };
  STATIONS.forEach((name, i) => {
    const el = one(`[data-station="${name}"]`);
    if (i)
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "clamp(top top)",
        onUpdate: (s) => ((enter[i] = s.progress), publish()),
        onRefresh: (s) => ((enter[i] = s.progress), publish()),
      });
    ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "clamp(bottom bottom)",
      onUpdate: (s) => (state.local[name] = still ? 0.6 : s.progress),
      onRefresh: (s) => {
        state.local[name] = still ? 0.6 : s.progress;
        state.travel[name] = (s.end - s.start) / innerHeight;
      },
    });
  });
}

/* ----------------------------------------------------------------------- hero */
function hero() {
  const back = one("[data-wordmark-back]");
  const front = one("[data-wordmark-front]");
  const solid = SplitText.create(back.children, { type: "chars", aria: "none" });
  const clear = SplitText.create(front.children, { type: "chars", aria: "none" });
  front.setAttribute("aria-label", "COMPASS NEXUS iQ");
  const headline = SplitText.create("[data-hero-headline]", { type: "lines", mask: "lines", linesClass: "line" });

  gsap
    .timeline({ defaults: { ease: "expo.out", duration: 1.5 }, onComplete: () => headline.revert() })
    .set("[data-hero-headline], [data-wordmark-back], [data-wordmark-front]", { autoAlpha: 1 })
    // The two layers arrive from opposite sides of the canvas and meet in register.
    .from(solid.chars, { yPercent: 70, scale: 0.7, autoAlpha: 0, stagger: { each: 0.035, from: "center" } }, 0.1)
    .from(clear.chars, { yPercent: -46, scale: 1.4, autoAlpha: 0, stagger: { each: 0.035, from: "edges" } }, 0.25)
    .from(headline.lines, { yPercent: 110, stagger: 0.09, duration: 1.1 }, 0.75)
    .fromTo("[data-hero-lead], [data-hero-row], [data-hero-tag]", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.09, ease: "power3.out" }, 0.95);

  gsap
    .timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 }, defaults: { ease: "none" } })
    .to(back, { yPercent: 120, scale: 0.86 }, 0)
    .to(front, { yPercent: -60, scale: 1.18 }, 0);
}

/* ------------------------------------------------- layered words, front to back */
function words() {
  const deep = all("[data-word-back]");
  const mid = all("[data-word-mid]");
  const front = all("[data-word-front]");
  const lines = all("[data-word-line]");
  const tl = gsap.timeline({
    scrollTrigger: { trigger: ".words", start: "top top", end: "bottom bottom", scrub: 0.7 },
    defaults: { ease: "none" },
  });
  mid.forEach((el, i) => {
    const chars = SplitText.create(el, { type: "chars", aria: "none" }).chars;
    const clear = SplitText.create(front[i]!, { type: "chars" }).chars;
    const say = SplitText.create(lines[i]!, { type: "words" }).words;
    const t = i;
    // Three depths of one word: they drift in apart, line up, then part again.
    tl.set([deep[i]!, el, front[i]!, lines[i]!], { opacity: 1 }, t)
      .fromTo(deep[i]!, { scale: 1.7, autoAlpha: 0 }, { scale: 1.32, autoAlpha: 1, duration: 0.4 }, t)
      .fromTo(chars, { yPercent: 90, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.24, stagger: 0.012, ease: "power3.out" }, t + 0.04)
      .fromTo(clear, { yPercent: -70, scale: 1.25, autoAlpha: 0 }, { yPercent: 0, scale: 1, autoAlpha: 1, duration: 0.26, stagger: { each: 0.012, from: "end" }, ease: "power3.out" }, t + 0.06)
      .fromTo(say, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.14, stagger: 0.02, ease: "power2.out" }, t + 0.2);
    const last = i === mid.length - 1;
    tl.to(deep[i]!, { scale: 1.12, duration: 0.34 }, t + 0.42);
    if (!last)
      tl.to(deep[i]!, { scale: 0.9, autoAlpha: 0, duration: 0.24 }, t + 0.76)
        .to(el, { scale: 0.86, autoAlpha: 0, duration: 0.24, ease: "power2.in" }, t + 0.76)
        .to(front[i]!, { scale: 1.7, autoAlpha: 0, duration: 0.24, ease: "power2.in" }, t + 0.76)
        .to(lines[i]!, { autoAlpha: 0, y: -26, duration: 0.18 }, t + 0.76);
  });
  tl.to({}, { duration: 0.12 });
}

/* ---------------------------------------------------- tiles through the handset */
function orbit() {
  const stage = one("[data-orbit]");
  const tiles = all("[data-tile]", stage);
  const pages = all("[data-orbit-page]", stage);
  let step = 8;
  let open = 0;
  const measure = () => {
    const css = getComputedStyle(tiles[0]!);
    const tile = tiles[0]!.offsetWidth;
    const radius = parseFloat(css.transformOrigin.split(" ")[1]!);
    step = ((tile * 1.24) / radius) * (180 / Math.PI);
  };
  const set = tiles.map((t) => gsap.quickSetter(t, "rotation", "deg"));
  const draw = (progress: number) => {
    const x = progress * (tiles.length - 1);
    const i = Math.floor(x);
    // Dwell while a tile is inside the glass, then hand over quickly.
    const f = gsap.utils.clamp(0, 1, (x - i - 0.28) / 0.44);
    const at = i + f * f * (3 - 2 * f);
    set.forEach((s, n) => s((n - at) * step));
    const now = Math.round(at);
    if (now !== open) {
      pages[open]?.removeAttribute("data-on");
      pages[now]?.setAttribute("data-on", "");
      open = now;
    }
  };
  measure();
  draw(0);
  const proxy = { p: 0 };
  gsap.to(proxy, {
    p: 1,
    ease: "none",
    onUpdate: () => draw(proxy.p),
    scrollTrigger: { trigger: ".orbit", start: "top 12%", end: "bottom bottom", scrub: 0.5, onRefresh: () => (measure(), draw(proxy.p)) },
  });
}

/* ------------------------------------------------------------ section headings */
function headings() {
  for (const el of all("[data-layered]")) {
    gsap.fromTo(el, { "--part": 1 }, { "--part": 0, ease: "power1.out", scrollTrigger: { trigger: el, start: "top 98%", end: "top 38%", scrub: 0.6 } });
    SplitText.create(el, {
      type: "lines",
      mask: "lines",
      linesClass: "line",
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, { yPercent: 112, duration: 1.05, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 84%" } }),
    });
  }
}

/* --------------------------------------------------------------------- agents */
function agents(followScroll: boolean) {
  const section = one(".agents");
  const rows = all(".acc", section);
  const show = (i: number) => {
    state.agent = i;
    rows.forEach((r, n) => {
      r.toggleAttribute("data-open", n === i);
      r.querySelector("button")!.setAttribute("aria-expanded", String(n === i));
    });
  };
  const track = followScroll
    ? ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (s) => {
          const i = Math.min(rows.length - 1, Math.floor(s.progress * rows.length));
          if (i !== state.agent) show(i);
        },
      })
    : null;
  const abort = new AbortController();
  rows.forEach((r, i) =>
    r.querySelector("button")!.addEventListener(
      "click",
      () => {
        show(i);
        // Keep the scroll position and the open row in agreement.
        if (track) window.scrollTo({ top: track.start + ((i + 0.5) / rows.length) * (track.end - track.start), behavior: "instant" });
      },
      { signal: abort.signal },
    ),
  );
  return () => abort.abort();
}

export function initMotion() {
  const root = document.documentElement;
  const mm = gsap.matchMedia();
  mm.add({ still: "(prefers-reduced-motion: reduce)", pinned: PINNED, any: "all" }, (ctx) => {
    const { still, pinned } = ctx.conditions as { still: boolean; pinned: boolean };
    root.classList.toggle("still", still);
    root.classList.toggle("motion", !still);
    state.moving = !still && root.dataset.paused === undefined;
    // Created in page order, so ScrollTrigger refreshes them in page order.
    if (!still) {
      hero();
      words();
      orbit();
    }
    const stopAgents = agents(pinned && !still);
    if (!still) headings();
    trackStations(still);
    return stopAgents;
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

/** Eases the scene from one sky to the other. */
export function tweenDay(to: number) {
  gsap.to(state, { day: to, duration: state.moving ? 1.1 : 0, ease: "power2.inOut", overwrite: true });
}

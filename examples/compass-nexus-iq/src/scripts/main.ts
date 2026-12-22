import { initGlass } from "./glass";
import { initMotion, tweenDay } from "./motion";
import { state } from "./state";

const root = document.documentElement;
const store = {
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* Private windows may refuse storage; the choice then lasts for this visit. */
    }
  },
};

root.dataset.ready = "";
initGlass();
initMotion();

/* ------------------------------------------------------------------------ sky */
const sky = document.querySelector<HTMLButtonElement>("[data-sky-switch]")!;
const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
function applySky(name: "day" | "night") {
  root.dataset.sky = name;
  sky.setAttribute("aria-checked", String(name === "night"));
  themeColor.content = name === "night" ? "#081539" : "#ffffff";
}
applySky(root.dataset.sky === "night" ? "night" : "day");
sky.addEventListener("click", () => {
  const next = root.dataset.sky === "night" ? "day" : "night";
  applySky(next);
  tweenDay(next === "day" ? 1 : 0);
  store.set("cniq-sky", next);
});

/* ---------------------------------------------------------------------- pause */
const pause = document.querySelector<HTMLButtonElement>("[data-motion-toggle]")!;
if (matchMedia("(prefers-reduced-motion: reduce)").matches) pause.hidden = true;
pause.addEventListener("click", () => {
  const paused = root.dataset.paused === undefined;
  if (paused) root.dataset.paused = "";
  else delete root.dataset.paused;
  state.moving = !paused;
  pause.setAttribute("aria-pressed", String(paused));
});

/* ----------------------------------------------------------------------- menu */
const menu = document.getElementById("menu")!;
menu.addEventListener("click", (e) => {
  if ((e.target as Element).closest("a")) menu.hidePopover();
});

/* ---------------------------------------------------------------------- cards */
document.querySelectorAll<HTMLElement>("[data-card]").forEach((card, i) => {
  const on = () => {
    state.card = i;
    card.dataset.lit = "";
  };
  const off = () => {
    if (state.card === i) state.card = -1;
    delete card.dataset.lit;
  };
  card.addEventListener("pointerenter", on);
  card.addEventListener("pointerleave", off);
});

/* ----------------------------------------------------------------- copy email */
const copy = document.querySelector<HTMLButtonElement>("[data-copy]")!;
const copyLabel = copy.querySelector<HTMLElement>("[data-copy-label]")!;
const copyStatus = document.querySelector<HTMLElement>("[data-copy-status]")!;
let copyTimer = 0;
copy.addEventListener("click", async () => {
  const address = copy.dataset.copy!;
  let said = "Address copied";
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    said = "Select and copy the address";
    getSelection()?.selectAllChildren(copyLabel);
  }
  copyStatus.textContent = said;
  if (said !== "Address copied") return;
  copyLabel.textContent = said;
  clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => (copyLabel.textContent = address), 1800);
});

/* ---------------------------------------------------------------------- scene */
addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "mouse") return;
    state.pointer.x = (e.clientX / innerWidth) * 2 - 1;
    state.pointer.y = (e.clientY / innerHeight) * 2 - 1;
  },
  { passive: true },
);

async function startScene() {
  const canvas = document.getElementById("space") as HTMLCanvasElement;
  try {
    const [{ createWorld }] = await Promise.all([import("./scene/world"), document.fonts.ready]);
    const world = createWorld(canvas, getComputedStyle(document.body).fontFamily);
    world.start();
    root.classList.add("scene-on");
    new ResizeObserver(() => world.resize()).observe(canvas);
    document.addEventListener("visibilitychange", () => (document.hidden ? world.stop() : world.start()));
    canvas.addEventListener("webglcontextlost", () => (world.stop(), root.classList.remove("scene-on")));
    canvas.addEventListener("webglcontextrestored", () => (world.start(), root.classList.add("scene-on")));
  } catch (error) {
    // No WebGL: every word is in the page already, so only the picture is lost.
    console.warn("3D scene unavailable:", error);
    canvas.remove();
  }
}
if ("requestIdleCallback" in window) requestIdleCallback(() => void startScene(), { timeout: 600 });
else setTimeout(() => void startScene(), 120);

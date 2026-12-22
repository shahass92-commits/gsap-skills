/** Shared between the GSAP side (writes) and the three.js side (reads). */
export const STATIONS = [
  "hero",
  "words",
  "orbit",
  "ai-agents",
  "saas",
  "mobile",
  "immersive",
  "more",
  "contact",
] as const;
export type Station = (typeof STATIONS)[number];

export const state = {
  /** 0 to STATIONS.length - 1; a whole number means that station fills the view. */
  progress: 0,
  /** 0 to 1 through each station's own scroll length. */
  local: Object.fromEntries(STATIONS.map((s) => [s, 0])) as Record<Station, number>,
  /** How many screens each station scrolls past once it has filled the view. */
  travel: Object.fromEntries(STATIONS.map((s) => [s, 0])) as Record<Station, number>,
  /** Which of the four agent patterns is showing. */
  agent: 0,
  /** Index of the lit card in the shared scene, or -1. */
  card: -1,
  /** 0 is night, 1 is day. Tweened by the sky switch. */
  day: document.documentElement.dataset.sky === "night" ? 0 : 1,
  pointer: { x: 0, y: 0 },
  /** False when the visitor pauses motion or asks for reduced motion. */
  moving: true,
};

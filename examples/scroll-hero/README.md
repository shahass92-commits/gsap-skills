# Scroll hero

A pinned, scroll-scrubbed hero section in three chapters: a sphere of points gathers into a compass, the needle locks onto a bearing, the mark docks into the header logo, and the points pour into a wave under a call to action.

One HTML file, no build step. GSAP 3.15.0 loads from jsDelivr with integrity hashes.

```bash
npx serve examples/scroll-hero
```

## What it shows

| Technique | Where in `index.html` | Skill |
|-----------|-----------------------|-------|
| One timeline with `pin`, `scrub` and label snapping | `fullMotion()` | `gsap-scrolltrigger`, `gsap-timeline` |
| Masked letter reveals and blurred-in words (`SplitText`) | `fullMotion()` | `gsap-plugins` |
| Scrambled eyebrow and hint text (`ScrambleTextPlugin`) | `setChapter()` | `gsap-plugins` |
| Chapter links (`ScrollToPlugin`) | `go()` | `gsap-plugins` |
| Rolling counters with `gsap.quickSetter()` | `odometer()` | `gsap-performance` |
| Magnetic buttons with `gsap.quickTo()` | "controls" block | `gsap-performance` |
| Reduced-motion version with `gsap.matchMedia()` | `boot()`, `stillMotion()` | `gsap-core` |

## Worth copying

- **Animate a plain object, render in the ticker.** ScrollTrigger tweens `state`; one `gsap.ticker` callback draws from it. Up to 48,000 points are positioned in a vertex shader, so scrolling only changes uniforms.
- **`snap.inertia: false`.** With velocity projection on, a fast swipe can skip the middle chapter.
- **Intro and scroll never share a target.** The load intro animates letters; the scroll timeline moves whole words.
- **Chapters that share a spot use `fromTo()`**, so they scrub the same in both directions.

## Customizing

- **Copy and links:** edit the three `<article class="chapter">` blocks.
- **Colours:** the custom properties on `:root` (dark) and `:root[data-mode="light"]`, plus `THEMES` in the script for the canvases.
- **Logo:** replace the path in both `#mark` and `.fallback`, then set `BEARING` to the direction it points.
- **Scroll length:** `end` in the ScrollTrigger config (three viewport heights).

## Fallbacks

- GSAP fails to load: the three chapters stack as ordinary, readable content.
- No WebGL: a static SVG mark takes the place of the point field.
- Reduced motion: three still scenes, ambient motion paused.

## License

The code is covered by the repository's MIT license. The Compass Nexus iQ name, logo and marketing copy belong to their owner and are **not** covered by it; replace them before reusing the page.

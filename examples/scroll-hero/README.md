# Scroll hero

A pinned, scroll-scrubbed hero section in three chapters: a sphere of points gathers into a compass, the needle locks onto a bearing on a drawn compass rose, the mark docks into the header logo, and the points pour into a wave under a call to action.

DM Sans sets the text. Instrument Serif italic sets the second line of each headline. Both load from Google Fonts.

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
| A pointer compass that turns the short way, with `gsap.quickTo()` rotation | "controls" block | `gsap-utils`, `gsap-performance` |
| Reduced-motion version with `gsap.matchMedia()` | `boot()`, `stillMotion()` | `gsap-core` |

## Worth copying

- **Animate a plain object, render in the ticker.** ScrollTrigger tweens `state`; one `gsap.ticker` callback draws from it. Up to 48,000 points are positioned in a vertex shader, so scrolling only changes uniforms.
- **`snap.inertia: false`.** With velocity projection on, a fast swipe can skip the middle chapter.
- **Intro and scroll never share a target.** The load intro animates letters; the scroll timeline moves whole words.
- **Chapters that share a spot use `fromTo()`**, so they scrub the same in both directions.
- **One set of colour tokens.** The OKLCH custom properties style the page, and `readTheme()` turns the same tokens into RGB for the two canvases.
- **The dial and the readouts share their values.** The sweep turns with the "scanning" number and the marker follows the needle's heading.

## Customizing

- **Copy and links:** edit the three `<article class="chapter">` blocks.
- **Numbers:** `COUNTS` in the script. Each readout's label and screen-reader text sit beside it in the markup, so change them together. The copy says 5 vehicle documents, 9 checks before billing and 1 record per trip: match these to your own process before you publish.
- **Colours:** the custom properties on `:root` (dark) and `:root[data-mode="light"]`. `readTheme()` picks which token each canvas layer uses.
- **Location line:** the `.coords` paragraph.
- **Logo:** replace the path in both `#mark` and `.fallback`, then set `BEARING` to the direction it points. The readout's screen-reader text and the `ENE · locked` label name that bearing too.
- **Scroll length:** `end` in the ScrollTrigger config (three viewport heights).

## Fallbacks

- GSAP fails to load: the three chapters stack as ordinary, readable content.
- No WebGL: a static SVG mark takes the place of the point field.
- Reduced motion: three still scenes, ambient motion paused, no pointer compass.

## License

The code is covered by the repository's MIT license. The Compass Nexus iQ name, logo and marketing copy belong to their owner and are **not** covered by it; replace them before reusing the page.

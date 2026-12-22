/**
 * Two things CSS cannot do alone:
 * - cut the hole in the viewport rim, with rounded inner corners;
 * - bend what is behind the navigation bar, as a thick glass edge would.
 */
function cutRim() {
  const rim = document.querySelector<HTMLElement>("[data-frame-rim]");
  if (!rim) return;
  const css = getComputedStyle(document.documentElement);
  const cut = () => {
    const w = rim.parentElement!.clientWidth;
    const h = rim.parentElement!.clientHeight;
    const t = parseFloat(css.getPropertyValue("--rim"));
    const r = parseFloat(css.getPropertyValue("--rim-r"));
    const [x, y, X, Y] = [t, t, w - t, h - t];
    rim.style.clipPath =
      `path(evenodd, "M0 0H${w}V${h}H0Z M${x + r} ${y}H${X - r}A${r} ${r} 0 0 1 ${X} ${y + r}V${Y - r}A${r} ${r} 0 0 1 ${X - r} ${Y}` +
      `H${x + r}A${r} ${r} 0 0 1 ${x} ${Y - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z")`;
    rim.classList.add("cut");
  };
  new ResizeObserver(cut).observe(rim.parentElement!);
}

/** Only Chromium runs SVG filters on a backdrop; elsewhere the plain blur stays. */
function bendNav() {
  const nav = document.querySelector<HTMLElement>("[data-lens]");
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  if (!nav || !brands?.some((b) => b.brand === "Chromium")) return;
  if (matchMedia("(prefers-reduced-transparency: reduce)").matches) return;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0";
  svg.innerHTML =
    '<filter id="lens" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feImage result="map" preserveAspectRatio="none" x="0" y="0"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="map" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter>';
  document.body.append(svg);
  const image = svg.querySelector("feImage")!;

  const draw = () => {
    const w = nav.offsetWidth;
    const h = nav.offsetHeight;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const px = ctx.createImageData(w, h);
    const r = h / 2;
    const bevel = 17;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        // Signed distance to a pill, and the direction out of it.
        const cx = Math.min(w - r, Math.max(r, x));
        const dx = x - cx;
        const dy = y - r;
        const len = Math.hypot(dx, dy) || 1;
        const m = Math.max(0, 1 - (r - len) / bevel) ** 2.2;
        const i = (y * w + x) * 4;
        px.data[i] = 128 - (dx / len) * m * 127;
        px.data[i + 1] = 128 - (dy / len) * m * 127;
        px.data[i + 2] = 128;
        px.data[i + 3] = 255;
      }
    ctx.putImageData(px, 0, 0);
    image.setAttribute("href", c.toDataURL());
    image.setAttribute("width", String(w));
    image.setAttribute("height", String(h));
    nav.style.backdropFilter = "url(#lens) blur(7px) saturate(1.7)";
  };
  let wait = 0;
  new ResizeObserver(() => {
    clearTimeout(wait);
    wait = window.setTimeout(draw, 120);
  }).observe(nav);
}

export function initGlass() {
  cutRim();
  bendNav();
}

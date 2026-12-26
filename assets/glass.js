/* Kai Glass: theme button, and edge refraction for elements marked data-lens. */
(() => {
  const root = document.documentElement;
  const btn = document.getElementById("theme");
  if (btn) {
    const meta = document.querySelector('meta[name="theme-color"]');
    const label = () => { const light = root.dataset.theme === "light"; btn.setAttribute("aria-label", light ? "Switch to dark" : "Switch to light"); if (meta) meta.content = light ? "#e9ebf1" : "#07080d"; };
    label();
    btn.addEventListener("click", () => {
      const light = root.dataset.theme !== "light";
      if (light) root.dataset.theme = "light"; else delete root.dataset.theme;
      try { localStorage.setItem("site-theme", light ? "light" : "dark"); } catch (e) { /* storage blocked */ }
      label();
    });
  }

  // Refraction. Only Chromium runs an SVG filter inside backdrop-filter; other browsers keep the plain frosted glass from the stylesheet.
  const chromium = !!(navigator.userAgentData && navigator.userAgentData.brands.some((b) => b.brand === "Chromium"));
  const plain = window.matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more)").matches;
  if (!chromium || plain || !window.ResizeObserver) return;
  const NS = "http://www.w3.org/2000/svg", BEZEL = 16, BEND = 44;
  const defs = document.createElementNS(NS, "svg");
  defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.setAttribute("aria-hidden", "true");
  defs.style.position = "absolute";
  document.body.appendChild(defs);

  // A picture whose red and green say how far each pixel is bent: nothing in the middle, more towards the rim.
  function bendMap(w, h, r) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      let nx = 0, ny = 0, edge;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); edge = r - l; nx = qx / l; ny = qy / l; }
      else if (qx > qy) { edge = r - qx; nx = 1; } else { edge = r - qy; ny = 1; }
      const t = Math.min(1, Math.max(0, 1 - edge / BEZEL)), m = t * t, i = (y * w + x) * 4;
      d[i] = 128 - Math.sign(px) * nx * m * 127; d[i + 1] = 128 - Math.sign(py) * ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  document.querySelectorAll("[data-lens]").forEach((el, k) => {
    const id = "lens" + k, f = document.createElementNS(NS, "filter");
    f.id = id; f.setAttribute("color-interpolation-filters", "sRGB"); f.setAttribute("filterUnits", "userSpaceOnUse"); f.setAttribute("primitiveUnits", "userSpaceOnUse");
    defs.appendChild(f);
    let last = "";
    new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      if (!w || !h || last === w + "x" + h) return;
      last = w + "x" + h;
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
      [["x", 0], ["y", 0], ["width", w], ["height", h]].forEach(([a, v]) => f.setAttribute(a, v));
      f.innerHTML = `<feImage href="${bendMap(w, h, r)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${BEND}" xChannelSelector="R" yChannelSelector="G"/>`;
      el.style.backdropFilter = `blur(7px) url(#${id}) saturate(180%)`;
    }).observe(el);
  });
})();

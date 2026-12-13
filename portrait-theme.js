// Dependency-free portrait themes for a light portfolio page. RGB channels are sRGB bytes.
(function (root) {
  "use strict";

  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const gray = value => [value, value, value];
  const hex = rgb => "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  const span = rgb => Math.max(...rgb) - Math.min(...rgb);
  const mean = rgb => (rgb[0] + rgb[1] + rgb[2]) / 3;
  const hueVector = rgb => rgb.map(v => (v - mean(rgb)) / Math.max(1, span(rgb)));

  // https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
  function luminance(rgb) {
    const [r, g, b] = rgb.map(v => v / 255).map(
      v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  function analyzePixels(rgba) {
    if (!rgba || !rgba.length || rgba.length % 4) throw new TypeError("Expected RGBA pixels");
    // A coarse histogram keeps adjacent shades together. Ignore transparent margins.
    const bins = new Map();
    for (let i = 0; i < rgba.length; i += 4) {
      const weight = rgba[i + 3] / 255;
      if (weight < 0.1) continue;
      const key = (rgba[i] >> 5) * 64 + (rgba[i + 1] >> 5) * 8 + (rgba[i + 2] >> 5);
      if (!bins.has(key)) bins.set(key, { count: 0, sum: [0, 0, 0] });
      const bin = bins.get(key);
      bin.count += weight;
      for (let j = 0; j < 3; j++) bin.sum[j] += rgba[i + j] * weight;
    }
    if (!bins.size) throw new RangeError("No visible pixels");
    const samples = Array.from(bins.values(), ({ count, sum }) => {
      const rgb = sum.map(v => Math.round(v / count));
      return { rgb, weight: Math.sqrt(count), light: mean(rgb), color: span(rgb) };
    });
    const pick = score => samples.reduce((a, b) => score(b) > score(a) ? b : a).rgb;
    // Reward hue families present across many shades, so a tiny saturated badge
    // cannot overpower a jacket or a large area of sky.
    const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    for (const sample of samples) {
      sample.hue = hueVector(sample.rgb);
      sample.mass = sample.weight ** 2 * Math.min(sample.color, 110);
    }
    for (const sample of samples) {
      const family = samples.reduce((sum, other) =>
        sum + other.mass * Math.max(0, 1 - distance(sample.hue, other.hue) * 2), 0);
      sample.score = Math.sqrt(family) * sample.weight * Math.min(sample.color, 140);
    }
    const primary = pick(s => s.score);
    const direction = hueVector(primary);
    const secondary = pick(s => s.score * distance(s.hue, direction) ** 3);
    const shadow = pick(s => s.weight * (1 + Math.min(s.color, 50) / 18) * (1 - s.light / 255) ** 4);
    const neutral = span(primary) < 12;

    // Sunlit foliage can look almost yellow on film. Prefer a substantial
    // yellow-green patch, then narrow the hue to the portfolio's lime range.
    function leafScore({ rgb: [r, g, b], weight, light }) {
      const green = g - b;
      if (green < 12 || r < b || r > g + green * 0.18) return 0;
      const match = 1 - Math.abs((r - b) / green - 0.65);
      return weight * Math.min(green, 70) * match * Math.min(light / 160, 1);
    }
    const leaf = samples.reduce((a, b) => leafScore(b) > leafScore(a) ? b : a);
    const hasLeaf = leafScore(leaf) > 0;
    const [r, g, b] = leaf.rgb;
    const lime = hasLeaf ? [58 + 14 * (r - b) / (g - b), 100, 0] : [66, 100, 0];
    const light = hasLeaf ? leaf.light : mean(primary);

    // Keep the source swatches distinct from the tones used in the UI.
    // Start with the dominant bin and the hues behind the theme, then fill
    // remaining slots with common shades far from those already represented.
    const swatches = [pick(s => s.weight)];
    const separation = rgb => Math.min(...swatches.map(c => distance(rgb, c)));
    const anchors = [primary, secondary, shadow];
    if (hasLeaf) anchors.push(leaf.rgb);
    for (const rgb of anchors) {
      if (separation(rgb) >= 24) swatches.push(rgb);
    }
    while (swatches.length < 6) {
      const next = pick(s => s.weight * Math.max(0, separation(s.rgb) - 24));
      if (separation(next) <= 24) break;
      swatches.push(next);
    }

    // Preserve each sampled hue but set separate tonal ranges for type and decoration.
    function tone(rgb, light, chroma) {
      const strength = neutral ? 0 : chroma * Math.min(1, span(rgb) / 22);
      return hueVector(rgb).map(v => Math.round(Math.max(0, Math.min(255, light + v * strength))));
    }
    // The unprinted paper stays white. Keep photo hues in ink and markers.
    const paper = gray(255);
    function textColor(rgb, minimum) {
      for (let i = 0; i <= 100; i++) {
        const candidate = mix(rgb, gray(0), i / 100);
        if (contrast(paper, candidate) >= minimum) return hex(candidate);
      }
      return "#000000";
    }
    const theme = {
      paper: hex(paper),
      ink: textColor(tone(shadow, 50, 8), 7),
      body: textColor(tone(shadow, 72, 9), 7),
      link: textColor(tone(secondary, 85, 62), 4.5),
      accent: textColor(tone(lime, 76, 59), 4.5),
      tint: hex(neutral ? gray(194) : tone(lime, 167 + light / 20, 123))
    };
    return { theme, swatches: swatches.sort((a, b) => luminance(b) - luminance(a)).map(hex) };
  }

  function analyzeImage(image) {
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Portrait is not ready");
    const canvas = image.ownerDocument.createElement("canvas");
    canvas.width = canvas.height = 88;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return analyzePixels(context.getImageData(0, 0, canvas.width, canvas.height).data);
  }

  const fromPixels = rgba => analyzePixels(rgba).theme;
  const fromImage = image => analyzeImage(image).theme;

  // One listener covers a cached image and subsequent changes to src or srcset.
  // On load/CORS failure leave the previous palette (or the page CSS defaults) intact.
  function connect(image, scope, onChange = () => {}, onError = () => {}) {
    function update() {
      let result;
      try {
        result = analyzeImage(image);
      } catch (error) {
        onError(error);
        return;
      }
      for (const [role, value] of Object.entries(result.theme)) {
        scope.style.setProperty("--portrait-" + role, value);
      }
      onChange(result.theme, result.swatches);
    }
    image.addEventListener("load", update);
    image.addEventListener("error", onError);
    if (image.complete && image.naturalWidth) update();
    return () => {
      image.removeEventListener("load", update);
      image.removeEventListener("error", onError);
    };
  }

  // Handle sites that replace the whole portrait (e.g. a new profile component).
  function watch(scope, onChange, onError) {
    let portrait = null, disconnect;
    function sync() {
      const next = scope.querySelector("img[data-portrait]");
      if (next === portrait) return;
      if (disconnect) disconnect();
      portrait = next;
      disconnect = portrait && connect(portrait, scope, onChange, onError);
    }
    const observer = new scope.ownerDocument.defaultView.MutationObserver(sync);
    observer.observe(scope, { childList: true, subtree: true, attributeFilter: ["data-portrait"] });
    sync();
    return () => {
      observer.disconnect();
      if (disconnect) disconnect();
    };
  }

  const api = { fromPixels, fromImage, analyzePixels, analyzeImage, connect, watch, contrast };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PortraitTheme = api;
})(globalThis);

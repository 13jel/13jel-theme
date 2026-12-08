/**
 * <jel-recolor>
 * Färglägg mönstret själv. Varje pixel kopplas till närmaste palettfärg
 * och förskjuts sedan med skillnaden mellan gammal och ny färg, så att
 * kantutjämning, skuggning och textur följer med.
 */

/* ---------- Färghjälpare ---------- */

const hexToRgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHex = ([r, g, b]) =>
  '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

function rgbToHsl([r, g, b]) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s, l];
}

function hslToRgb([h, s, l]) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

const rotateHue = (hex, degrees) => {
  const [h, s, l] = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb([(h + degrees + 360) % 360, s, l]));
};

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

/* ---------- Komponent ---------- */

class JelRecolor extends HTMLElement {
  async connectedCallback() {
    this.original = JSON.parse(this.querySelector('[data-palette]').textContent);
    this.current = [...this.original];

    this.stage = this.querySelector('[data-stage]');
    this.status = this.querySelector('[data-status]');
    this.inputs = [...this.querySelectorAll('[data-color-index]')];
    this.scale = this.querySelector('[data-scale]');
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    try {
      await this.load(this.dataset.image);
    } catch (error) {
      console.error(error);
      this.status.textContent = 'Förhandsvisningen kunde inte laddas i den här webbläsaren.';
      this.classList.add('is-failed');
      return;
    }

    this.inputs.forEach((input) => {
      input.addEventListener('input', () => {
        this.current[Number(input.dataset.colorIndex)] = input.value.toUpperCase();
        this.syncLabels();
        this.schedule();
      });
    });

    this.scale?.addEventListener('input', () => {
      this.stage.style.setProperty('--tile-size', `${this.scale.value}px`);
    });

    this.querySelector('[data-reset]')?.addEventListener('click', () => this.setColors(this.original));

    this.querySelector('[data-shuffle]')?.addEventListener('click', () => {
      const degrees = 40 + Math.random() * 280;
      this.setColors(this.original.map((hex) => rotateHue(hex, degrees)));
    });

    this.querySelector('[data-copy]')?.addEventListener('click', async () => {
      const text = this.current.join(', ');
      try {
        await navigator.clipboard.writeText(text);
        this.status.textContent = `Kopierat: ${text}`;
      } catch {
        this.status.textContent = text;
      }
    });

    this.classList.add('is-ready');
    this.render();
  }

  /**
   * Läser bilden och kopplar varje pixel till närmaste palettfärg (en gång).
   */
  async load(src) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = src;
    await image.decode();

    this.canvas.width = image.naturalWidth;
    this.canvas.height = image.naturalHeight;
    this.ctx.drawImage(image, 0, 0);

    // Kastar SecurityError om bilden saknar CORS – fångas i connectedCallback
    this.source = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    this.output = this.ctx.createImageData(this.source);

    const paletteRgb = this.original.map(hexToRgb);
    const data = this.source.data;
    this.assignment = new Uint8Array(data.length / 4);

    for (let p = 0, i = 0; i < data.length; i += 4, p++) {
      let best = 0;
      let bestDistance = Infinity;

      for (let k = 0; k < paletteRgb.length; k++) {
        const [r, g, b] = paletteRgb[k];
        const d = (data[i] - r) ** 2 + (data[i + 1] - g) ** 2 + (data[i + 2] - b) ** 2;
        if (d < bestDistance) {
          bestDistance = d;
          best = k;
        }
      }

      this.assignment[p] = best;
    }
  }

  setColors(colors) {
    this.current = [...colors];
    this.inputs.forEach((input, index) => {
      input.value = this.current[index].toLowerCase();
    });
    this.syncLabels();
    this.render();
  }

  syncLabels() {
    this.inputs.forEach((input, index) => {
      const label = this.querySelector(`[data-color-label="${index}"]`);
      if (label) label.textContent = this.current[index];
    });
    this.toggleAttribute('data-changed', this.current.some((hex, i) => hex !== this.original[i]));
  }

  schedule() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.render();
    });
  }

  /**
   * Förskjuter varje pixel med skillnaden mellan gammal och ny palettfärg.
   */
  render() {
    const deltas = this.current.map((hex, index) => {
      const next = hexToRgb(hex);
      const previous = hexToRgb(this.original[index]);
      return [next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]];
    });

    const src = this.source.data;
    const out = this.output.data;

    for (let p = 0, i = 0; i < src.length; i += 4, p++) {
      const [dr, dg, db] = deltas[this.assignment[p]];
      out[i] = clamp(src[i] + dr);
      out[i + 1] = clamp(src[i + 1] + dg);
      out[i + 2] = clamp(src[i + 2] + db);
      out[i + 3] = src[i + 3];
    }

    this.ctx.putImageData(this.output, 0, 0);
    this.stage.style.backgroundImage = `url(${this.canvas.toDataURL('image/png')})`;
  }
}

if (!customElements.get('jel-recolor')) {
  customElements.define('jel-recolor', JelRecolor);
}
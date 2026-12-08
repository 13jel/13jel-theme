/**
 * <jel-color-search>
 * Hittar mönster vars palett innehåller en färg nära den valda.
 * Jämförelsen görs i CIELAB (ΔE 1976), som motsvarar hur vi uppfattar färgskillnad.
 */

/* ---------- Färgmatematik ---------- */

const HEX_PATTERN = /^#?([0-9a-f]{6})$/i;

function normalizeHex(value) {
  const match = String(value).trim().match(HEX_PATTERN);
  return match ? `#${match[1].toUpperCase()}` : null;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToLab([r, g, b]) {
  // sRGB → linjärt RGB
  const lin = (c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)];

  // Linjärt RGB → XYZ (D65), normaliserat mot vitpunkten
  const x = (lr * 0.4124 + lg * 0.3576 + lb * 0.1805) / 0.95047;
  const y = (lr * 0.2126 + lg * 0.7152 + lb * 0.0722) / 1.0;
  const z = (lr * 0.0193 + lg * 0.1192 + lb * 0.9505) / 1.08883;

  // XYZ → Lab
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

/* ---------- Komponent ---------- */

class JelColorSearch extends HTMLElement {
  connectedCallback() {
    this.limit = Number(this.dataset.limit) || 8;
    this.colorInput = this.querySelector("[data-color-input]");
    this.hexInput = this.querySelector("[data-hex-input]");
    this.results = this.querySelector("[data-results]");
    this.status = this.querySelector("[data-status]");
    this.eyedropperButton = this.querySelector("[data-eyedropper]");

    // Mönsterdata från Liquid, med Lab-värden beräknade en gång
    const raw = JSON.parse(this.querySelector("[data-patterns]").textContent);
    this.patterns = raw
      .filter((pattern) => pattern.palette.length)
      .map((pattern) => ({
        ...pattern,
        labs: pattern.palette.map((hex) => rgbToLab(hexToRgb(hex))),
      }));

    this.colorInput.addEventListener("input", () =>
      this.setColor(this.colorInput.value),
    );

    this.hexInput.addEventListener("input", () => {
      const hex = normalizeHex(this.hexInput.value);
      this.hexInput.setAttribute("aria-invalid", String(!hex));
      if (hex) this.setColor(hex, { fromText: true });
    });

    this.querySelectorAll("[data-preset]").forEach((button) => {
      button.addEventListener("click", () =>
        this.setColor(button.dataset.preset),
      );
    });

    // Pipetten finns bara i vissa webbläsare (Chrome, Edge)
    if ("EyeDropper" in window) {
      this.eyedropperButton.hidden = false;
      this.eyedropperButton.addEventListener("click", async () => {
        try {
          const result = await new window.EyeDropper().open();
          this.setColor(result.sRGBHex);
        } catch {
          // Användaren avbröt
        }
      });
    }

    const fromUrl = normalizeHex(
      new URLSearchParams(location.search).get("hex") ?? "",
    );
    this.setColor(fromUrl ?? this.colorInput.value);
  }

  setColor(value, { fromText = false } = {}) {
    const hex = normalizeHex(value);
    if (!hex) return;

    this.colorInput.value = hex.toLowerCase();
    if (!fromText) this.hexInput.value = hex;
    this.hexInput.setAttribute("aria-invalid", "false");

    const url = new URL(location.href);
    url.searchParams.set("hex", hex.slice(1));
    history.replaceState(null, "", url);

    this.search(hex);
  }

  search(hex) {
    if (!this.patterns.length) {
      this.status.textContent = "Inga mönster har en färgpalett än.";
      this.results.innerHTML = "";
      return;
    }

    const target = rgbToLab(hexToRgb(hex));

    const ranked = this.patterns
      .map((pattern) => {
        let best = Infinity;
        let matchIndex = 0;

        pattern.labs.forEach((lab, index) => {
          // Dominanta färger (först i paletten) väger lite tyngre
          const score = deltaE(target, lab) + index * 3;
          if (score < best) {
            best = score;
            matchIndex = index;
          }
        });

        return { pattern, score: best, matchIndex };
      })
      .sort((a, b) => a.score - b.score)
      .slice(0, this.limit);

    this.status.innerHTML = `Mönster som bäst matchar <strong>${hex}</strong>`;
    this.results.innerHTML = ranked
      .map((result) => this.renderCard(result))
      .join("");
  }

  renderCard({ pattern, score, matchIndex }) {
    const match = Math.max(0, Math.round(100 - score));
    const image = pattern.image
      ? `<img src="${escapeHtml(pattern.image)}" alt="${escapeHtml(pattern.title)}" loading="lazy">`
      : "";
    const swatches = pattern.palette
      .map(
        (hex, index) =>
          `<span class="jel-swatches__color${index === matchIndex ? " is-match" : ""}" style="background: ${escapeHtml(hex)};" title="${escapeHtml(hex)}"></span>`,
      )
      .join("");

    return `
      <li>
        <a href="${escapeHtml(pattern.url)}" class="jel-product-card">
          <div class="jel-product-card__image">${image}</div>
          <div class="jel-product-card__info">
            <h3>${escapeHtml(pattern.title)}</h3>
            <p class="jel-product-card__price">${pattern.priceVaries ? "Från " : ""}${escapeHtml(pattern.price)}</p>
            <span class="jel-swatches">${swatches}</span>
            <br>
            <span class="jel-color-search__match">${match} % match</span>
          </div>
        </a>
      </li>`;
  }
}

if (!customElements.get("jel-color-search")) {
  customElements.define("jel-color-search", JelColorSearch);
}

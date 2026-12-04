/**
 * <jel-pattern-preview>
 * Förhandsvisning av ett sömlöst mönster på olika ytor,
 * med reglage för storleken på mönsterrutan.
 */
class JelPatternPreview extends HTMLElement {
  connectedCallback() {
    this.stage = this.querySelector("[data-stage]");
    this.scaleInput = this.querySelector("[data-scale-input]");
    this.scaleOutput = this.querySelector("[data-scale-output]");
    this.surfaceButtons = this.querySelectorAll(
      "[data-surface]:not([data-stage])",
    );

    if (!this.stage) return;

    this.scaleInput?.addEventListener("input", () =>
      this.setScale(this.scaleInput.value),
    );

    this.surfaceButtons.forEach((button) => {
      button.addEventListener("click", () =>
        this.setSurface(button.dataset.surface),
      );
    });
  }

  setScale(value) {
    this.stage.style.setProperty("--tile-size", `${value}px`);
    if (this.scaleOutput) this.scaleOutput.textContent = `${value} px`;
  }

  setSurface(surface) {
    this.stage.dataset.surface = surface;

    this.surfaceButtons.forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.surface === surface),
      );
    });
  }
}

if (!customElements.get("jel-pattern-preview")) {
  customElements.define("jel-pattern-preview", JelPatternPreview);
}

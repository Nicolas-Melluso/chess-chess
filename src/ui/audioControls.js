import { icon } from "./icons.js";

export function renderAudioControl(settings = {}) {
  const muted = Boolean(settings.muted);
  const volume = Math.round(Math.max(0, Math.min(1, Number(settings.volume ?? 0.42))) * 100);
  const label = muted ? "Activar sonido" : "Silenciar sonido";

  return `
    <div class="audio-control" aria-label="Audio">
      <button
        class="audio-toggle"
        data-audio-toggle="true"
        type="button"
        title="${label}"
        aria-label="${label}"
        aria-pressed="${muted ? "false" : "true"}"
      >
        ${icon(muted ? "muted" : "volume")}
      </button>
      <label class="audio-volume">
        <span>Volumen</span>
        <input
          data-audio-volume="true"
          type="range"
          min="0"
          max="100"
          value="${volume}"
          aria-label="Volumen de sonido"
          ${muted ? "disabled" : ""}
        />
      </label>
    </div>
  `;
}

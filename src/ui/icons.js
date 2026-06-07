const ICONS = {
  rotateCW: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 11a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v7h-7" />
    </svg>
  `,
  rotateCCW: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 11a8 8 0 1 0 2.34-5.66" />
      <path d="M4 4v7h7" />
    </svg>
  `,
  flipH: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v18" />
      <path d="m5 8 5 4-5 4V8Z" />
      <path d="m19 8-5 4 5 4V8Z" />
    </svg>
  `,
  flipV: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 12h18" />
      <path d="m8 5 4 5 4-5H8Z" />
      <path d="m8 19 4-5 4 5H8Z" />
    </svg>
  `,
  new: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 4h10l4 4v12H5z" />
      <path d="M15 4v5h5" />
      <path d="M9 14h6" />
      <path d="M12 11v6" />
    </svg>
  `,
  reset: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7v6h6" />
      <path d="M20 17a8 8 0 0 1-13.66-5.66L4 13" />
    </svg>
  `,
  undo: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10a6 6 0 1 1 0 12h-2" />
    </svg>
  `,
  play: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  `,
  settings: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
      <path d="M12 2v3" />
      <path d="M12 19v3" />
      <path d="m4.93 4.93 2.12 2.12" />
      <path d="m16.95 16.95 2.12 2.12" />
      <path d="M2 12h3" />
      <path d="M19 12h3" />
      <path d="m4.93 19.07 2.12-2.12" />
      <path d="m16.95 7.05 2.12-2.12" />
    </svg>
  `,
  shuffle: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16 3h5v5" />
      <path d="M4 20 21 3" />
      <path d="M21 16v5h-5" />
      <path d="m15 15 6 6" />
      <path d="m4 4 5 5" />
    </svg>
  `,
  trophy: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M5 5H3v3a4 4 0 0 0 4 4" />
      <path d="M19 5h2v3a4 4 0 0 1-4 4" />
    </svg>
  `,
  clock: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />
      <path d="M12 7v5l3 2" />
    </svg>
  `,
  calendar: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 4h14v17H5z" />
      <path d="M8 2v5" />
      <path d="M16 2v5" />
      <path d="M5 9h14" />
    </svg>
  `,
  map: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
      <path d="M9 3v15" />
      <path d="M15 6v15" />
    </svg>
  `,
  story: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 4h11a3 3 0 0 1 3 3v15H8a3 3 0 0 0-3-3V4Z" />
      <path d="M8 8h8" />
      <path d="M8 12h6" />
    </svg>
  `,
  duel: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 19 7-7" />
      <path d="m12 12 7 7" />
      <path d="M4 4h5l2 4-3 3-4-2V4Z" />
      <path d="M20 4h-5l-2 4 3 3 4-2V4Z" />
    </svg>
  `,
  infinite: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.5 8C3.5 8 2 10.5 2 12s1.5 4 4.5 4c4 0 5-8 9-8 3 0 4.5 2.5 4.5 4s-1.5 4-4.5 4c-4 0-5-8-9-8Z" />
    </svg>
  `,
  tutorial: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 5h16v12H4z" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="m9 9 2 2 4-4" />
      <path d="M8 14h8" />
    </svg>
  `,
  lock: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 10V8a5 5 0 0 1 10 0v2" />
      <path d="M6 10h12v11H6z" />
      <path d="M12 15v3" />
    </svg>
  `,
  flag: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 21V4" />
      <path d="M5 4h11l-1 4 1 4H5" />
    </svg>
  `,
  finish: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 21V4" />
      <path d="M5 4h11l-1 4 1 4H5" />
    </svg>
  `,
  volume: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="M16 8a5 5 0 0 1 0 8" />
      <path d="M19 5a9 9 0 0 1 0 14" />
    </svg>
  `,
  muted: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="m17 9 5 5" />
      <path d="m22 9-5 5" />
    </svg>
  `
};

export function icon(name) {
  return ICONS[name] ?? "";
}

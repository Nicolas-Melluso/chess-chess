const AUDIO_STORAGE_KEY = "chess-chess-audio-v1";
const DEFAULT_SETTINGS = {
  muted: false,
  volume: 0.42
};

const SOUND_PATTERNS = {
  ui: [{ type: "sine", frequency: 520, duration: 0.045, gain: 0.12 }],
  select: [{ type: "triangle", frequency: 420, duration: 0.055, gain: 0.14 }],
  invalid: [{ type: "sawtooth", frequency: 130, duration: 0.08, gain: 0.12 }],
  move: [
    { type: "triangle", frequency: 260, duration: 0.055, gain: 0.13 },
    { type: "triangle", frequency: 390, delay: 0.045, duration: 0.07, gain: 0.12 }
  ],
  card: [
    { type: "sine", frequency: 620, duration: 0.045, gain: 0.1 },
    { type: "sine", frequency: 840, delay: 0.04, duration: 0.055, gain: 0.08 }
  ],
  undo: [{ type: "triangle", frequency: 220, duration: 0.09, gain: 0.12, slideTo: 165 }],
  reset: [
    { type: "triangle", frequency: 180, duration: 0.08, gain: 0.12 },
    { type: "triangle", frequency: 140, delay: 0.055, duration: 0.08, gain: 0.1 }
  ],
  deal: [
    { type: "sine", frequency: 360, duration: 0.06, gain: 0.09 },
    { type: "sine", frequency: 540, delay: 0.07, duration: 0.07, gain: 0.09 }
  ],
  complete: [
    { type: "triangle", frequency: 392, duration: 0.12, gain: 0.12 },
    { type: "triangle", frequency: 523.25, delay: 0.035, duration: 0.12, gain: 0.11 },
    { type: "triangle", frequency: 659.25, delay: 0.07, duration: 0.14, gain: 0.1 }
  ],
  secret: [
    { type: "sine", frequency: 523.25, duration: 0.08, gain: 0.12 },
    { type: "sine", frequency: 783.99, delay: 0.06, duration: 0.1, gain: 0.12 },
    { type: "sine", frequency: 1046.5, delay: 0.12, duration: 0.14, gain: 0.1 }
  ],
  finish: [
    { type: "triangle", frequency: 329.63, duration: 0.16, gain: 0.12 },
    { type: "triangle", frequency: 493.88, delay: 0.055, duration: 0.18, gain: 0.11 },
    { type: "triangle", frequency: 659.25, delay: 0.11, duration: 0.2, gain: 0.1 }
  ],
  fail: [
    { type: "sawtooth", frequency: 160, duration: 0.08, gain: 0.11 },
    { type: "sawtooth", frequency: 110, delay: 0.06, duration: 0.1, gain: 0.1 }
  ]
};

export function createSoundEngine(storage = getBrowserStorage()) {
  let settings = loadAudioSettings(storage);
  let context = null;
  let masterGain = null;

  function getSettings() {
    return { ...settings };
  }

  function setMuted(muted) {
    settings = {
      ...settings,
      muted: Boolean(muted)
    };
    persist();
    applyVolume();
    return getSettings();
  }

  function toggleMuted() {
    return setMuted(!settings.muted);
  }

  function setVolume(volume) {
    settings = {
      ...settings,
      volume: clampVolume(volume)
    };
    persist();
    applyVolume();
    return getSettings();
  }

  function play(name) {
    if (settings.muted) {
      return;
    }

    const pattern = SOUND_PATTERNS[name];

    if (!pattern) {
      return;
    }

    const audioContext = ensureContext();

    if (!audioContext || !masterGain) {
      return;
    }

    if (audioContext.state === "suspended") {
      audioContext.resume?.();
    }

    const startTime = audioContext.currentTime + 0.004;

    for (const note of pattern) {
      scheduleNote(audioContext, note, startTime);
    }
  }

  function ensureContext() {
    if (context) {
      return context;
    }

    const AudioContextCtor = globalThis.AudioContext ?? globalThis.webkitAudioContext;

    if (!AudioContextCtor) {
      return null;
    }

    context = new AudioContextCtor();
    masterGain = context.createGain();
    masterGain.connect(context.destination);
    applyVolume();
    return context;
  }

  function applyVolume() {
    if (!masterGain || !context) {
      return;
    }

    const targetVolume = settings.muted ? 0 : settings.volume;
    masterGain.gain.setTargetAtTime(targetVolume, context.currentTime, 0.012);
  }

  function scheduleNote(audioContext, note, startTime) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const noteStart = startTime + (note.delay ?? 0);
    const duration = note.duration ?? 0.08;
    const noteEnd = noteStart + duration;
    const gain = Math.max(0, Number(note.gain ?? 0.1));

    oscillator.type = note.type ?? "sine";
    oscillator.frequency.setValueAtTime(note.frequency, noteStart);

    if (note.slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(note.slideTo, noteEnd);
    }

    envelope.gain.setValueAtTime(0.0001, noteStart);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), noteStart + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(noteStart);
    oscillator.stop(noteEnd + 0.025);
  }

  function persist() {
    if (!storage) {
      return;
    }

    try {
      storage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Audio settings are optional.
    }
  }

  return {
    getSettings,
    play,
    setMuted,
    setVolume,
    toggleMuted
  };
}

export function loadAudioSettings(storage = getBrowserStorage()) {
  if (!storage) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const stored = JSON.parse(storage.getItem(AUDIO_STORAGE_KEY));

    return normalizeAudioSettings(stored);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function normalizeAudioSettings(settings) {
  return {
    muted: Boolean(settings?.muted ?? DEFAULT_SETTINGS.muted),
    volume: clampVolume(settings?.volume ?? DEFAULT_SETTINGS.volume)
  };
}

function clampVolume(volume) {
  return Math.max(0, Math.min(1, Number(volume ?? DEFAULT_SETTINGS.volume)));
}

function getBrowserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

import { MantraDefinition } from './types';

// NOTE: Listen mode is intentionally parked and not built in this slice.

export const SELECTED_MANTRA_STORAGE_KEY = 'bhakti_selected_mantra_id';
export const CUSTOM_MANTRA_STORAGE_KEY = 'bhakti_custom_mantra';
export const DEFAULT_MANTRA_ID = 'hare-krishna';

/**
 * Single setting controlling Type mode letter comparison:
 * - true: compare ignoring upper/lower case while displaying proper capitals
 * - false: require exact upper/lower case match
 */
export const CASE_INSENSITIVE_TYPING = true;

export const CUSTOM_MANTRA_EMPTY_TEXT = 'Set Custom Naam';
export const CUSTOM_MANTRA_EMPTY_TEXT_HI = 'कस्टम नाम लिखें';

const HI_PRESET_MANTRAS: Readonly<
  Record<string, { name: string; lines: string[] }>
> = {
  'hare-krishna': {
    name: 'हरे कृष्ण महामंत्र',
    lines: [
      'हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे',
      'हरे राम हरे राम राम राम हरे हरे',
    ],
  },
  'radha-vallabh': {
    name: 'राधावल्लभ श्री हरिवंश',
    lines: ['राधावल्लभ श्री हरिवंश'],
  },
  'sita-ram': {
    name: 'श्री सीताराम',
    lines: ['श्री सीताराम'],
  },
  radha: {
    name: 'राधा',
    lines: ['राधा'],
  },
  ram: {
    name: 'राम',
    lines: ['राम'],
  },
  'vijay-mantra': {
    name: 'विजय मंत्र',
    lines: ['श्री राम जय राम जय जय राम'],
  },
  'radhe-krishna': {
    name: 'युगल नाम महामंत्र',
    lines: [
      'राधे कृष्ण राधे कृष्ण कृष्ण कृष्ण राधे राधे',
      'राधे श्याम राधे श्याम श्याम श्याम राधे राधे',
    ],
  },
  'hare-ram': {
    name: 'हरे राम महामंत्र',
    lines: [
      'हरे राम हरे राम राम राम हरे हरे',
      'हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे',
    ],
  },
  'kunj-bihari': {
    name: 'कुंज बिहारी श्री हरिदास',
    lines: ['कुंज बिहारी श्री हरिदास'],
  },
  'bhajo-nitai-gaur': {
    name: 'भजो निताई गौर राधे श्याम',
    lines: [
      'भजो निताई गौर राधे श्याम',
      'जपो हरे कृष्ण हरे राम',
    ],
  },
  'krishnaya-vasudevaya': {
    name: 'कृष्णाय वासुदेवाय',
    lines: [
      'कृष्णाय वासुदेवाय हरये परमात्मने',
      'प्रणतक्लेशनाशाय गोविन्दाय नमो नमः',
    ],
  },
};

/**
 * Single source of truth for all 10 preset Naam options and their screenRepeat counts.
 * Custom Naam is resolved dynamically via getCustomScreenRepeat.
 */
export const PRESET_MANTRAS: ReadonlyArray<MantraDefinition> = [
  {
    id: 'hare-krishna',
    name: 'Hare Krishna Mahamantra',
    lines: [
      'Hare Krishna Hare Krishna Krishna Krishna Hare Hare',
      'Hare Ram Hare Ram Ram Ram Hare Hare',
    ],
    screenRepeat: 1,
  },
  {
    id: 'radha-vallabh',
    name: 'Radhavallabh Shri Harivansh',
    lines: ['Radhavallabh Shri Harivansh'],
    screenRepeat: 3,
    prescribedNaamPerCompletion: 2,
  },
  {
    id: 'sita-ram',
    name: 'Shri Sita Ram',
    lines: ['Shri Sita Ram'],
    screenRepeat: 3,
    prescribedNaamPerCompletion: 2,
  },
  { id: 'radha', name: 'Radha', lines: ['Radha'], screenRepeat: 6 },
  { id: 'ram', name: 'Ram', lines: ['Ram'], screenRepeat: 6 },
  {
    id: 'vijay-mantra',
    name: 'Vijay Mantra',
    lines: ['Shri Ram Jai Ram Jai Jai Ram'],
    screenRepeat: 3,
    prescribedNaamPerCompletion: 3,
  },
  {
    id: 'radhe-krishna',
    name: 'Yugal Naam Mahamantra',
    lines: [
      'Radhe Krishna Radhe Krishna Krishna Krishna Radhe Radhe',
      'Radhe Shyam Radhe Shyam Shyam Shyam Radhe Radhe',
    ],
    screenRepeat: 1,
    prescribedNaamPerCompletion: 16,
  },
  {
    id: 'hare-ram',
    name: 'Hare Ram Mahamantra',
    lines: [
      'Hare Ram Hare Ram Ram Ram Hare Hare',
      'Hare Krishna Hare Krishna Krishna Krishna Hare Hare',
    ],
    screenRepeat: 1,
    prescribedNaamPerCompletion: 16,
  },
  {
    id: 'kunj-bihari',
    name: 'Kunj Bihari Shri Haridas',
    lines: ['Kunj Bihari Shri Haridas'],
    screenRepeat: 3,
    prescribedNaamPerCompletion: 2,
  },
  {
    id: 'bhajo-nitai-gaur',
    name: 'Bhajo Nitai Gaur Radhe Shyam',
    lines: [
      'Bhajo Nitai Gaur Radhe Shyam',
      'Japa Hare Krishna Hare Ram',
    ],
    screenRepeat: 1,
    prescribedNaamPerCompletion: 8,
  },
  {
    id: 'krishnaya-vasudevaya',
    name: 'Krishnaya Vasudevaya',
    lines: [
      'Krishnaya Vasudevaya Haraye Paramatmane',
      'Pranatah Kleshanashaya Govindaya Namo Namah',
    ],
    screenRepeat: 1,
  },
];

export const ALL_MANTRA_IDS = [
  ...PRESET_MANTRAS.map((m) => m.id),
  'custom',
] as const;

/**
 * Calculate how many times a custom mantra repeats on one screen:
 * - empty: 0 (prompts "Set Custom Mantra")
 * - 1 word: 6
 * - several words: as many as fit ~90 characters joined by spaces (at most 3, at least 1)
 */
export function getCustomScreenRepeat(customText: string): number {
  const trimmed = customText.trim().replace(/\s+/g, ' ');
  if (!trimmed) return 0;

  const words = trimmed.split(' ');
  if (words.length === 1) return 6;

  for (let repeat = 3; repeat >= 2; repeat--) {
    const totalChars = repeat * trimmed.length + (repeat - 1);
    if (totalChars <= 90) {
      return repeat;
    }
  }
  return 1;
}

export interface ResolvedMantra extends MantraDefinition {
  /** Single mantra text on one line (two-line mantras joined by a single space). */
  singleNaamText: string;
  /** Display lines for Type mode (1 line joined by spaces, or 2 lines for Hare Krishna). */
  screenLines: string[];
  /** Flat comparison string for Type mode (lines/repetitions joined by single spaces). */
  targetText: string;
  /** True when the custom mantra has no saved text yet. */
  isEmptyCustom: boolean;
  /** Prescribed naam per completed chant (1 unless weighted preset). */
  prescribedNaamPerCompletion: number;
}

/** Resolve active naam weight (1..108) for a mantra given persisted preferences. */
export function getEffectiveNaamWeight(
  mantra: Pick<ResolvedMantra, 'id' | 'prescribedNaamPerCompletion'>,
  weightSettings?: {
    mantraWeightModes?: Record<string, '1' | 'prescribed' | '16'>;
    customMantraWeight?: number;
  }
): number {
  if (mantra.id === 'custom') {
    const raw = weightSettings?.customMantraWeight ?? 1;
    if (!Number.isFinite(raw)) return 1;
    return Math.min(108, Math.max(1, Math.round(raw)));
  }
  const prescribed = Math.max(1, Math.round(mantra.prescribedNaamPerCompletion || 1));
  if (prescribed <= 1) {
    return weightSettings?.mantraWeightModes?.[mantra.id] === '16' ? 16 : 1;
  }
  return weightSettings?.mantraWeightModes?.[mantra.id] === '1' ? 1 : prescribed;
}

/**
 * Normalize legacy "Radha Vallabh Shri Harivansh" spelling to
 * "Radhavallabh Shri Harivansh" at read/display time without mutating storage.
 */
export function normalizeNaamDisplayText(text: string): string {
  return text.replace(/\bRadha\s+Vallabh\b/g, 'Radhavallabh');
}

/** Resolve a mantra by ID (including 'custom' with saved text) into screen & counting data. */
export function resolveMantra(
  mantraId: string,
  customText: string = '',
  language: 'en' | 'hi' = 'en'
): ResolvedMantra {
  const isHindi = language === 'hi';
  if (mantraId === 'custom') {
    const trimmed = normalizeNaamDisplayText(
      customText.trim().replace(/\s+/g, ' ')
    );
    const customLabel = isHindi ? 'कस्टम नाम' : 'Custom Naam';
    const emptyText = isHindi
      ? CUSTOM_MANTRA_EMPTY_TEXT_HI
      : CUSTOM_MANTRA_EMPTY_TEXT;
    if (!trimmed) {
      return {
        id: 'custom',
        name: customLabel,
        lines: [],
        screenRepeat: 0,
        prescribedNaamPerCompletion: 1,
        singleNaamText: emptyText,
        screenLines: [emptyText],
        targetText: '',
        isEmptyCustom: true,
      };
    }

    const screenRepeat = getCustomScreenRepeat(trimmed);
    const screenText = Array(screenRepeat).fill(trimmed).join(' ');
    return {
      id: 'custom',
      name: customLabel,
      lines: [trimmed],
      screenRepeat,
      prescribedNaamPerCompletion: 1,
      singleNaamText: trimmed,
      screenLines: [screenText],
      targetText: screenText,
      isEmptyCustom: false,
    };
  }

  const preset =
    PRESET_MANTRAS.find((m) => m.id === mantraId) ??
    PRESET_MANTRAS.find((m) => m.id === DEFAULT_MANTRA_ID)!;
  const hiOverride = isHindi ? HI_PRESET_MANTRAS[preset.id] : undefined;
  const resolvedName = hiOverride ? hiOverride.name : preset.name;
  const resolvedLines = hiOverride ? hiOverride.lines : preset.lines;
  const prescribedNaamPerCompletion = Math.max(
    1,
    Math.round(preset.prescribedNaamPerCompletion ?? 1)
  );

  if (resolvedLines.length > 1) {
    const joined = resolvedLines.join(' ');
    return {
      ...preset,
      name: resolvedName,
      lines: resolvedLines,
      prescribedNaamPerCompletion,
      singleNaamText: joined,
      screenLines: resolvedLines,
      targetText: joined,
      isEmptyCustom: false,
    };
  }

  const single = resolvedLines[0];
  const repeated = Array(preset.screenRepeat).fill(single).join(' ');
  // Display longer repeated Naam (e.g., Kunj Bihari Shri Haridas, Vijay Mantra,
  // Radha Vallabh Shri Harivansh) one complete repetition per line while keeping
  // shorter Naam on a single multi-repetition line.
  const screenLines =
    preset.screenRepeat > 1 && single.length >= 20
      ? Array(preset.screenRepeat).fill(single)
      : [repeated];
  return {
    ...preset,
    name: resolvedName,
    lines: resolvedLines,
    prescribedNaamPerCompletion,
    singleNaamText: single,
    screenLines,
    targetText: repeated,
    isEmptyCustom: false,
  };
}

/** Return the list of all 11 mantras (10 presets + custom) for selector display. */
export function getAllMantras(
  customText: string = '',
  language: 'en' | 'hi' = 'en'
): ResolvedMantra[] {
  return ALL_MANTRA_IDS.map((id) => resolveMantra(id, customText, language));
}

export type TypedCharState = 'correct' | 'wrong' | 'untyped';

export interface TypedScreenEvaluation {
  /** Number of completed exact repetitions (0 .. mantra.screenRepeat). */
  completedNaam: number;
  /** Per-character match states aligned with mantra.targetText. */
  charStates: TypedCharState[];
  /** Number of characters typed so far (clamped to targetText length). */
  typedCount: number;
  totalChars: number;
  /** True when every repetition on the screen has been typed cleanly. */
  isScreenComplete: boolean;
}

function charsMatch(a: string, b: string): boolean {
  if (CASE_INSENSITIVE_TYPING) {
    return a.toLowerCase() === b.toLowerCase();
  }
  return a === b;
}

/**
 * Single shared counting rule for Type mode:
 * - Each completed exact repetition adds 1 count (a partly typed naam adds 0).
 * - For multi-repetition screens, each repetition except the last ends on space or Enter.
 * - For two-line mantras (Hare Krishna), line 1 then space/Enter then line 2 must match.
 * - Full screen completion adds nothing extra beyond each completed naam.
 */
export function evaluateTypedScreen(
  typedRaw: string,
  mantra: ResolvedMantra
): TypedScreenEvaluation {
  const { targetText, screenRepeat, lines } = mantra;
  const totalChars = targetText.length;

  if (screenRepeat === 0 || totalChars === 0) {
    return {
      completedNaam: 0,
      charStates: [],
      typedCount: 0,
      totalChars: 0,
      isScreenComplete: false,
    };
  }

  // Normalize line breaks to single spaces so Enter or Space separates repetitions/lines
  const normalizedTyped = typedRaw.replace(/\r?\n/g, ' ');
  const typedCount = Math.min(normalizedTyped.length, totalChars);

  const charStates: TypedCharState[] = new Array(totalChars);
  for (let i = 0; i < totalChars; i++) {
    if (i >= normalizedTyped.length) {
      charStates[i] = 'untyped';
    } else {
      charStates[i] = charsMatch(normalizedTyped[i], targetText[i])
        ? 'correct'
        : 'wrong';
    }
  }

  let completedNaam = 0;

  if (lines.length > 1) {
    // Two-line mantra (Hare Krishna, repeat 1): both lines must match exactly
    const allCorrect =
      normalizedTyped.length >= totalChars &&
      charStates.every((state) => state === 'correct');
    completedNaam = allCorrect ? 1 : 0;
  } else {
    const unitLen = lines[0].length;
    const stride = unitLen + 1;

    for (let rep = 0; rep < screenRepeat; rep++) {
      const start = rep * stride;
      const end = start + unitLen;
      if (normalizedTyped.length < end) break;

      let repExact = true;
      for (let idx = start; idx < end; idx++) {
        if (charStates[idx] !== 'correct') {
          repExact = false;
          break;
        }
      }
      if (!repExact) continue;

      const isLastRep = rep === screenRepeat - 1;
      if (isLastRep) {
        completedNaam += 1;
      } else if (
        normalizedTyped.length > end &&
        normalizedTyped[end] === ' '
      ) {
        completedNaam += 1;
      }
    }
  }

  const isScreenComplete =
    completedNaam === screenRepeat &&
    normalizedTyped.length >= totalChars &&
    charStates.every((state) => state === 'correct');

  return {
    completedNaam,
    charStates,
    typedCount,
    totalChars,
    isScreenComplete,
  };
}

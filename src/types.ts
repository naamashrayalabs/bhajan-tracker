export type Theme = 'light' | 'dark';

export type ViewMode = 'today' | 'week' | 'year';

export interface CategoryState {
  id: string;
  name: string;
  subtitle?: string;
  icon: string;
  color: string;
  trackingType: 'checkbox' | 'daily_target';
  goalType?: 'numeric' | 'timer' | 'checklist' | 'streak_only';
  goalCondition?: 'at_least' | 'less_than' | 'exactly' | 'any_value';
  goalValue?: number;
  goalUnit?: string;
  goalDuration?: string;
  checklistItems?: string[];
  checklistSuccessCount?: number;
  habitStatement?: string;
  description?: string;
  useNaamJapScreen?: boolean;
  trackingMode?: 'manual' | 'inapp';
  isArchived?: boolean;
  logs: Record<string, boolean | number>;
  streak: number;
  longestStreak: number;
  createdAt: string;
}

export interface SadhanaEntry {
  date: string;
  count: number;
  duration?: number;
}

export type TargetUnit = 'naam' | 'maala' | 'time';

export interface SadhanaTarget {
  unit: TargetUnit;
  /** Daily target value (stored in minutes when unit is 'time'). */
  value: number;
}

export interface MultiDailyTargets {
  /** Optional daily maala target (1 maala = 108 naam). */
  maala?: number;
  /** Optional daily counter/naam target (includes Tap & Type). */
  counter?: number;
  /** Optional daily time target in minutes. */
  time?: number;
}

export interface MultiTargetHistoryItem {
  /** Local date (YYYY-MM-DD) from which this target set applies. */
  startDate: string;
  targets: MultiDailyTargets;
}

export type LogMethod = 'maala' | 'counter' | 'time';

export type ChantSource = 'tap' | 'type';

export type EntrySource = ChantSource | 'timer';

export type InsightsCategory = 'maala' | 'counter' | 'inapp' | 'time' | 'typing';

export interface BhaktiEntry {
  id: string;
  /** Local calendar date (YYYY-MM-DD), rolling over at local midnight. */
  date: string;
  method: LogMethod;
  /** Optional specific practice category (e.g. 'inapp' or 'typing') without changing storage format. */
  category?: InsightsCategory;
  /** Optional source when logged from Naam Jap ('tap', 'type', or 'timer'). */
  source?: EntrySource;
  /** Maalas, counter clicks, or weighted naam depending on method. */
  value: number;
  /** Completed chants for counter/in-app entries when weighted (defaults to value when omitted). */
  chants?: number;
  createdAt: string;
  /** Optional sync-readiness metadata (non-breaking). */
  updatedAt?: string;
  deletedAt?: string;
}

export type TimerMode = 'stopwatch' | 'countdown';

export interface TimerSession {
  mode: TimerMode;
  /** Timestamp (epoch ms) when the current running stretch began. */
  startedAt: number;
  /** Milliseconds accumulated prior to the latest start/resume. */
  accumulatedMs: number;
  /** Timestamp (epoch ms) when paused, or null while running. */
  pausedAt: number | null;
  /** Target countdown length in milliseconds (countdown mode only). */
  targetMs?: number;
  /** Local YYYY-MM-DD date on which the timer first started. */
  startDate: string;
}

export interface MantraDefinition {
  id: string;
  name: string;
  lines: string[];
  /** Number of times the mantra appears on one typing screen. */
  screenRepeat: number;
  /** Prescribed naam credited per completed chant (defaults to 1). */
  prescribedNaamPerCompletion?: number;
}

export interface TargetHistoryItem {
  /** Optional sync-readiness identifier (non-breaking). */
  id?: string;
  /** Local YYYY-MM-DD date when this target took effect. */
  startDate: string;
  target: SadhanaTarget;
  /** Optional sync-readiness metadata (non-breaking). */
  updatedAt?: string;
  deletedAt?: string;
}

export type HeatmapLevel = 0 | 1 | 2 | 3;

export type PracticeKind = 'naam' | 'mantra';

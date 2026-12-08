import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LastPlace } from "@/lib/study/types";

type StudyState = {
  hydrated: boolean;
  knownKana: string[];
  knownWords: number[];
  knownGrammar: string[];
  starred: number[];
  studyDays: string[];
  last: LastPlace | null;
  setHydrated: (value: boolean) => void;
  setKanaKnown: (key: string, known: boolean) => void;
  setWordKnown: (id: number, known: boolean) => void;
  setGrammarKnown: (id: string, known: boolean) => void;
  toggleStar: (id: number) => void;
  unstarMany: (ids: number[]) => void;
  recordStudyToday: () => void;
  setLast: (last: LastPlace | null) => void;
};

export function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeStudyStreak(studyDays: string[], now = new Date()): number {
  if (!studyDays || studyDays.length === 0) return 0;
  const set = new Set(studyDays);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = localDateKey(today);

  const cursor = new Date(today);
  if (!set.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(localDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (set.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function withToday(days: string[] | undefined): string[] {
  const safe = Array.isArray(days) ? days : [];
  const today = localDateKey();
  if (safe.includes(today)) return safe;
  return [...safe.slice(-89), today];
}

export const useStudy = create<StudyState>()(
  persist(
    (set) => ({
      hydrated: false,
      knownKana: [],
      knownWords: [],
      knownGrammar: [],
      starred: [],
      studyDays: [],
      last: null,
      setHydrated: (hydrated) => set({ hydrated }),
      setKanaKnown: (key, known) =>
        set((state) => ({
          knownKana: known
            ? state.knownKana.includes(key)
              ? state.knownKana
              : [...state.knownKana, key]
            : state.knownKana.filter((item) => item !== key),
          studyDays: known ? withToday(state.studyDays) : state.studyDays,
        })),
      setWordKnown: (id, known) =>
        set((state) => ({
          knownWords: known
            ? state.knownWords.includes(id)
              ? state.knownWords
              : [...state.knownWords, id]
            : state.knownWords.filter((item) => item !== id),
          studyDays: known ? withToday(state.studyDays) : state.studyDays,
        })),
      setGrammarKnown: (id, known) =>
        set((state) => {
          const prev = state.knownGrammar ?? [];
          return {
            knownGrammar: known
              ? prev.includes(id)
                ? prev
                : [...prev, id]
              : prev.filter((item) => item !== id),
            studyDays: known ? withToday(state.studyDays) : state.studyDays,
          };
        }),
      toggleStar: (id) =>
        set((state) => ({
          starred: state.starred.includes(id)
            ? state.starred.filter((item) => item !== id)
            : [...state.starred, id],
          studyDays: withToday(state.studyDays),
        })),
      unstarMany: (ids) =>
        set((state) => ({
          starred: state.starred.filter((item) => !ids.includes(item)),
        })),
      recordStudyToday: () =>
        set((state) => ({
          studyDays: withToday(state.studyDays),
        })),
      setLast: (last) => set({ last }),
    }),
    {
      name: "sumi-study",
      skipHydration: true,
      partialize: (state) => ({
        knownKana: state.knownKana,
        knownWords: state.knownWords,
        knownGrammar: state.knownGrammar,
        starred: state.starred,
        studyDays: state.studyDays,
        last: state.last,
      }),
    },
  ),
);

export function kanaKey(type: string, char: string) {
  return `${type}:${char}`;
}

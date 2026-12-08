import { alphabet, grammar, lessonSlug, lessonTitle, vocabulary } from "./content.ts";
import { foldVi, kanaReading, romajiOf, speakable } from "./romaji.ts";

export type SearchKind = "word" | "kanji" | "grammar";

export interface QuickSearchResult {
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  detail: string;
  badge: string;
  speakText: string;
  wordId?: number;
  to: "/words" | "/kana" | "/grammar";
  search: Record<string, string>;
  score: number;
}

function normalize(value: string): string {
  return foldVi(value).toLowerCase().trim();
}

export function searchStudyContent(
  rawQuery: string,
  options?: { kind?: SearchKind | "all"; limit?: number },
): QuickSearchResult[] {
  const query = normalize(rawQuery);
  const kind = options?.kind ?? "all";
  const limit = options?.limit ?? 24;

  if (!query) return [];

  const results: QuickSearchResult[] = [];

  // 1. Tìm kiếm Từ vựng (JPD113 & JPD123)
  if (kind === "all" || kind === "word") {
    for (const w of vocabulary) {
      const wordNorm = normalize(w.word);
      const readingNorm = normalize(w.reading);
      const romaji = romajiOf(w);
      const romajiNorm = normalize(romaji);
      const meaningNorm = normalize(w.meaning);

      let score = 0;
      if (wordNorm === query || readingNorm === query || romajiNorm === query) {
        score = 100;
      } else if (
        wordNorm.startsWith(query) ||
        readingNorm.startsWith(query) ||
        romajiNorm.startsWith(query) ||
        meaningNorm.startsWith(query)
      ) {
        score = 75;
      } else if (
        wordNorm.includes(query) ||
        readingNorm.includes(query) ||
        romajiNorm.includes(query) ||
        meaningNorm.includes(query)
      ) {
        score = 45;
      }

      if (score > 0) {
        const kana = kanaReading(w);
        const subParts = [kana && kana !== w.word ? kana : "", romaji].filter(Boolean);
        results.push({
          id: `word-${w.id}`,
          kind: "word",
          title: w.word,
          subtitle: subParts.join(" · "),
          detail: w.meaning,
          badge: lessonTitle(w.lesson),
          speakText: speakable(w),
          wordId: w.id,
          to: "/words",
          search: { lesson: lessonSlug(w.lesson), mode: "sheet" },
          score,
        });
      }
    }
  }

  // 2. Tìm kiếm Chữ Hán (Kanji)
  if (kind === "all" || kind === "kanji") {
    for (const g of alphabet) {
      if (g.type !== "kanji") continue;
      const charNorm = normalize(g.char);
      const hanvietNorm = normalize(g.hanviet ?? "");
      const meaningNorm = normalize(g.meaning ?? g.example ?? "");
      const onyomiNorm = normalize(g.onyomi ?? "");
      const kunyomiNorm = normalize(g.kunyomi ?? "");

      let score = 0;
      if (charNorm === query || hanvietNorm === query) {
        score = 110;
      } else if (
        hanvietNorm.startsWith(query) ||
        meaningNorm.startsWith(query) ||
        onyomiNorm.includes(query) ||
        kunyomiNorm.includes(query)
      ) {
        score = 80;
      } else if (hanvietNorm.includes(query) || meaningNorm.includes(query)) {
        score = 50;
      }

      if (score > 0) {
        const readings = [g.onyomi ? `On: ${g.onyomi}` : "", g.kunyomi ? `Kun: ${g.kunyomi}` : ""]
          .filter(Boolean)
          .join(" · ");
        results.push({
          id: `kanji-${g.char}`,
          kind: "kanji",
          title: g.char,
          subtitle: `${g.hanviet ? `[${g.hanviet}] ` : ""}${readings}`,
          detail: g.meaning || g.example || "",
          badge: `Kanji · ${g.row}`,
          speakText: g.char,
          to: "/kana",
          search: { script: "kanji", row: g.row, mode: "chart" },
          score,
        });
      }
    }
  }

  // 3. Tìm kiếm Mẫu ngữ pháp
  if (kind === "all" || kind === "grammar") {
    for (const lesson of grammar) {
      for (const p of lesson.points) {
        const jpNorm = normalize(p.structure_jp);
        const viNorm = normalize(p.structure_vi);
        const formulaNorm = normalize(p.formula);
        const expNorm = normalize(p.explanation);

        let score = 0;
        if (jpNorm === query || viNorm === query) {
          score = 95;
        } else if (jpNorm.includes(query) || viNorm.includes(query) || formulaNorm.includes(query)) {
          score = 65;
        } else if (expNorm.includes(query)) {
          score = 35;
        }

        if (score > 0) {
          results.push({
            id: `grammar-${p.id}`,
            kind: "grammar",
            title: p.structure_jp,
            subtitle: p.formula,
            detail: p.structure_vi,
            badge: `Bài ${lesson.id}`,
            speakText: p.examples[0]?.jp || p.structure_jp,
            to: "/grammar",
            search: { lesson: lesson.id, point: p.id },
            score,
          });
        }
      }
    }
  }

  results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return results.slice(0, limit);
}

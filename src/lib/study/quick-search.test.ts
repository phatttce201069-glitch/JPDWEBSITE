import test from "node:test";
import assert from "node:assert/strict";
import { searchStudyContent } from "./quick-search.ts";

test("searchStudyContent finds vocabulary by Vietnamese without diacritics and Romaji", () => {
  const byVi = searchStudyContent("sinh vien", { kind: "word" });
  assert.ok(byVi.length > 0, "Should match 'sinh viên' without diacritics");
  assert.ok(byVi.some((item) => item.title.includes("学生") || item.subtitle.includes("がくせい")));

  const byRomaji = searchStudyContent("sensei", { kind: "word" });
  assert.ok(byRomaji.length > 0, "Should match by Romaji");
  assert.ok(byRomaji.some((item) => item.title.includes("先生")));
});

test("searchStudyContent finds Kanji by character and Han Viet reading", () => {
  const byChar = searchStudyContent("学", { kind: "kanji" });
  assert.ok(byChar.length > 0);
  assert.equal(byChar[0].title, "学");

  const byHanViet = searchStudyContent("nhat", { kind: "kanji" });
  assert.ok(byHanViet.length > 0);
  assert.ok(byHanViet.some((item) => item.title === "日"));
});

test("searchStudyContent finds Grammar points across lessons", () => {
  const byGrammar = searchStudyContent("tai", { kind: "grammar" });
  assert.ok(byGrammar.length > 0);
  assert.equal(byGrammar[0].to, "/grammar");
});

test("searchStudyContent returns empty array for empty or whitespace queries", () => {
  assert.deepEqual(searchStudyContent("   "), []);
});

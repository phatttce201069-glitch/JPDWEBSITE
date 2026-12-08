import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BookOpen, Languages, Search, Star, Volume2, X, CornerDownLeft } from "lucide-react";
import { searchStudyContent, type QuickSearchResult, type SearchKind } from "@/lib/study/quick-search";
import { speakJapanese } from "@/lib/study/speech";
import { useStudy } from "@/lib/study/store";
import { cn } from "@/lib/cn";

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const FILTER_TABS: { id: SearchKind | "all"; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "word", label: "Từ vựng" },
  { id: "kanji", label: "Kanji" },
  { id: "grammar", label: "Ngữ pháp" },
];

export function QuickSearchModal({ open, onClose }: QuickSearchModalProps) {
  const navigate = useNavigate();
  const starred = useStudy((state) => state.starred);
  const toggleStar = useStudy((state) => state.toggleStar);

  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<SearchKind | "all">("all");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => searchStudyContent(query, { kind, limit: 24 }), [query, kind]);

  useEffect(() => {
    if (open) {
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery("");
      setKind("all");
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, kind]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === "Enter" && results[activeIdx]) {
        e.preventDefault();
        handleOpenResult(results[activeIdx]);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIdx]);

  if (!open) return null;

  function handleOpenResult(item: QuickSearchResult) {
    onClose();
    if (item.to === "/words") {
      void navigate({ to: "/words", search: item.search });
    } else if (item.to === "/kana") {
      void navigate({ to: "/kana", search: item.search });
    } else {
      void navigate({ to: "/grammar", search: item.search });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-16 backdrop-blur-xs sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Tra cứu nhanh từ vựng, Kanji và ngữ pháp"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-line bg-sheet shadow-2xl">
        {/* Thanh nhập tìm kiếm */}
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search className="size-4 shrink-0 text-stone" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tra từ vựng, Romaji, Kanji, Hán Việt hoặc ngữ pháp..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-stone/70 focus:outline-none sm:text-base"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Xóa từ khóa"
              className="rounded-md p-1 text-stone hover:bg-paper hover:text-ink"
            >
              <X className="size-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line bg-paper px-2 py-0.5 text-[11px] font-medium text-stone hover:text-ink"
          >
            Esc
          </button>
        </div>

        {/* Bộ lọc loại kiến thức */}
        <div className="flex items-center justify-between gap-2 border-b border-line/60 bg-paper/60 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKind(tab.id)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                  kind === tab.id
                    ? "bg-ink text-paper"
                    : "text-stone hover:bg-sheet hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {query ? (
            <span className="text-[11px] text-stone tabular-nums">{results.length} kết quả</span>
          ) : null}
        </div>

        {/* Kết quả tra cứu */}
        <div className="flex-1 overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="px-4 py-8 text-center">
              <Languages className="mx-auto size-8 text-stone/60" />
              <p className="mt-3 text-sm font-medium text-ink">Từ điển tra cứu nhanh JPD113 & JPD123</p>
              <p className="mt-1 text-xs text-stone">
                Gõ tiếng Việt có/không dấu (<span className="font-mono">sinh vien</span>), Romaji (
                <span className="font-mono">taberu</span>), Hiragana, Kanji (<span className="font-mono">学</span>) hoặc cấu trúc ngữ pháp.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {["sensei", "学", "thích", "てから", "tabemono"].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="rounded-full border border-line bg-paper px-3 py-1 text-xs text-stone transition-colors hover:border-ink/40 hover:text-ink"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-stone">
              Không tìm thấy kết quả nào cho <strong className="text-ink">“{query}”</strong>. Thử từ khóa ngắn hơn hoặc đổi tab lọc.
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((item, idx) => {
                const isActive = idx === activeIdx;
                const isStarred = item.wordId !== undefined && starred.includes(item.wordId);
                return (
                  <li
                    key={item.id}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-3 py-2.5 transition-colors",
                      isActive ? "bg-paper ring-1 ring-line" : "hover:bg-paper/60",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenResult(item)}
                      className="flex min-w-0 flex-1 items-start justify-between gap-3 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                              item.kind === "word"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : item.kind === "kanji"
                                  ? "bg-seal/15 text-seal"
                                  : "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
                            )}
                          >
                            {item.kind === "word" ? "Từ" : item.kind === "kanji" ? "Kanji" : "Ngữ pháp"}
                          </span>
                          <span className="jp text-base font-semibold text-ink">{item.title}</span>
                          {item.subtitle ? (
                            <span className="truncate text-xs text-stone">{item.subtitle}</span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-ink/85">{item.detail}</p>
                      </div>
                      <span className="hidden shrink-0 rounded border border-line bg-sheet px-2 py-0.5 text-[10px] text-stone sm:inline-block">
                        {item.badge}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakJapanese(item.speakText);
                        }}
                        aria-label={`Nghe phát âm ${item.title}`}
                        title="Nghe phát âm"
                        className="flex size-8 items-center justify-center rounded-lg text-stone hover:bg-sheet hover:text-ink"
                      >
                        <Volume2 className="size-4" />
                      </button>
                      {item.wordId !== undefined ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStar(item.wordId!);
                          }}
                          aria-label={isStarred ? "Bỏ đánh dấu" : "Đánh dấu từ này"}
                          title={isStarred ? "Bỏ đánh dấu" : "Đánh dấu để ôn riêng"}
                          className="flex size-8 items-center justify-center rounded-lg text-stone hover:bg-sheet hover:text-ink"
                        >
                          <Star
                            className={cn(
                              "size-4",
                              isStarred ? "fill-amber-500 text-amber-500" : "text-stone",
                            )}
                          />
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer phím tắt */}
        <div className="flex items-center justify-between border-t border-line/60 bg-paper/60 px-4 py-2 text-[11px] text-stone">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="size-3" /> Mở bài học
            </span>
            <span className="hidden sm:inline">↑↓ Chọn kết quả</span>
          </div>
          <span className="inline-flex items-center gap-1">
            <BookOpen className="size-3" /> Toàn bộ dữ liệu JPD113 & JPD123
          </span>
        </div>
      </div>
    </div>
  );
}

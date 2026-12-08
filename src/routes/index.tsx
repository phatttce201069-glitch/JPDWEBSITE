import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Flame, Search, Star } from "lucide-react";
import { alphabet, grammar, vocabulary } from "@/lib/study/content";
import { computeStudyStreak, useStudy } from "@/lib/study/store";
import { ProgressLine } from "@/components/progress-line";
import type { LastPlace } from "@/lib/study/types";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const hydrated = useStudy((state) => state.hydrated);
  const knownKana = useStudy((state) => state.knownKana);
  const knownWords = useStudy((state) => state.knownWords);
  const knownGrammar = useStudy((state) => state.knownGrammar ?? []);
  const starred = useStudy((state) => state.starred);
  const studyDays = useStudy((state) => state.studyDays ?? []);
  const last = useStudy((state) => state.last);
  const grammarCount = grammar.reduce((sum, lesson) => sum + lesson.points.length, 0);
  const streak = hydrated ? computeStudyStreak(studyDays) : 0;
  const [serverLine, setServerLine] = useState<string | null>(null);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    void fetch("/api/catalog")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { glyphs?: number; words?: number; stack?: string } | null) => {
        if (!data?.stack) return;
        setServerLine(`${data.stack} · ${data.glyphs} chữ · ${data.words} từ`);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div>
      <p className="text-sm tracking-[0.18em] text-stone uppercase">Bàn học tiếng Nhật</p>
      <h1 className="display mt-3 text-4xl leading-none text-ink sm:text-5xl">Một việc mỗi lúc.</h1>
      <p className="mt-4 max-w-md text-base text-stone sm:text-lg">
        Chọn một phần. Học đến khi nhớ, rồi kiểm tra. Không có gì thừa trên màn hình.
      </p>
      {serverLine ? <p className="mt-3 text-sm text-stone">{serverLine}</p> : null}

      {/* Tổng quan tiến độ học tập & truy cập nhanh */}
      <section className="mt-7 rounded-2xl border border-line bg-sheet p-4 shadow-2xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-stone uppercase">Tiến độ của bạn</p>
            <p className="mt-0.5 text-sm text-ink">
              {hydrated
                ? `Đã thuộc ${knownKana.length} chữ, ${knownWords.length} từ vựng và ${knownGrammar.length} mẫu ngữ pháp.`
                : "Đang tải tiến độ học tập..."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300"
              title="Số ngày học liên tiếp khi bạn đánh dấu nhớ hoặc lưu từ"
            >
              <Flame className="size-3.5 text-amber-500" />
              <span>{streak > 0 ? `Chuỗi ${streak} ngày` : "Bắt đầu hôm nay"}</span>
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatMeter label="Kana & Kanji" value={hydrated ? knownKana.length : 0} max={alphabet.length} />
          <StatMeter label="Từ vựng JPD" value={hydrated ? knownWords.length : 0} max={vocabulary.length} />
          <StatMeter label="Ngữ pháp" value={hydrated ? knownGrammar.length : 0} max={grammarCount} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("sumi:open-search"))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/40"
          >
            <Search className="size-3.5 text-stone" />
            <span>Tra từ / Kanji / Ngữ pháp</span>
            <kbd className="hidden rounded border border-line bg-sheet px-1 text-[10px] font-mono text-stone sm:inline">
              Ctrl+K
            </kbd>
          </button>

          {hydrated && starred.length > 0 ? (
            <Link
              to="/words"
              search={{ lesson: "starred", mode: "list" }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
            >
              <Star className="size-3.5 fill-amber-500 text-amber-500" />
              <span>Ôn {starred.length} từ đã đánh dấu</span>
            </Link>
          ) : null}
        </div>
      </section>

      {hydrated && last ? <Continue last={last} /> : null}

      <ul className="mt-8 divide-y divide-line border-y border-line">
        <li>
          <Link to="/kana" className="group flex items-center gap-3 py-5 sm:gap-4">
            <Door
              kicker="01"
              title="Bảng chữ cái"
              detail="Hiragana, katakana, kanji — học theo hàng & luyện viết nét."
              meta={hydrated ? `${knownKana.length}/${alphabet.length} đã nhớ` : `${alphabet.length} chữ`}
            />
          </Link>
        </li>
        <li>
          <Link to="/words" className="group flex items-center gap-3 py-5 sm:gap-4">
            <Door
              kicker="02"
              title="Từ vựng"
              detail="JPD113 và JPD123, từng bài một. Hỗ trợ xáo thẻ, đảo mặt & tra cứu."
              meta={hydrated ? `${knownWords.length}/${vocabulary.length} đã nhớ` : `${vocabulary.length} từ`}
            />
          </Link>
        </li>
        <li>
          <Link to="/grammar" className="group flex items-center gap-3 py-5 sm:gap-4">
            <Door
              kicker="03"
              title="Ngữ pháp"
              detail="Học mẫu câu, công thức, ví dụ và luyện tập bên trong bài học."
              meta={hydrated && knownGrammar.length > 0 ? `${knownGrammar.length}/${grammarCount} đã nắm` : `${grammarCount} mẫu`}
            />
          </Link>
        </li>
        <li>
          <Link to="/exam" className="group flex items-center gap-3 py-5 sm:gap-4">
            <Door kicker="04" title="Kiểm tra" detail="30 câu A–D. Kanji, từ vựng, ngữ pháp — nhiều cách hỏi trong một đề." meta="30 câu" />
          </Link>
        </li>
        <li>
          <Link to="/reading" className="group flex items-center gap-3 py-5 sm:gap-4">
            <Door kicker="05" title="Luyện thi đọc" detail="Đọc hiểu JPD113 & JPD123 chuẩn FPT. Đọc phát âm, hiện Kana/Romaji, ấn đúp tra chữ." meta="Đọc hiểu" />
          </Link>
        </li>
        <li>
          <Link to="/speaking" className="group flex items-center gap-3 py-5 sm:gap-4">
            <Door kicker="06" title="Luyện thi nói" detail="Thi vấn đáp tranh & mở rộng chuẩn FPT. Đọc câu hỏi audio, gợi ý câu trả lời, ghi âm luyện nói." meta="Thi nói" />
          </Link>
        </li>
      </ul>
    </div>
  );
}

function StatMeter({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="rounded-xl border border-line/70 bg-paper/60 px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-stone">{label}</span>
        <span className="font-mono font-semibold text-ink tabular-nums">
          {value}/{max} <span className="font-normal text-stone">({pct}%)</span>
        </span>
      </div>
      <div className="mt-2">
        <ProgressLine value={value} max={max} />
      </div>
    </div>
  );
}

function Door({ kicker, title, detail, meta }: { kicker: string; title: string; detail: string; meta: string }) {
  return (
    <>
      <span className="display w-8 shrink-0 text-stone sm:w-10">{kicker}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-lg font-medium sm:text-xl">{title}</span>
          <span className="rounded-full border border-line bg-sheet px-2 py-0.5 text-[11px] text-stone sm:hidden">
            {meta}
          </span>
        </span>
        <span className="mt-1 block text-sm text-stone">{detail}</span>
      </span>
      <span className="hidden shrink-0 text-sm text-stone tabular-nums sm:block">{meta}</span>
      <ChevronRight className="size-5 shrink-0 text-stone transition-transform duration-150 group-hover:translate-x-0.5" />
    </>
  );
}

function Continue({ last }: { last: LastPlace }) {
  const body = (
    <>
      <span>
        <span className="block text-xs tracking-wide text-stone uppercase">Tiếp tục</span>
        <span className="mt-1 block font-medium">{last.label}</span>
      </span>
      <ChevronRight className="size-5 text-stone" />
    </>
  );
  const className = "mt-8 flex items-center justify-between rounded-md border border-line bg-sheet px-4 py-4";
  if (last.to === "/kana") {
    return (
      <Link to="/kana" search={last.search} className={className}>
        {body}
      </Link>
    );
  }
  if (last.to === "/words") {
    return (
      <Link to="/words" search={last.search} className={className}>
        {body}
      </Link>
    );
  }
  if (last.to === "/grammar") {
    return (
      <Link to="/grammar" search={last.search} className={className}>
        {body}
      </Link>
    );
  }
  if (last.to === "/reading") {
    return (
      <Link to="/reading" search={last.search} className={className}>
        {body}
      </Link>
    );
  }
  if (last.to === "/speaking") {
    return (
      <Link to="/speaking" search={last.search} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <Link to="/exam" search={last.search} className={className}>
      {body}
    </Link>
  );
}

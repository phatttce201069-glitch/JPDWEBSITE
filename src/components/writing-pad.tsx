import { useEffect, useRef, useState } from "react";
import { Eraser, Eye, EyeOff, PenTool, Undo2 } from "lucide-react";

interface WritingPadProps {
  character: string;
  strokesHint?: number;
}

type StrokePoint = { x: number; y: number };

/**
 * Bảng tập viết chữ Nhật (Hiragana, Katakana, Kanji) trực tiếp bằng chuột hoặc cảm ứng.
 * Hỗ trợ lưới chữ thập 4 ô chuẩn tập viết Nhật Bản, chữ mẫu mờ để tô theo, hoàn tác từng nét và xóa nhanh.
 */
export function WritingPad({ character, strokesHint }: WritingPadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const drawingRef = useRef(false);

  const [showGuide, setShowGuide] = useState(true);
  const [strokeCount, setStrokeCount] = useState(0);

  // Xóa bảng mỗi khi đổi chữ
  useEffect(() => {
    strokesRef.current = [];
    setStrokeCount(0);
    redraw();
  }, [character]);

  function getInkColor() {
    if (typeof window === "undefined") return "#1c1915";
    const cssInk = getComputedStyle(document.documentElement).getPropertyValue("--color-ink").trim();
    return cssInk || "#1c1915";
  }

  function redraw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(5, Math.round(rect.width / 42));
    ctx.strokeStyle = getInkColor();

    for (const stroke of strokesRef.current) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x * rect.width, stroke[0].y * rect.height);
      if (stroke.length === 1) {
        ctx.lineTo(stroke[0].x * rect.width + 0.1, stroke[0].y * rect.height + 0.1);
      } else {
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x * rect.width, stroke[i].y * rect.height);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  useEffect(() => {
    redraw();
    window.addEventListener("resize", redraw);
    return () => window.removeEventListener("resize", redraw);
  }, []);

  function pointFromEvent(e: React.PointerEvent<HTMLCanvasElement>): StrokePoint {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = pointFromEvent(e);
    strokesRef.current.push([pt]);
    setStrokeCount(strokesRef.current.length);
    redraw();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const currentStroke = strokesRef.current[strokesRef.current.length - 1];
    if (!currentStroke) return;
    currentStroke.push(pointFromEvent(e));
    redraw();
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }

  function handleUndo() {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redraw();
  }

  function handleClear() {
    strokesRef.current = [];
    setStrokeCount(0);
    redraw();
  }

  return (
    <div className="mt-4 rounded-2xl border border-line bg-sheet p-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
          <PenTool className="size-3.5 text-seal" />
          <span>Bảng tập viết nét</span>
          <span className="rounded bg-paper px-1.5 py-0.5 font-mono text-[11px] font-medium text-stone tabular-nums">
            {strokeCount}
            {strokesHint ? `/${strokesHint}` : ""} nét
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-stone transition-colors hover:text-ink"
            title={showGuide ? "Ẩn chữ mẫu mờ để tự viết theo trí nhớ" : "Hiện chữ mẫu mờ để tô theo"}
          >
            {showGuide ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
            <span>{showGuide ? "Ẩn nét mẫu" : "Hiện nét mẫu"}</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={strokeCount === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2 py-1 text-[11px] font-medium text-stone transition-colors hover:text-ink disabled:opacity-40"
            title="Hoàn tác nét vừa viết"
          >
            <Undo2 className="size-3" />
            <span className="hidden sm:inline">Hoàn tác</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={strokeCount === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2 py-1 text-[11px] font-medium text-stone transition-colors hover:text-seal disabled:opacity-40"
            title="Xóa toàn bộ bảng"
          >
            <Eraser className="size-3" />
            <span>Xóa</span>
          </button>
        </div>
      </div>

      {/* Khung tập viết hình vuông kiểu ô ly Nhật Bản */}
      <div className="relative mx-auto aspect-square w-full max-w-[260px] overflow-hidden rounded-xl border-2 border-dashed border-line bg-paper select-none touch-none">
        {/* Đường chia 4 ô chữ thập */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line/80" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-line/80" />

        {/* Chữ mẫu mờ ở nền để học viên tô theo */}
        {showGuide ? (
          <div
            aria-hidden="true"
            className="jp pointer-events-none absolute inset-0 flex items-center justify-center text-[170px] leading-none font-normal text-stone/18"
          >
            {character}
          </div>
        ) : null}

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 h-full w-full cursor-crosshair touch-none"
        />
      </div>

      <p className="mt-2.5 text-center text-[11px] text-stone">
        Dùng chuột hoặc ngón tay viết trực tiếp lên ô vuông. Tắt <strong>nét mẫu</strong> để tự kiểm tra trí nhớ.
      </p>
    </div>
  );
}

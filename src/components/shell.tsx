import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUp, Moon, Search, Sun } from "lucide-react";
import { bindStudySync } from "@/lib/study/sync";
import { useStudy } from "@/lib/study/store";
import { QuickSearchModal } from "@/components/quick-search-modal";

const THEME_KEY = "sumi-theme";

const LINKS = [
  { to: "/kana" as const, label: "Chữ" },
  { to: "/words" as const, label: "Từ" },
  { to: "/grammar" as const, label: "Ngữ pháp" },
  { to: "/reading" as const, label: "Đọc" },
  { to: "/speaking" as const, label: "Nói" },
  { to: "/exam" as const, label: "Đề" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const navKey = useRouterState({
    select: (state) => {
      const search = new URLSearchParams(state.location.searchStr);
      search.delete("at");
      return `${state.location.pathname}?${search.toString()}`;
    },
  });

  const [dark, setDark] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    function onCustomOpen() {
      setSearchOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("sumi:open-search", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("sumi:open-search", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [navKey]);

  useEffect(() => {
    if (import.meta.env.DEV) return bindStudySync();
    void Promise.resolve(useStudy.persist.rehydrate()).then(() => {
      useStudy.getState().setHydrated(true);
    });
  }, []);

  // Khởi tạo giao diện sáng / tối từ localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      const isDark = saved === "dark";
      setDark(isDark);
      document.documentElement.classList.toggle("dark", isDark);
    } catch {
      // bỏ qua nếu trình duyệt chặn storage
    }
  }, []);

  // Hiện nút quay về đầu trang khi cuộn xuống sâu
  useEffect(() => {
    function onScroll() {
      setShowTop(window.scrollY > 360);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-5">
          <Link to="/" className="display shrink-0 text-2xl tracking-tight text-ink">
            Sumi
          </Link>
          <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
            <nav className="flex items-center gap-0.5 overflow-x-auto no-scrollbar" aria-label="Mục học">
              {LINKS.map((link) => {
                const active = path === link.to || path.startsWith(`${link.to}/`);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={
                      active
                        ? "rounded-md bg-ink px-2 py-2 text-xs font-medium whitespace-nowrap text-paper sm:px-3 sm:text-sm"
                        : "rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap text-stone hover:text-ink sm:px-3 sm:text-sm"
                    }
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Tra cứu nhanh từ vựng, Kanji, ngữ pháp (Ctrl+K)"
              title="Tra cứu nhanh (Ctrl+K)"
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-line/80 bg-sheet px-2 text-xs font-medium text-stone transition-colors hover:border-ink/30 hover:text-ink sm:px-2.5"
            >
              <Search className="size-4" />
              <span className="hidden md:inline">Tra nhanh</span>
              <kbd className="hidden rounded border border-line bg-paper px-1 text-[10px] font-mono text-stone/80 md:inline">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
              title={dark ? "Chế độ sáng" : "Chế độ tối (bảo vệ mắt)"}
              className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line/80 bg-sheet text-stone transition-colors hover:border-ink/30 hover:text-ink"
            >
              {dark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6 pb-36 sm:px-5 sm:py-8">{children}</main>

      <QuickSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {showTop ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Lên đầu trang"
          title="Lên đầu trang"
          className="fixed right-4 bottom-20 z-30 flex size-11 items-center justify-center rounded-full border border-line bg-sheet text-ink shadow-md transition-all hover:border-ink/40 hover:bg-ink hover:text-paper sm:right-6 sm:bottom-8"
        >
          <ArrowUp className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

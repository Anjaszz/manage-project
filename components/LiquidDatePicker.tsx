"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

interface LiquidDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  size?: "sm" | "md";
}

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function parseIsoDate(iso?: string): Date | null {
  if (!iso) return null;
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function formatDisplayDate(iso?: string): string {
  const d = parseIsoDate(iso);
  if (!d) return "";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function LiquidDatePicker({
  value,
  onChange,
  placeholder = "Pilih tanggal",
  required = false,
  size = "md",
}: LiquidDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const today = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      iso: toIsoDate(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }, []);

  const selectedDate = parseIsoDate(value);
  const [viewYear, setViewYear] = useState(
    selectedDate?.getFullYear() ?? today.year
  );
  const [viewMonth, setViewMonth] = useState(
    selectedDate?.getMonth() ?? today.month
  );

  function updatePosition() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverWidth = 288;
    const popoverHeight = 336;
    const gap = 8;

    let top = rect.bottom + gap;
    if (top + popoverHeight > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popoverHeight - gap);
    }

    let left = rect.left;
    if (left + popoverWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popoverWidth - 12);
    }

    setCoords({ top, left });
  }

  function handleToggle() {
    if (!open) {
      const target = parseIsoDate(value);
      setViewYear(target?.getFullYear() ?? today.year);
      setViewMonth(target?.getMonth() ?? today.month);
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    function handleReposition() {
      updatePosition();
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  // Build calendar grid (Monday-first)
  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    // Convert JS Sunday=0..Saturday=6 -> Monday=0..Sunday=6
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const list: {
      day: number;
      monthOffset: -1 | 0 | 1;
      iso: string;
    }[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const d = new Date(viewYear, viewMonth - 1, day);
      list.push({
        day,
        monthOffset: -1,
        iso: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      list.push({
        day,
        monthOffset: 0,
        iso: toIsoDate(viewYear, viewMonth, day),
      });
    }

    const remaining = 42 - list.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(viewYear, viewMonth + 1, day);
      list.push({
        day,
        monthOffset: 1,
        iso: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
      });
    }

    return list;
  }, [viewYear, viewMonth]);

  const displayValue = formatDisplayDate(value);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        className={`glass-input group flex w-full items-center justify-between gap-2 text-left cursor-pointer ${
          size === "sm"
            ? "rounded-xl px-2.5 py-1.5 text-xs"
            : "rounded-2xl px-3.5 py-2.5 text-sm"
        } ${open ? "border-sky-400/75 ring-2 ring-sky-400/20" : ""}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Calendar
            className={`shrink-0 text-sky-400 ${
              size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"
            }`}
          />
          <span
            className={`truncate ${
              displayValue
                ? "font-medium text-[var(--text-primary)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            {displayValue || placeholder}
          </span>
        </span>

        {!required && value ? (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
                onChange("");
              }
            }}
            className="rounded-full p-0.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            title="Hapus tanggal"
          >
            <X className="h-3 w-3" />
          </span>
        ) : null}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: 288,
            }}
            className="glass-modal z-[90] rounded-3xl p-4 shadow-2xl select-none"
          >
            {/* Month / Year Navigation */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={prevMonth}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-[var(--text-primary)] focus:outline-none cursor-pointer"
                >
                  {MONTHS_ID.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-sky-400 focus:outline-none cursor-pointer"
                >
                  {Array.from({ length: 11 }, (_, i) => today.year - 5 + i).map(
                    (y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    )
                  )}
                </select>
              </div>

              <button
                type="button"
                onClick={nextMonth}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:border-sky-400/50 hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Day Headers */}
            <div className="mb-1.5 grid grid-cols-7 text-center">
              {DAYS_ID.map((d) => (
                <span
                  key={d}
                  className="py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]"
                >
                  {d}
                </span>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell) => {
                const isSelected = value === cell.iso;
                const isToday = today.iso === cell.iso;
                const isCurrentMonth = cell.monthOffset === 0;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      onChange(cell.iso);
                      setOpen(false);
                    }}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "glass-btn-primary text-white"
                        : isToday
                        ? "border border-sky-400/60 bg-sky-400/15 text-sky-300"
                        : isCurrentMonth
                        ? "text-[var(--text-primary)] hover:bg-white/10"
                        : "text-[var(--text-muted)]/45 hover:bg-white/5"
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Footer Shortcuts */}
            <div className="mt-3 flex items-center justify-between border-t border-[var(--divider)] pt-2.5">
              <button
                type="button"
                onClick={() => {
                  onChange(today.iso);
                  setOpen(false);
                }}
                className="rounded-xl bg-sky-400/15 border border-sky-400/35 px-3 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-400/25 cursor-pointer"
              >
                Hari Ini
              </button>

              {!required && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="rounded-xl px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                >
                  Kosongkan
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

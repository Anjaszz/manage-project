"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Info, Trash2, X } from "lucide-react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  variant = "danger",
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open || typeof document === "undefined") return null;

  const iconBoxClass =
    variant === "danger"
      ? "bg-rose-500/20 border-rose-400/45 text-rose-300"
      : variant === "warning"
      ? "bg-amber-500/20 border-amber-400/45 text-amber-300"
      : "bg-sky-500/20 border-sky-400/45 text-sky-300";

  const confirmBtnClass =
    variant === "danger"
      ? "bg-gradient-to-r from-rose-500 to-pink-600 border border-rose-300/35 text-white shadow-[0_10px_25px_-8px_rgba(244,63,94,0.65)] hover:brightness-110"
      : variant === "warning"
      ? "bg-gradient-to-r from-amber-500 to-orange-500 border border-amber-200/35 text-white shadow-[0_10px_25px_-8px_rgba(245,158,11,0.55)] hover:brightness-110"
      : "glass-btn-primary";

  async function handleConfirm() {
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-modal w-full max-w-md rounded-3xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${iconBoxClass}`}
            >
              {variant === "danger" ? (
                <Trash2 className="h-5 w-5" />
              ) : variant === "warning" ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <Info className="h-5 w-5" />
              )}
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold tracking-tight">{title}</h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--divider)]">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="glass-pill rounded-2xl px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleConfirm}
            className={`rounded-2xl px-5 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${confirmBtnClass}`}
          >
            {loading ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

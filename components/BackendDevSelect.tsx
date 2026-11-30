"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Plus, Trash2, User } from "lucide-react";
import type { BackendDev } from "@/lib/types";
import { ConfirmModal } from "./ConfirmModal";

interface BackendDevSelectProps {
  backendDevs: BackendDev[];
  value: string | null;
  onChange: (id: string | null) => void;
  onAdd: (name: string) => Promise<BackendDev>;
  onDelete: (id: string) => Promise<void>;
}

export function BackendDevSelect({
  backendDevs,
  value,
  onChange,
  onAdd,
  onDelete,
}: BackendDevSelectProps) {
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BackendDev | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 0, left: 0, width: 280 });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const selected = backendDevs.find((d) => d.id === value) ?? null;

  function updatePosition() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverHeight = 290;
    const gap = 8;

    let top = rect.bottom + gap;
    if (top + popoverHeight > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popoverHeight - gap);
    }

    setCoords({
      top,
      left: rect.left,
      width: Math.max(260, rect.width),
    });
  }

  function handleToggle() {
    if (!open) {
      updatePosition();
      setAddError(null);
      setOpen(true);
    } else {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (deleteTarget) return;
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
      if (e.key === "Escape" && !deleteTarget) setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, deleteTarget]);

  async function handleAddDev() {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setAdding(true);
    setAddError(null);
    try {
      const created = await onAdd(trimmed);
      onChange(created.id);
      setNewName("");
      setOpen(false);
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Gagal menambah nama BE."
      );
    } finally {
      setAdding(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        className={`glass-input flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-sm text-left cursor-pointer ${
          open ? "border-sky-400/75 ring-2 ring-sky-400/20" : ""
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <User className="h-4 w-4 shrink-0 text-amber-400" />
          <span
            className={`truncate ${
              selected
                ? "font-medium text-[var(--text-primary)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            {selected ? selected.name : "Pilih PIC Backend (Opsional)"}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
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
              width: coords.width,
            }}
            className="glass-modal z-[90] rounded-3xl p-3 shadow-2xl space-y-2.5"
          >
            {/* List of Backend Devs */}
            <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                  value === null
                    ? "bg-white/10 text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:bg-white/5"
                }`}
              >
                <span>Tanpa PIC Backend</span>
                {value === null && <Check className="h-3.5 w-3.5 text-emerald-400" />}
              </button>

              {backendDevs.length === 0 ? (
                <div className="px-3 py-2 text-[11px] text-[var(--text-muted)]">
                  Belum ada daftar BE. Tambah nama BE di bawah.
                </div>
              ) : (
                backendDevs.map((dev) => {
                  const active = dev.id === value;
                  return (
                    <div
                      key={dev.id}
                      className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 transition ${
                        active
                          ? "bg-amber-400/15 border border-amber-400/35"
                          : "hover:bg-white/5"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChange(dev.id);
                          setOpen(false);
                        }}
                        className="flex flex-1 items-center gap-2 text-left text-xs font-semibold min-w-0 py-0.5 cursor-pointer"
                      >
                        <User className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span className="truncate">{dev.name}</span>
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400 ml-auto" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(dev);
                        }}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-400 transition cursor-pointer"
                        title={`Hapus ${dev.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Inline Add New BE Dev */}
            <div className="border-t border-[var(--divider)] pt-2.5 space-y-1.5">
              {addError && (
                <div className="text-[11px] text-rose-400 px-1">{addError}</div>
              )}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddDev();
                    }
                  }}
                  placeholder="Tambah nama BE baru..."
                  className="glass-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={adding || !newName.trim()}
                  onClick={handleAddDev}
                  className="glass-btn-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-xl disabled:opacity-50 cursor-pointer"
                  title="Tambah BE"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data BE?"
        description={
          deleteTarget
            ? `Hapus "${deleteTarget.name}" dari daftar PIC Backend? Task yang sebelumnya memakai nama ini tetap aman dan tidak ikut terhapus.`
            : ""
        }
        confirmLabel="Ya, Hapus"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const deletedId = deleteTarget.id;
          await onDelete(deletedId);
          if (value === deletedId) onChange(null);
          setDeleteTarget(null);
        }}
      />
    </>
  );
}

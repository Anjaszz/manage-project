"use client";

import { useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  PenTool,
  FolderGit2,
  GitBranch,
  GitMerge,
  GitPullRequest,
  Globe,
  Image as ImageIcon,
  Pencil,
  Rocket,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  WORKFLOW_STAGES,
  buildPrReviewMessage,
  deriveCurrentStage,
  formatShortDate,
  getFrameworkLabel,
  getPlatformLabel,
  getStageDurationDays,
  getTaskTypeMeta,
  type StageStatus,
  type Task,
  type TaskInput,
} from "@/lib/types";
import { StagePill, StageStatusIcon } from "./StageBadge";
import { ConfirmModal } from "./ConfirmModal";

interface TaskDetailDrawerProps {
  task: Task;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => Promise<void>;
  onQuickUpdate: (id: string, input: TaskInput) => Promise<void>;
}

const NEXT_STATUS: Record<StageStatus, StageStatus> = {
  pending: "in_progress",
  in_progress: "completed",
  completed: "skipped",
  skipped: "pending",
};

const STATUS_LABEL: Record<StageStatus, string> = {
  pending: "Belum",
  in_progress: "Dikerjakan",
  completed: "Selesai",
  skipped: "Di-skip",
};

export function TaskDetailDrawer({
  task,
  onClose,
  onEdit,
  onDelete,
  onQuickUpdate,
}: TaskDetailDrawerProps) {
  const [copiedBranch, setCopiedBranch] = useState(false);
  const [copiedPr, setCopiedPr] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  function toTaskInput(override?: Partial<TaskInput>): TaskInput {
    return {
      project_id: task.project_id,
      be_dev_id: task.be_dev_id ?? null,
      task_type: task.task_type ?? "feature",
      title: task.title,
      description: task.description,
      figma_url: task.figma_url,
      branch_name: task.branch_name,
      pr_url: task.pr_url,
      start_date: task.start_date,
      end_date: task.end_date,
      current_stage: task.current_stage,
      is_deployed_sandbox: task.is_deployed_sandbox,
      sandbox_deployed_at: task.sandbox_deployed_at,
      is_merged_main: task.is_merged_main,
      merged_main_at: task.merged_main_at,
      screenshots: task.screenshots,
      stages: task.stages.map((s) => ({
        stage_key: s.stage_key,
        status: s.status,
        start_date: s.start_date,
        end_date: s.end_date,
        notes: s.notes,
      })),
      ...override,
    };
  }

  async function handleCycleStage(stageKey: string) {
    setBusy(true);
    try {
      const nextStages = WORKFLOW_STAGES.map((def) => {
        const existing = task.stages.find((s) => s.stage_key === def.key);
        const currentStatus: StageStatus = existing?.status ?? "pending";
        if (def.key !== stageKey) {
          return {
            stage_key: def.key,
            status: currentStatus,
            start_date: existing?.start_date ?? null,
            end_date: existing?.end_date ?? null,
            notes: existing?.notes ?? null,
          };
        }
        const nextStatus = NEXT_STATUS[currentStatus];
        return {
          stage_key: def.key,
          status: nextStatus,
          start_date:
            nextStatus === "in_progress" || nextStatus === "completed"
              ? existing?.start_date || today
              : existing?.start_date ?? null,
          end_date:
            nextStatus === "completed"
              ? existing?.end_date || today
              : nextStatus === "in_progress"
              ? null
              : existing?.end_date ?? null,
          notes: existing?.notes ?? null,
        };
      });

      const current_stage = deriveCurrentStage(
        nextStages.map((s) => ({ stage_key: s.stage_key, status: s.status }))
      );

      await onQuickUpdate(
        task.id,
        toTaskInput({
          stages: nextStages,
          current_stage,
          end_date: current_stage === "done" ? task.end_date || today : task.end_date,
        })
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleSandbox() {
    setBusy(true);
    try {
      const next = !task.is_deployed_sandbox;
      await onQuickUpdate(
        task.id,
        toTaskInput({
          is_deployed_sandbox: next,
          sandbox_deployed_at: next ? task.sandbox_deployed_at || today : null,
        })
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleMerged() {
    setBusy(true);
    try {
      const next = !task.is_merged_main;
      await onQuickUpdate(
        task.id,
        toTaskInput({
          is_merged_main: next,
          merged_main_at: next ? task.merged_main_at || today : null,
        })
      );
    } finally {
      setBusy(false);
    }
  }

  function handleCopyBranch() {
    navigator.clipboard?.writeText(task.branch_name);
    setCopiedBranch(true);
    setTimeout(() => setCopiedBranch(false), 1800);
  }

  const totalDays = getStageDurationDays(task.start_date, task.end_date);

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
        onClick={onClose}
      >
        <aside
          onClick={(e) => e.stopPropagation()}
          className="glass-modal flex h-full w-full max-w-2xl flex-col overflow-hidden sm:rounded-l-3xl border-l border-[var(--glass-border-strong)]"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--divider)] px-6 py-4">
            <div className="flex items-center gap-2.5 min-w-0">
              {task.project && (
                <span
                  className="project-pill-dynamic inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold truncate"
                  style={{
                    backgroundColor: `${task.project.accent_color}22`,
                    border: `1px solid ${task.project.accent_color}50`,
                    color: task.project.accent_color,
                  }}
                >
                  <FolderGit2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{task.project.project_name}</span>
                </span>
              )}
              {getPlatformLabel(task.project?.platform_type) && (
                <span className="hidden sm:inline-flex rounded-full bg-sky-400/15 border border-sky-400/35 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                  {getPlatformLabel(task.project?.platform_type)}
                </span>
              )}
              {getFrameworkLabel(
                task.project?.framework,
                task.project?.angular_version,
                task.project?.ionic_version
              ) && (
                <span className="hidden sm:inline-flex rounded-full bg-rose-400/15 border border-rose-400/35 px-2.5 py-1 text-[11px] font-semibold text-rose-300">
                  {getFrameworkLabel(
                    task.project?.framework,
                    task.project?.angular_version,
                    task.project?.ionic_version
                  )}
                </span>
              )}
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  getTaskTypeMeta(task.task_type).colorClass
                }`}
              >
                {getTaskTypeMeta(task.task_type).label}
              </span>
              <StagePill stage={task.current_stage} />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(task)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold hover:border-sky-400/60 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 text-sky-400" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                title="Hapus task"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Title & Description */}
            <div className="space-y-2.5">
              <h2 className="text-xl font-bold tracking-tight leading-snug">
                {task.title}
              </h2>
              {task.description && (
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {task.description}
                </p>
              )}

              {/* Branch & Date Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyBranch}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-mono text-indigo-300 hover:border-indigo-400/50 cursor-pointer"
                  title="Klik untuk copy nama branch"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  {task.branch_name}
                  {copiedBranch ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3 opacity-60" />
                  )}
                </button>

                <span className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                  <Calendar className="h-3.5 w-3.5 text-sky-400" />
                  {formatShortDate(task.start_date)} —{" "}
                  {task.end_date ? formatShortDate(task.end_date) : "Berjalan"}
                  {totalDays && (
                    <span className="ml-1 text-[var(--text-muted)]">
                      ({totalDays} hari)
                    </span>
                  )}
                </span>

                {task.be_dev && (
                  <span className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-amber-300">
                    <User className="h-3.5 w-3.5" />
                    BE: {task.be_dev.name}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Links */}
            <div className="flex flex-wrap gap-2">
              {task.figma_url && (
                <a
                  href={task.figma_url}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-pink-300 hover:border-pink-400/50"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  Buka Figma
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              )}
              {task.project?.repo_url && (
                <a
                  href={task.project.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-sky-300 hover:border-sky-400/50"
                >
                  <FolderGit2 className="h-3.5 w-3.5" />
                  {task.project.repo_name}
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              )}
              {task.project?.sandbox_url && (
                <a
                  href={task.project.sandbox_url}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-teal-300 hover:border-teal-400/50"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  URL Sandbox
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              )}
              {task.project?.live_url && (
                <a
                  href={task.project.live_url}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-300 hover:border-emerald-400/50"
                >
                  <Globe className="h-3.5 w-3.5" />
                  URL Live
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              )}
              {task.pr_url && (
                <a
                  href={task.pr_url}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-purple-300 hover:border-purple-400/50"
                >
                  <GitPullRequest className="h-3.5 w-3.5" />
                  Pull Request
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              )}
              {task.is_deployed_sandbox && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(buildPrReviewMessage(task));
                    setCopiedPr(true);
                    setTimeout(() => setCopiedPr(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500/20 border border-purple-400/45 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/30 transition cursor-pointer"
                >
                  {copiedPr ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Pesan PR Tersalin!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Pesan PR (WA)
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Sandbox & Merge Main Status Cards (Interactive Toggle) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleToggleSandbox}
                className={`glass-pill flex items-center justify-between gap-3 rounded-2xl p-4 text-left transition cursor-pointer ${
                  task.is_deployed_sandbox
                    ? "border-teal-400/50 bg-teal-400/10"
                    : "hover:border-white/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                      task.is_deployed_sandbox
                        ? "bg-teal-400/20 text-teal-300"
                        : "bg-white/5 text-[var(--text-muted)]"
                    }`}
                  >
                    <Rocket className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[var(--text-muted)]">
                      Status Sandbox
                    </div>
                    <div className="text-sm font-bold">
                      {task.is_deployed_sandbox ? "Sudah Naik Sandbox" : "Belum Naik Sandbox"}
                    </div>
                    {task.is_deployed_sandbox && task.sandbox_deployed_at && (
                      <div className="text-[11px] text-teal-300">
                        {formatShortDate(task.sandbox_deployed_at)}
                      </div>
                    )}
                  </div>
                </div>
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Klik ubah
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleToggleMerged}
                className={`glass-pill flex items-center justify-between gap-3 rounded-2xl p-4 text-left transition cursor-pointer ${
                  task.is_merged_main
                    ? "border-emerald-400/50 bg-emerald-400/10"
                    : "hover:border-white/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                      task.is_merged_main
                        ? "bg-emerald-400/20 text-emerald-300"
                        : "bg-white/5 text-[var(--text-muted)]"
                    }`}
                  >
                    <GitMerge className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[var(--text-muted)]">
                      Status Branch Main
                    </div>
                    <div className="text-sm font-bold">
                      {task.is_merged_main ? "Sudah Merge ke Main" : "Belum Merge Main"}
                    </div>
                    {task.is_merged_main && task.merged_main_at && (
                      <div className="text-[11px] text-emerald-300">
                        {formatShortDate(task.merged_main_at)}
                      </div>
                    )}
                  </div>
                </div>
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Klik ubah
                </span>
              </button>
            </div>

            {/* Interactive Per-Stage Timeline */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Timeline Progres per Tahap
                </h3>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Klik status tahap untuk update cepat
                </span>
              </div>

              <div className="relative space-y-2.5 pl-4 before:absolute before:left-[15px] before:top-4 before:bottom-4 before:w-px before:bg-[var(--divider)]">
                {WORKFLOW_STAGES.map((def) => {
                  const st = task.stages.find((s) => s.stage_key === def.key);
                  const status: StageStatus = st?.status ?? "pending";
                  const days = getStageDurationDays(st?.start_date, st?.end_date);

                  return (
                    <div
                      key={def.key}
                      className="glass-pill relative rounded-2xl p-3.5 transition hover:border-[var(--glass-border-strong)]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <div className="mt-0.5">
                            <StageStatusIcon status={status} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold">
                                {def.label}
                              </span>
                              {days && status !== "skipped" && (
                                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                  {days} hari
                                </span>
                              )}
                            </div>

                            {status !== "skipped" &&
                              (st?.start_date || st?.end_date) && (
                                <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                                  {formatShortDate(st?.start_date)} →{" "}
                                  {st?.end_date
                                    ? formatShortDate(st.end_date)
                                    : status === "in_progress"
                                    ? "Sekarang"
                                    : "—"}
                                </div>
                              )}

                            {st?.notes && (
                              <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                                {st.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleCycleStage(def.key)}
                          className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer"
                          style={{
                            backgroundColor:
                              status === "completed"
                                ? "rgba(52, 211, 153, 0.18)"
                                : status === "in_progress"
                                ? `${def.color}28`
                                : "rgba(148, 163, 184, 0.14)",
                            color:
                              status === "completed"
                                ? "#34d399"
                                : status === "in_progress"
                                ? def.color
                                : "var(--text-muted)",
                            border: `1px solid ${
                              status === "completed"
                                ? "rgba(52, 211, 153, 0.4)"
                                : status === "in_progress"
                                ? `${def.color}66`
                                : "rgba(148, 163, 184, 0.25)"
                            }`,
                          }}
                          title="Klik untuk ganti status tahap"
                        >
                          {STATUS_LABEL[status]}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Screenshots Gallery */}
            <div className="space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
                <ImageIcon className="h-3.5 w-3.5" />
                Screenshot ({task.screenshots.length})
              </h3>

              {task.screenshots.length === 0 ? (
                <div className="glass-pill rounded-2xl p-5 text-center text-xs text-[var(--text-muted)]">
                  Belum ada screenshot dilampirkan. Klik tombol <strong>Edit</strong> untuk menambahkan screenshot.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {task.screenshots.map((shot) => (
                    <button
                      key={shot.id}
                      type="button"
                      onClick={() => setLightboxUrl(shot.url)}
                      className="glass-pill group overflow-hidden rounded-2xl text-left cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={shot.url}
                        alt={shot.caption || "Screenshot"}
                        className="h-36 w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="px-3 py-2 text-xs truncate text-[var(--text-secondary)]">
                        {shot.caption || "Screenshot"}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Lightbox Preview */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="glass-pill fixed right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Preview Screenshot"
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Hapus Catatan Task?"
        description={`Task "${task.title}" beserta seluruh riwayat tanggal tahap dan screenshot-nya akan dihapus permanen.`}
        confirmLabel="Ya, Hapus Task"
        variant="danger"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={async () => {
          await onDelete(task.id);
          setConfirmDeleteOpen(false);
          onClose();
        }}
      />
    </>
  );
}

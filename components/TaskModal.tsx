"use client";

import { useRef, useState } from "react";
import {
  Calendar,
  ExternalLink,
  PenTool,
  FolderGit2,
  GitBranch,
  GitMerge,
  GitPullRequest,
  ImagePlus,
  Layers,
  Link2,
  Plus,
  Rocket,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { uploadScreenshotFile } from "@/lib/supabase";
import { LiquidDatePicker } from "./LiquidDatePicker";
import { BackendDevSelect } from "./BackendDevSelect";
import {
  TASK_TYPE_OPTIONS,
  WORKFLOW_STAGES,
  createDefaultStages,
  deriveCurrentStage,
  getFrameworkLabel,
  getPlatformLabel,
  getStageDurationDays,
  type BackendDev,
  type Project,
  type StageInput,
  type StageStatus,
  type Task,
  type TaskInput,
  type TaskScreenshot,
  type TaskType,
} from "@/lib/types";

interface TaskModalProps {
  projects: Project[];
  backendDevs: BackendDev[];
  initial?: Task | null;
  onClose: () => void;
  onSave: (input: TaskInput, editId?: string) => Promise<void>;
  onOpenNewProject: () => void;
  onAddBackendDev: (name: string) => Promise<BackendDev>;
  onDeleteBackendDev: (id: string) => Promise<void>;
}

const STATUS_OPTIONS: { value: StageStatus; label: string }[] = [
  { value: "pending", label: "Belum" },
  { value: "in_progress", label: "Dikerjakan" },
  { value: "completed", label: "Selesai" },
  { value: "skipped", label: "Skip" },
];

export function TaskModal({
  projects,
  backendDevs,
  initial,
  onClose,
  onSave,
  onOpenNewProject,
  onAddBackendDev,
  onDeleteBackendDev,
}: TaskModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [projectId, setProjectId] = useState(
    initial?.project_id ?? projects[0]?.id ?? ""
  );
  const [beDevId, setBeDevId] = useState<string | null>(
    initial?.be_dev_id ?? null
  );
  const [taskType, setTaskType] = useState<TaskType>(
    initial?.task_type ?? "feature"
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [figmaUrl, setFigmaUrl] = useState(initial?.figma_url ?? "");
  const [branchName, setBranchName] = useState(initial?.branch_name ?? "feat/");
  const [prUrl, setPrUrl] = useState(initial?.pr_url ?? "");
  const [startDate, setStartDate] = useState(initial?.start_date ?? today);
  const [endDate, setEndDate] = useState(initial?.end_date ?? "");

  const [isDeployedSandbox, setIsDeployedSandbox] = useState(
    initial?.is_deployed_sandbox ?? false
  );
  const [sandboxDeployedAt, setSandboxDeployedAt] = useState(
    initial?.sandbox_deployed_at ?? ""
  );
  const [isMergedMain, setIsMergedMain] = useState(
    initial?.is_merged_main ?? false
  );
  const [mergedMainAt, setMergedMainAt] = useState(
    initial?.merged_main_at ?? ""
  );

  const [stages, setStages] = useState<StageInput[]>(() => {
    if (initial?.stages?.length) {
      return WORKFLOW_STAGES.map((def) => {
        const found = initial.stages.find((s) => s.stage_key === def.key);
        return {
          stage_key: def.key,
          status: found?.status ?? "pending",
          start_date: found?.start_date ?? "",
          end_date: found?.end_date ?? "",
          notes: found?.notes ?? "",
        };
      });
    }
    return createDefaultStages(today);
  });

  const [screenshots, setScreenshots] = useState<TaskScreenshot[]>(
    initial?.screenshots ?? []
  );
  const [urlInput, setUrlInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedProject = projects.find((p) => p.id === projectId);

  function updateStage(index: number, patch: Partial<StageInput>) {
    setStages((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const next = { ...item, ...patch };
        if (patch.status === "in_progress" && !next.start_date) {
          next.start_date = today;
        }
        if (patch.status === "completed") {
          if (!next.start_date) next.start_date = today;
          if (!next.end_date) next.end_date = today;
        }
        return next;
      })
    );
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      const uploaded: TaskScreenshot[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) continue;
        const url = await uploadScreenshotFile(file);
        uploaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url,
          caption: file.name.replace(/\.[^.]+$/, ""),
          uploaded_at: new Date().toISOString(),
        });
      }
      setScreenshots((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunggah screenshot."
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleAddScreenshotUrl() {
    if (!urlInput.trim()) return;
    setScreenshots((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: urlInput.trim(),
        caption: captionInput.trim() || "Screenshot",
        uploaded_at: new Date().toISOString(),
      },
    ]);
    setUrlInput("");
    setCaptionInput("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) {
      setError("Pilih Master Repo / Project terlebih dahulu.");
      return;
    }
    if (!title.trim() || !branchName.trim()) {
      setError("Judul task dan nama branch wajib diisi.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const current_stage = deriveCurrentStage(
        stages.map((s) => ({ stage_key: s.stage_key, status: s.status }))
      );

      await onSave(
        {
          project_id: projectId,
          be_dev_id: beDevId,
          task_type: taskType,
          title,
          description: description || null,
          figma_url: figmaUrl || null,
          branch_name: branchName,
          pr_url: prUrl || null,
          start_date: startDate,
          end_date: endDate || null,
          current_stage,
          is_deployed_sandbox: isDeployedSandbox,
          sandbox_deployed_at: isDeployedSandbox
            ? sandboxDeployedAt || today
            : null,
          is_merged_main: isMergedMain,
          merged_main_at: isMergedMain ? mergedMainAt || today : null,
          screenshots,
          stages,
        },
        initial?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan task.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-md">
      <div className="glass-modal relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--divider)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-400/20 border border-sky-400/40 text-sky-300">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                {initial ? "Edit Progres Task" : "Catat Task Frontend Baru"}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Lacak detail branch, Figma, tanggal per tahap progres, hingga status Sandbox & Main.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-6"
        >
          {error && (
            <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Section 1: Master Repo Selection */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
                <FolderGit2 className="h-3.5 w-3.5" />
                1. Pilih Master Repo / Project *
              </label>
              <button
                type="button"
                onClick={onOpenNewProject}
                className="inline-flex items-center gap-1 rounded-full bg-sky-400/15 border border-sky-400/35 px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-400/25 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Master Repo
              </button>
            </div>

            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium"
              required
            >
              <option value="" disabled>
                -- Pilih Project / Repository --
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project_name} ({p.repo_name})
                </option>
              ))}
            </select>

            {selectedProject && (
              <div className="glass-pill flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[var(--text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: selectedProject.accent_color }}
                  />
                  {selectedProject.repo_name}
                </span>
                {getPlatformLabel(selectedProject.platform_type) && (
                  <span className="rounded-full bg-sky-400/15 border border-sky-400/35 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                    {getPlatformLabel(selectedProject.platform_type)}
                  </span>
                )}
                {getFrameworkLabel(
                  selectedProject.framework,
                  selectedProject.angular_version,
                  selectedProject.ionic_version
                ) && (
                  <span className="rounded-full bg-rose-400/15 border border-rose-400/35 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                    {getFrameworkLabel(
                      selectedProject.framework,
                      selectedProject.angular_version,
                      selectedProject.ionic_version
                    )}
                  </span>
                )}
                <a
                  href={selectedProject.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                >
                  Repo <ExternalLink className="h-3 w-3" />
                </a>
                {selectedProject.sandbox_url && (
                  <a
                    href={selectedProject.sandbox_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-teal-400 hover:underline"
                  >
                    Sandbox <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {selectedProject.live_url && (
                  <a
                    href={selectedProject.live_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    Live <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </section>

          {/* Section 2: Task Info */}
          <section className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
              2. Detail Task & Git
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  Jenis Task
                </label>
                <div className="flex flex-wrap gap-2">
                  {TASK_TYPE_OPTIONS.map((opt) => {
                    const active = taskType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setTaskType(opt.value);
                          if (!initial) {
                            if (
                              branchName === "feat/" ||
                              branchName === "fix/" ||
                              branchName.trim() === ""
                            ) {
                              setBranchName(opt.branchPrefix);
                            }
                            setStages((prev) =>
                              prev.map((st) => {
                                if (
                                  opt.value === "ui_fix" &&
                                  (st.stage_key === "waiting_be" ||
                                    st.stage_key === "integration") &&
                                  st.status === "pending"
                                ) {
                                  return { ...st, status: "skipped" };
                                }
                                if (
                                  opt.value !== "ui_fix" &&
                                  (st.stage_key === "waiting_be" ||
                                    st.stage_key === "integration") &&
                                  st.status === "skipped" &&
                                  !st.start_date
                                ) {
                                  return { ...st, status: "pending" };
                                }
                                return st;
                              })
                            );
                          }
                        }}
                        className={`rounded-2xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? opt.value === "bugfix"
                              ? "bg-rose-500 text-white shadow-sm"
                              : opt.value === "ui_fix"
                              ? "bg-amber-500 text-white shadow-sm"
                              : "bg-sky-500 text-white shadow-sm"
                            : "glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {taskType === "ui_fix" && !initial && (
                  <p className="mt-1.5 text-[11px] text-amber-300">
                    Tahap Tunggu BE & Integrasi API otomatis di-skip (bisa diaktifkan lagi di bawah jika perlu).
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  Nama Task / Fitur / Bug *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="cth: Fix layout tombol checkout mobile / Redesign halaman promo"
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  Deskripsi Task
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Jelaskan scope task dari UI/UX, catatan teknis, atau endpoint yang diintegrasikan..."
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm resize-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <GitBranch className="h-3.5 w-3.5 text-indigo-400" />
                  Nama Branch *
                </label>
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="feat/nama-fitur"
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <PenTool className="h-3.5 w-3.5 text-pink-400" />
                  Link Figma (Opsional)
                </label>
                <input
                  type="url"
                  value={figmaUrl}
                  onChange={(e) => setFigmaUrl(e.target.value)}
                  placeholder="https://www.figma.com/design/..."
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Calendar className="h-3.5 w-3.5 text-sky-400" />
                  Tanggal Mulai Task *
                </label>
                <LiquidDatePicker
                  value={startDate}
                  onChange={setStartDate}
                  placeholder="Pilih tanggal mulai"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                  Tanggal Selesai Task (Opsional)
                </label>
                <LiquidDatePicker
                  value={endDate}
                  onChange={setEndDate}
                  placeholder="Belum selesai"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <GitPullRequest className="h-3.5 w-3.5 text-purple-400" />
                  Link Pull Request (Opsional)
                </label>
                <input
                  type="url"
                  value={prUrl}
                  onChange={(e) => setPrUrl(e.target.value)}
                  placeholder="https://github.com/org/repo/pull/123"
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  <User className="h-3.5 w-3.5 text-amber-400" />
                  PIC Backend (Opsional)
                </label>
                <BackendDevSelect
                  backendDevs={backendDevs}
                  value={beDevId}
                  onChange={setBeDevId}
                  onAdd={onAddBackendDev}
                  onDelete={onDeleteBackendDev}
                />
              </div>
            </div>
          </section>

          {/* Section 3: Per-Stage Timeline */}
          <section className="space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                3. Timeline & Tanggal per Progres
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Catat tanggal mulai & selesai tiap fase (misal Slicing tgl 2–5, Menunggu BE tgl 5–8, atau pilih Skip jika API BE sudah ready).
              </p>
            </div>

            <div className="space-y-2.5">
              {WORKFLOW_STAGES.map((def, idx) => {
                const st = stages[idx];
                const duration = getStageDurationDays(st.start_date, st.end_date);

                return (
                  <div
                    key={def.key}
                    className="glass-pill rounded-2xl p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: def.color,
                            boxShadow: `0 0 8px ${def.glow}`,
                          }}
                        />
                        <div>
                          <span className="text-sm font-semibold">
                            {idx + 1}. {def.label}
                          </span>
                          {def.optional && (
                            <span className="ml-2 rounded-full bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                              Opsional
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {duration && st.status !== "skipped" && (
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                            {duration} hari
                          </span>
                        )}
                        <div className="flex rounded-xl bg-black/20 p-0.5 border border-[var(--glass-border)]">
                          {STATUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                updateStage(idx, { status: opt.value })
                              }
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                st.status === opt.value
                                  ? "bg-sky-500 text-white shadow-sm"
                                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {st.status !== "skipped" && (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                            Tgl Mulai
                          </label>
                          <LiquidDatePicker
                            size="sm"
                            value={st.start_date ?? ""}
                            onChange={(val) =>
                              updateStage(idx, {
                                start_date: val || null,
                              })
                            }
                            placeholder="Mulai"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                            Tgl Selesai
                          </label>
                          <LiquidDatePicker
                            size="sm"
                            value={st.end_date ?? ""}
                            onChange={(val) =>
                              updateStage(idx, {
                                end_date: val || null,
                              })
                            }
                            placeholder="Selesai"
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                            Catatan Tahap
                          </label>
                          <input
                            type="text"
                            value={st.notes ?? ""}
                            onChange={(e) =>
                              updateStage(idx, { notes: e.target.value })
                            }
                            placeholder={def.description}
                            className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 4: Sandbox & Main Deployment Status */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
              4. Status Rilis (Sandbox & Merge Main)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="glass-pill rounded-2xl p-4 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/15 border border-teal-400/35 text-teal-300">
                      <Rocket className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">
                        Sudah Naik Sandbox?
                      </span>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Tandai jika branch sudah ter-deploy di sandbox
                      </span>
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={isDeployedSandbox}
                    onChange={(e) => {
                      setIsDeployedSandbox(e.target.checked);
                      if (e.target.checked && !sandboxDeployedAt) {
                        setSandboxDeployedAt(today);
                      }
                    }}
                    className="h-5 w-5 accent-teal-400 cursor-pointer"
                  />
                </label>
                {isDeployedSandbox && (
                  <div>
                    <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                      Tanggal Deploy Sandbox
                    </label>
                    <LiquidDatePicker
                      size="sm"
                      value={sandboxDeployedAt}
                      onChange={setSandboxDeployedAt}
                      placeholder="Pilih tanggal deploy"
                    />
                  </div>
                )}
              </div>

              <div className="glass-pill rounded-2xl p-4 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/15 border border-emerald-400/35 text-emerald-300">
                      <GitMerge className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">
                        Sudah Merge ke Main?
                      </span>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Tandai jika PR sudah approved & merged ke main
                      </span>
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={isMergedMain}
                    onChange={(e) => {
                      setIsMergedMain(e.target.checked);
                      if (e.target.checked && !mergedMainAt) {
                        setMergedMainAt(today);
                      }
                    }}
                    className="h-5 w-5 accent-emerald-400 cursor-pointer"
                  />
                </label>
                {isMergedMain && (
                  <div>
                    <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                      Tanggal Merge ke Main
                    </label>
                    <LiquidDatePicker
                      size="sm"
                      value={mergedMainAt}
                      onChange={setMergedMainAt}
                      placeholder="Pilih tanggal merge"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section 5: Optional Screenshots */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
              <ImagePlus className="h-3.5 w-3.5" />
              5. Screenshot Hasil Kerja (Opsional)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Upload File */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="glass-pill flex flex-col items-center justify-center gap-2 rounded-2xl border-dashed p-4 text-center cursor-pointer hover:border-sky-400/60 transition"
              >
                <Upload className="h-5 w-5 text-sky-400" />
                <div className="text-xs font-semibold">
                  {uploading ? "Mengunggah gambar..." : "Upload Screenshot (PNG/JPG/WebP)"}
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Klik untuk pilih gambar dari komputer
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Paste URL */}
              <div className="glass-pill rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Link2 className="h-3.5 w-3.5 text-indigo-400" />
                  Atau Tempel URL Gambar
                </div>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://..."
                  className="glass-input w-full rounded-xl px-3 py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={captionInput}
                    onChange={(e) => setCaptionInput(e.target.value)}
                    placeholder="Keterangan singkat (opsional)"
                    className="glass-input flex-1 rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddScreenshotUrl}
                    className="glass-pill rounded-xl px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 cursor-pointer"
                  >
                    Tambah
                  </button>
                </div>
              </div>
            </div>

            {screenshots.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                {screenshots.map((shot) => (
                  <div
                    key={shot.id}
                    className="glass-pill group relative overflow-hidden rounded-2xl"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={shot.url}
                      alt={shot.caption || "Screenshot"}
                      className="h-28 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                      <span className="truncate text-[11px] text-[var(--text-secondary)]">
                        {shot.caption || "Screenshot"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setScreenshots((prev) =>
                            prev.filter((s) => s.id !== shot.id)
                          )
                        }
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        title="Hapus screenshot"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Footer Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[var(--divider)]">
            <button
              type="button"
              onClick={onClose}
              className="glass-pill rounded-2xl px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="glass-btn-primary rounded-2xl px-6 py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? "Menyimpan..."
                : initial
                ? "Simpan Perubahan"
                : "Simpan Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

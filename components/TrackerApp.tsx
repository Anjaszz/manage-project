"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  PenTool,
  FolderGit2,
  GitBranch,
  GitMerge,
  Globe,
  Hourglass,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Moon,
  Plus,
  Rocket,
  Search,
  GraphHub,
  Sun,
  User,
} from "lucide-react";
import {
  createBackendDev,
  createProject,
  createTask,
  deleteBackendDev,
  deleteProject,
  deleteTask,
  fetchBackendDevs,
  fetchProjects,
  fetchTasks,
  updateProject,
  updateTask,
} from "@/lib/repository";
import {
  TASK_TYPE_OPTIONS,
  WORKFLOW_STAGES,
  buildPrReviewMessage,
  formatCompactDate,
  getFrameworkLabel,
  getPlatformLabel,
  getTaskQuickActions,
  getTaskTypeMeta,
  type BackendDev,
  type Project,
  type ProjectInput,
  type QuickStageAction,
  type Task,
  type TaskCurrentStage,
  type TaskInput,
  type TaskType,
} from "@/lib/types";
import { MasterRepoView } from "./MasterRepoView";
import { ProjectModal } from "./ProjectModal";
import { MiniPipeline, StagePill } from "./StageBadge";
import { TaskDetailDrawer } from "./TaskDetailDrawer";
import { TaskModal } from "./TaskModal";

type ActiveTab = "tasks" | "repos";
type ReleaseFilter = "all" | "on_progress" | "not_sandbox" | "sandbox" | "merged";
type ViewMode = "grid" | "list";

export function TrackerApp() {
  const [mounted, setMounted] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [backendDevs, setBackendDevs] = useState<BackendDev[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("tasks");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Filters
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState<"all" | TaskCurrentStage>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | TaskType>("all");
  const [releaseFilter, setReleaseFilter] = useState<ReleaseFilter>("on_progress");

  // Modals & Drawer
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [advancingTaskId, setAdvancingTaskId] = useState<string | null>(null);
  const [copiedPrTaskId, setCopiedPrTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }

  useEffect(() => {
    let active = true;
    const savedTheme = window.localStorage.getItem("fetrack_theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
    queueMicrotask(() => {
      if (!active) return;
      setMounted(true);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
      }
    });

    (async () => {
      try {
        const [projData, taskData, beData] = await Promise.all([
          fetchProjects(),
          fetchTasks(),
          fetchBackendDevs().catch(() => [] as BackendDev[]),
        ]);
        if (!active) return;
        setProjects(projData);
        setTasks(taskData);
        setBackendDevs(beData);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data. Pastikan skema Supabase sudah dijalankan."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("fetrack_theme", next);
  }

  // Stats
  const stats = useMemo(() => {
    const total = tasks.length;
    const active = tasks.filter((t) => !t.is_merged_main).length;
    const waitingBe = tasks.filter(
      (t) => t.current_stage === "waiting_be" && !t.is_merged_main
    ).length;
    const sandbox = tasks.filter(
      (t) => t.is_deployed_sandbox && !t.is_merged_main
    ).length;
    const merged = tasks.filter((t) => t.is_merged_main).length;
    return { total, active, waitingBe, sandbox, merged };
  }, [tasks]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (projectFilter !== "all" && task.project_id !== projectFilter) {
        return false;
      }
      if (stageFilter !== "all" && task.current_stage !== stageFilter) {
        return false;
      }
      if (typeFilter !== "all" && (task.task_type ?? "feature") !== typeFilter) {
        return false;
      }
      if (releaseFilter === "on_progress" && task.is_merged_main) {
        return false;
      }
      if (
        releaseFilter === "not_sandbox" &&
        (task.is_deployed_sandbox || task.is_merged_main)
      ) {
        return false;
      }
      if (
        releaseFilter === "sandbox" &&
        (!task.is_deployed_sandbox || task.is_merged_main)
      ) {
        return false;
      }
      if (releaseFilter === "merged" && !task.is_merged_main) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          task.title.toLowerCase().includes(q) ||
          task.branch_name.toLowerCase().includes(q) ||
          (task.description ?? "").toLowerCase().includes(q) ||
          (task.project?.project_name ?? "").toLowerCase().includes(q) ||
          (task.project?.repo_name ?? "").toLowerCase().includes(q) ||
          (task.be_dev?.name ?? "").toLowerCase().includes(q) ||
          getTaskTypeMeta(task.task_type).label.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [tasks, projectFilter, stageFilter, typeFilter, releaseFilter, search]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  // Handlers
  async function handleSaveProject(input: ProjectInput, editId?: string) {
    if (editId) {
      const updated = await updateProject(editId, input);
      setProjects((prev) => prev.map((p) => (p.id === editId ? updated : p)));
      setTasks((prev) =>
        prev.map((t) =>
          t.project_id === editId ? { ...t, project: updated } : t
        )
      );
      showToast("Master Repo berhasil diperbarui");
    } else {
      const created = await createProject(input);
      setProjects((prev) => [created, ...prev]);
      showToast("Master Repo baru ditambahkan");
    }
  }

  async function handleDeleteProject(id: string) {
    await deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setTasks((prev) => prev.filter((t) => t.project_id !== id));
    if (projectFilter === id) setProjectFilter("all");
    showToast("Master Repo dihapus");
  }

  async function handleSaveTask(input: TaskInput, editId?: string) {
    if (editId) {
      const updated = await updateTask(editId, input);
      setTasks((prev) => prev.map((t) => (t.id === editId ? updated : t)));
      showToast("Progres task diperbarui");
    } else {
      const created = await createTask(input);
      setTasks((prev) => [created, ...prev]);
      showToast("Task baru berhasil dicatat");
    }
  }

  async function handleDeleteTask(id: string) {
    await deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast("Task dihapus");
  }

  async function handleAddBackendDev(name: string): Promise<BackendDev> {
    const created = await createBackendDev(name);
    setBackendDevs((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    );
    showToast(`PIC BE "${created.name}" ditambahkan`);
    return created;
  }

  async function handleDeleteBackendDev(id: string): Promise<void> {
    await deleteBackendDev(id);
    setBackendDevs((prev) => prev.filter((d) => d.id !== id));
    setTasks((prev) =>
      prev.map((t) =>
        t.be_dev_id === id ? { ...t, be_dev_id: null, be_dev: null } : t
      )
    );
    showToast("Data BE dihapus");
  }

  async function handleQuickStageAction(
    task: Task,
    action: QuickStageAction
  ) {
    if (advancingTaskId === task.id) return;
    setAdvancingTaskId(task.id);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const nextInput = action.apply(task, today);
      const updated = await updateTask(task.id, nextInput);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      showToast(action.toastMessage);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memperbarui tahap task"
      );
    } finally {
      setAdvancingTaskId(null);
    }
  }

  function handleCopyPrMessage(task: Task) {
    const message = buildPrReviewMessage(task);
    navigator.clipboard?.writeText(message);
    setCopiedPrTaskId(task.id);
    showToast("Pesan Request Review PR berhasil disalin!");
    setTimeout(() => {
      setCopiedPrTaskId((prev) => (prev === task.id ? null : prev));
    }, 2200);
  }

  if (!mounted) {
    return (
      <main
        className="min-h-screen flex items-center justify-center"
        suppressHydrationWarning
      />
    );
  }

  return (
    <div className="relative min-h-screen pb-24 lg:pb-8">
      {/* Animated Liquid Glass Aurora Background */}
      <div className="liquid-canvas" aria-hidden="true">
        <div className="liquid-orb liquid-orb-1" />
        <div className="liquid-orb liquid-orb-2" />
        <div className="liquid-orb liquid-orb-3" />
      </div>

      {/* Main Shell */}
      <div className="relative z-10 mx-auto flex max-w-[1440px] gap-5 px-4 py-4 sm:px-6 sm:py-6">
        {/* Desktop Floating Glass Sidebar */}
        <aside className="hidden lg:flex lg:w-68 lg:shrink-0 flex-col justify-between glass-panel rounded-3xl p-5 sticky top-6 h-[calc(100vh-3rem)]">
          <div className="space-y-6 overflow-y-auto pr-1">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl glass-btn-primary">
                <GraphHub className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-extrabold tracking-tight">
                  FE Track
                </h1>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Frontend Progress Log
                </p>
              </div>
            </div>

            {/* Primary Navigation */}
            <nav className="space-y-1.5">
              <button
                type="button"
                onClick={() => setActiveTab("tasks")}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  activeTab === "tasks"
                    ? "bg-sky-400/20 text-sky-300 border border-sky-400/40"
                    : "text-[var(--text-secondary)] hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <LayoutGrid className="h-4 w-4" />
                  Progres Task
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">
                  {tasks.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("repos")}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                  activeTab === "repos"
                    ? "bg-sky-400/20 text-sky-300 border border-sky-400/40"
                    : "text-[var(--text-secondary)] hover:bg-white/5"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <FolderGit2 className="h-4 w-4" />
                  Master Repo
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">
                  {projects.length}
                </span>
              </button>
            </nav>

            {/* Quick Project Filter */}
            <div className="space-y-2 pt-2 border-t border-[var(--divider)]">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Filter Project
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setProjectModalOpen(true);
                  }}
                  className="text-sky-400 hover:text-sky-300 cursor-pointer"
                  title="Tambah Master Repo"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setProjectFilter("all");
                    setActiveTab("tasks");
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                    projectFilter === "all" && activeTab === "tasks"
                      ? "bg-white/10 text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:bg-white/5"
                  }`}
                >
                  <span>Semua Project</span>
                  <span>{tasks.length}</span>
                </button>
                {projects.map((p) => {
                  const count = tasks.filter((t) => t.project_id === p.id).length;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setProjectFilter(p.id);
                        setActiveTab("tasks");
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                        projectFilter === p.id && activeTab === "tasks"
                          ? "bg-white/10 text-[var(--text-primary)]"
                          : "text-[var(--text-muted)] hover:bg-white/5"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: p.accent_color }}
                        />
                        <span className="truncate">{p.project_name}</span>
                      </span>
                      <span className="shrink-0">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="space-y-2.5 pt-4 border-t border-[var(--divider)]">
            <button
              type="button"
              onClick={toggleTheme}
              className="glass-pill flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-semibold hover:border-sky-400/50 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {theme === "dark" ? (
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-indigo-500" />
                )}
                {theme === "dark" ? "Light Liquid Glass" : "Dark Liquid Glass"}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-5">
          {/* Top Header Bar */}
          <header className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex lg:hidden h-10 w-10 items-center justify-center rounded-2xl glass-btn-primary">
                <GraphHub className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  {activeTab === "tasks"
                    ? "Catatan Progres Frontend"
                    : "Master Repository"}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Figma → Slicing → Cek API BE → Integrasi → Sandbox → PR Merge Main
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="lg:hidden glass-pill flex h-10 w-10 items-center justify-center rounded-2xl cursor-pointer"
                title="Ganti Tema"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-amber-300" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-500" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setProjectModalOpen(true);
                }}
                className="glass-pill hidden sm:inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold hover:border-sky-400/50 cursor-pointer"
              >
                <FolderGit2 className="h-4 w-4 text-sky-400" />
                + Master Repo
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalOpen(true);
                }}
                className="glass-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Catat Task
              </button>
            </div>
          </header>

          {error && (
            <div className="glass-panel rounded-2xl border-rose-400/40 bg-rose-500/15 px-5 py-3.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          {activeTab === "repos" ? (
            <MasterRepoView
              projects={projects}
              tasks={tasks}
              onAdd={() => {
                setEditingProject(null);
                setProjectModalOpen(true);
              }}
              onEdit={(project) => {
                setEditingProject(project);
                setProjectModalOpen(true);
              }}
              onDelete={handleDeleteProject}
              onSelectProjectTasks={(pid) => {
                setProjectFilter(pid);
                setActiveTab("tasks");
              }}
            />
          ) : (
            <>
              {/* Stats Overview Cards */}
              <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                <StatCard
                  label="On Progress"
                  value={stats.active}
                  icon={<Clock className="h-4 w-4 text-indigo-400" />}
                  active={releaseFilter === "on_progress"}
                  onClick={() => {
                    setStageFilter("all");
                    setReleaseFilter(
                      releaseFilter === "on_progress" ? "all" : "on_progress"
                    );
                  }}
                />
                <StatCard
                  label="Menunggu BE"
                  value={stats.waitingBe}
                  icon={<Hourglass className="h-4 w-4 text-amber-400" />}
                  active={stageFilter === "waiting_be"}
                  onClick={() => {
                    setReleaseFilter("all");
                    setStageFilter(
                      stageFilter === "waiting_be" ? "all" : "waiting_be"
                    );
                  }}
                />
                <StatCard
                  label="Naik Sandbox"
                  value={stats.sandbox}
                  icon={<Rocket className="h-4 w-4 text-teal-400" />}
                  active={releaseFilter === "sandbox"}
                  onClick={() => {
                    setStageFilter("all");
                    setReleaseFilter(
                      releaseFilter === "sandbox" ? "all" : "sandbox"
                    );
                  }}
                />
                <StatCard
                  label="Merged Main"
                  value={stats.merged}
                  icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  active={releaseFilter === "merged"}
                  onClick={() => {
                    setStageFilter("all");
                    setReleaseFilter(
                      releaseFilter === "merged" ? "all" : "merged"
                    );
                  }}
                />
                <StatCard
                  label="Total Task"
                  value={stats.total}
                  icon={<LayoutGrid className="h-4 w-4 text-sky-400" />}
                  active={stageFilter === "all" && releaseFilter === "all"}
                  onClick={() => {
                    setStageFilter("all");
                    setReleaseFilter("all");
                  }}
                />
              </section>

              {/* Search & Filter Toolbar */}
              <section className="glass-panel flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-3xl p-4">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama task, branch, atau nama repo..."
                    className="glass-input w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={projectFilter}
                    onChange={(e) => setProjectFilter(e.target.value)}
                    className="glass-input rounded-2xl px-3 py-2 text-xs font-medium"
                  >
                    <option value="all">Semua Repo</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.project_name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={stageFilter}
                    onChange={(e) =>
                      setStageFilter(e.target.value as "all" | TaskCurrentStage)
                    }
                    className="glass-input rounded-2xl px-3 py-2 text-xs font-medium"
                  >
                    <option value="all">Semua Tahap</option>
                    {WORKFLOW_STAGES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                    <option value="done">Selesai</option>
                  </select>

                  <select
                    value={typeFilter}
                    onChange={(e) =>
                      setTypeFilter(e.target.value as "all" | TaskType)
                    }
                    className="glass-input rounded-2xl px-3 py-2 text-xs font-medium"
                  >
                    <option value="all">Semua Jenis</option>
                    {TASK_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <div className="glass-pill flex rounded-2xl p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`rounded-xl p-1.5 cursor-pointer ${
                        viewMode === "grid"
                          ? "bg-sky-500 text-white"
                          : "text-[var(--text-muted)]"
                      }`}
                      title="Tampilan Grid"
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      className={`rounded-xl p-1.5 cursor-pointer ${
                        viewMode === "list"
                          ? "bg-sky-500 text-white"
                          : "text-[var(--text-muted)]"
                      }`}
                      title="Tampilan List"
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Tasks Grid / List */}
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="glass-panel h-56 animate-pulse rounded-3xl"
                    />
                  ))}
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
                  <GraphHub className="mx-auto h-10 w-10 text-sky-400/75" />
                  <h3 className="text-base font-bold">
                    {tasks.length === 0
                      ? "Belum ada catatan progres kerja"
                      : "Tidak ada task yang sesuai filter"}
                  </h3>
                  <p className="mx-auto max-w-md text-xs text-[var(--text-muted)]">
                    Mulai catat task frontend Anda lengkap dengan link Figma, nama branch, tanggal per fase, hingga status deploy Sandbox & Merge ke Main.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setTaskModalOpen(true);
                    }}
                    className="glass-btn-primary mt-2 inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Catat Task Pertama
                  </button>
                </div>
              ) : (
                <section
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 md:grid-cols-2 gap-4"
                      : "space-y-3"
                  }
                >
                  {filteredTasks.map((task) => {
                    const activeStageObj = task.stages.find(
                      (s) => s.status === "in_progress"
                    );
                    const quickActions = getTaskQuickActions(task);
                    const isAdvancing = advancingTaskId === task.id;

                    return (
                      <article
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="glass-card group cursor-pointer rounded-3xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          {/* Top Row: Project & Stage */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {task.project ? (
                                <span
                                  className="project-pill-dynamic inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                                  style={{
                                    backgroundColor: `${task.project.accent_color}22`,
                                    border: `1px solid ${task.project.accent_color}50`,
                                    color: task.project.accent_color,
                                  }}
                                >
                                  <FolderGit2 className="h-3 w-3" />
                                  {task.project.project_name}
                                </span>
                              ) : (
                                <span className="text-xs text-[var(--text-muted)]">
                                  Tanpa Project
                                </span>
                              )}
                              {getPlatformLabel(task.project?.platform_type) && (
                                <span className="rounded-full bg-sky-400/15 border border-sky-400/35 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                                  {getPlatformLabel(task.project?.platform_type)}
                                </span>
                              )}
                              {getFrameworkLabel(
                                task.project?.framework,
                                task.project?.angular_version,
                                task.project?.ionic_version
                              ) && (
                                <span className="rounded-full bg-rose-400/15 border border-rose-400/35 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                                  {getFrameworkLabel(
                                    task.project?.framework,
                                    task.project?.angular_version,
                                    task.project?.ionic_version
                                  )}
                                </span>
                              )}
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  getTaskTypeMeta(task.task_type).colorClass
                                }`}
                              >
                                {getTaskTypeMeta(task.task_type).label}
                              </span>
                            </div>
                            <StagePill stage={task.current_stage} />
                          </div>

                          {/* Title & Description */}
                          <div>
                            <h3 className="text-base font-bold leading-snug group-hover:text-sky-300 transition">
                              {task.title}
                            </h3>
                            {task.description && (
                              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                                {task.description}
                              </p>
                            )}
                          </div>

                          {/* Branch & Quick Links */}
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1 font-mono text-indigo-300">
                              <GitBranch className="h-3 w-3" />
                              {task.branch_name}
                            </span>

                            {task.be_dev && (
                              <span className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1 font-semibold text-amber-300">
                                <User className="h-3 w-3" />
                                BE: {task.be_dev.name}
                              </span>
                            )}

                            {task.figma_url && (
                              <a
                                href={task.figma_url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-pink-300 hover:border-pink-400/50"
                              >
                                <PenTool className="h-3 w-3" />
                                Figma
                                <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                              </a>
                            )}

                            {task.project?.sandbox_url && (
                              <a
                                href={task.project.sandbox_url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-teal-300 hover:border-teal-400/50"
                              >
                                <Rocket className="h-3 w-3" />
                                Sandbox
                              </a>
                            )}

                            {task.project?.live_url && (
                              <a
                                href={task.project.live_url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-emerald-300 hover:border-emerald-400/50"
                              >
                                <Globe className="h-3 w-3" />
                                Live
                              </a>
                            )}

                            {task.screenshots.length > 0 && (
                              <span className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[var(--text-secondary)]">
                                <ImageIcon className="h-3 w-3 text-sky-400" />
                                {task.screenshots.length}
                              </span>
                            )}
                          </div>

                          {/* 6-Step Mini Pipeline */}
                          <div className="pt-1">
                            <MiniPipeline stages={task.stages} />
                          </div>

                          {/* One-Click Quick Next Stage Action(s) & Copy PR Review */}
                          {(quickActions.length > 0 ||
                            task.is_deployed_sandbox) && (
                            <div
                              className="flex flex-wrap items-center gap-2 pt-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {quickActions.map((action) => {
                                const btnClass =
                                  action.variant === "emerald"
                                    ? "bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 hover:bg-emerald-500/30"
                                    : action.variant === "amber"
                                    ? "bg-amber-500/20 border border-amber-400/45 text-amber-300 hover:bg-amber-500/30"
                                    : "bg-sky-500/20 border border-sky-400/45 text-sky-300 hover:bg-sky-500/30";

                                return (
                                  <button
                                    key={action.id}
                                    type="button"
                                    disabled={isAdvancing}
                                    onClick={() =>
                                      handleQuickStageAction(task, action)
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${btnClass}`}
                                  >
                                    {isAdvancing ? (
                                      <span>Menyimpan...</span>
                                    ) : (
                                      <>
                                        <span>{action.label}</span>
                                        {action.variant === "emerald" ? (
                                          <Check className="h-3.5 w-3.5" />
                                        ) : (
                                          <ArrowRight className="h-3.5 w-3.5" />
                                        )}
                                      </>
                                    )}
                                  </button>
                                );
                              })}

                              {task.is_deployed_sandbox && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyPrMessage(task)}
                                  className="inline-flex items-center gap-1.5 rounded-2xl bg-purple-500/20 border border-purple-400/45 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/30 transition cursor-pointer"
                                  title="Copy format pesan Request Review PR untuk grup WA"
                                >
                                  {copiedPrTaskId === task.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                      <span>Pesan PR Tersalin!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      <span>Copy Pesan PR</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Footer: Dates + Sandbox & Main Badges */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--divider)] pt-3 text-[11px]">
                          <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                            <Calendar className="h-3.5 w-3.5 text-sky-400" />
                            <span>
                              {formatCompactDate(task.start_date)} –{" "}
                              {task.end_date
                                ? formatCompactDate(task.end_date)
                                : "Berjalan"}
                            </span>
                            {activeStageObj?.start_date && (
                              <span className="hidden sm:inline text-[var(--text-muted)]">
                                • Mulai tahap ini:{" "}
                                {formatCompactDate(activeStageObj.start_date)}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                                task.is_deployed_sandbox
                                  ? "bg-teal-400/15 border border-teal-400/40 text-teal-300"
                                  : "bg-white/5 border border-white/10 text-[var(--text-muted)]"
                              }`}
                            >
                              <Rocket className="h-3 w-3" />
                              {task.is_deployed_sandbox
                                ? "Sandbox ✓"
                                : "Belum Sandbox"}
                            </span>

                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                                task.is_merged_main
                                  ? "bg-emerald-400/15 border border-emerald-400/40 text-emerald-300"
                                  : "bg-white/5 border border-white/10 text-[var(--text-muted)]"
                              }`}
                            >
                              <GitMerge className="h-3 w-3" />
                              {task.is_merged_main ? "Main ✓" : "Belum Merge"}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Floating Liquid Glass Bottom Dock */}
      <nav className="lg:hidden fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 glass-modal rounded-full px-3 py-2">
        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
            activeTab === "tasks"
              ? "bg-sky-500 text-white"
              : "text-[var(--text-secondary)]"
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          Task
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setTaskModalOpen(true);
          }}
          className="glass-btn-primary flex h-10 w-10 items-center justify-center rounded-full cursor-pointer"
          aria-label="Tambah Task"
        >
          <Plus className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("repos")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
            activeTab === "repos"
              ? "bg-sky-500 text-white"
              : "text-[var(--text-secondary)]"
          }`}
        >
          <FolderGit2 className="h-4 w-4" />
          Master Repo
        </button>
      </nav>

      {/* Task Detail Slide-Over */}
      {selectedTask && (
        <TaskDetailDrawer
          task={selectedTask}
          onClose={() => setSelectedTaskId(null)}
          onEdit={(t) => {
            setSelectedTaskId(null);
            setEditingTask(t);
            setTaskModalOpen(true);
          }}
          onDelete={handleDeleteTask}
          onQuickUpdate={async (id, input) => {
            const updated = await updateTask(id, input);
            setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
            showToast("Status diperbarui");
          }}
        />
      )}

      {/* Task Add/Edit Modal */}
      {taskModalOpen && (
        <TaskModal
          projects={projects}
          backendDevs={backendDevs}
          initial={editingTask}
          onClose={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
          onOpenNewProject={() => {
            setEditingProject(null);
            setProjectModalOpen(true);
          }}
          onAddBackendDev={handleAddBackendDev}
          onDeleteBackendDev={handleDeleteBackendDev}
        />
      )}

      {/* Master Repo Add/Edit Modal */}
      {projectModalOpen && (
        <ProjectModal
          initial={editingProject}
          onClose={() => {
            setProjectModalOpen(false);
            setEditingProject(null);
          }}
          onSave={handleSaveProject}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="glass-modal fixed bottom-20 lg:bottom-6 right-6 z-[70] flex items-center gap-2 rounded-2xl border-sky-400/45 px-4 py-3 text-xs font-semibold text-sky-200 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  active,
  onClick,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`glass-card flex flex-col justify-between rounded-3xl p-4 text-left cursor-pointer ${
        active ? "ring-2 ring-sky-400/60" : ""
      }`}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {label}
        </span>
        <span className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl">
          {icon}
        </span>
      </span>
      <span className="mt-3 block text-2xl font-extrabold tracking-tight">
        {value}
      </span>
    </button>
  );
}

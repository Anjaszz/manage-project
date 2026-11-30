"use client";

import { useState } from "react";
import {
  Cpu,
  ExternalLink,
  FolderGit2,
  GitPullRequest,
  Globe,
  MonitorSmartphone,
  Pencil,
  Plus,
  Rocket,
  Search,
  Trash2,
} from "lucide-react";
import {
  getFrameworkLabel,
  getPlatformLabel,
  type Project,
  type Task,
} from "@/lib/types";
import { ConfirmModal } from "./ConfirmModal";

interface MasterRepoViewProps {
  projects: Project[];
  tasks: Task[];
  onAdd: () => void;
  onEdit: (project: Project) => void;
  onDelete: (id: string) => Promise<void>;
  onSelectProjectTasks: (projectId: string) => void;
}

export function MasterRepoView({
  projects,
  tasks,
  onAdd,
  onEdit,
  onDelete,
  onSelectProjectTasks,
}: MasterRepoViewProps) {
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.project_name.toLowerCase().includes(q) ||
      p.repo_name.toLowerCase().includes(q) ||
      (p.description ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Header & Search */}
      <div className="glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Master Repository & Project
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Kelola daftar repo, URL Sandbox, dan URL Live agar saat input task tinggal pilih saja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari project atau repo..."
              className="glass-input w-full rounded-2xl py-2 pl-10 pr-3.5 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="glass-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah Repo
          </button>
        </div>
      </div>

      {/* Repo Cards */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <FolderGit2 className="mx-auto h-10 w-10 text-sky-400/70" />
          <div className="text-sm font-semibold">
            {projects.length === 0
              ? "Belum ada Master Repo"
              : "Tidak ada repo yang cocok dengan pencarian"}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Tambahkan repository project pertama Anda untuk mulai mencatat progres kerja.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((project) => {
            const projectTasks = tasks.filter(
              (t) => t.project_id === project.id
            );
            const mergedCount = projectTasks.filter(
              (t) => t.is_merged_main
            ).length;

            return (
              <div
                key={project.id}
                className="glass-card flex flex-col justify-between rounded-3xl p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                        style={{
                          backgroundColor: `${project.accent_color}22`,
                          border: `1px solid ${project.accent_color}55`,
                          color: project.accent_color,
                        }}
                      >
                        <FolderGit2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold">
                          {project.project_name}
                        </h3>
                        <p className="truncate font-mono text-xs text-[var(--text-muted)]">
                          {project.repo_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(project)}
                        className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-sky-400 cursor-pointer"
                        title="Edit Master Repo"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(project)}
                        className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                        title="Hapus Master Repo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Platform, Framework & Last PR Badges */}
                  {(project.platform_type ||
                    project.framework ||
                    project.last_pr_number) && (
                    <div className="flex flex-wrap gap-1.5">
                      {getPlatformLabel(project.platform_type) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/15 border border-sky-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                          <MonitorSmartphone className="h-3 w-3" />
                          {getPlatformLabel(project.platform_type)}
                        </span>
                      )}
                      {getFrameworkLabel(
                        project.framework,
                        project.angular_version,
                        project.ionic_version
                      ) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-400/15 border border-rose-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                          <Cpu className="h-3 w-3" />
                          {getFrameworkLabel(
                            project.framework,
                            project.angular_version,
                            project.ionic_version
                          )}
                        </span>
                      )}
                      {project.last_pr_number ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-400/15 border border-purple-400/35 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-purple-300">
                          <GitPullRequest className="h-3 w-3" />
                          Last PR #{project.last_pr_number}
                        </span>
                      ) : null}
                    </div>
                  )}

                  {/* Quick Environment Links */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:border-sky-400/50"
                    >
                      <FolderGit2 className="h-3.5 w-3.5" />
                      Repository
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>

                    {project.sandbox_url && (
                      <a
                        href={project.sandbox_url}
                        target="_blank"
                        rel="noreferrer"
                        className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-teal-300 hover:border-teal-400/50"
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        Sandbox
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    )}

                    {project.live_url && (
                      <a
                        href={project.live_url}
                        target="_blank"
                        rel="noreferrer"
                        className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:border-emerald-400/50"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Live
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Footer Stats */}
                <div className="flex items-center justify-between border-t border-[var(--divider)] pt-3 text-xs">
                  <div className="text-[var(--text-muted)]">
                    <span className="font-bold text-[var(--text-primary)]">
                      {projectTasks.length}
                    </span>{" "}
                    task •{" "}
                    <span className="font-semibold text-emerald-400">
                      {mergedCount}
                    </span>{" "}
                    merged
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectProjectTasks(project.id)}
                    className="font-semibold text-sky-400 hover:underline cursor-pointer"
                  >
                    Lihat Task →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Master Repo?"
        description={
          deleteTarget
            ? `Anda yakin ingin menghapus "${deleteTarget.project_name}" (${deleteTarget.repo_name})? Semua task yang terhubung ke repo ini juga akan ikut terhapus permanen.`
            : ""
        }
        confirmLabel="Ya, Hapus Repo"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDelete(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  Cpu,
  FolderGit2,
  GitPullRequest,
  Globe,
  Link2,
  MonitorSmartphone,
  Rocket,
  X,
} from "lucide-react";
import {
  FRAMEWORK_OPTIONS,
  PLATFORM_OPTIONS,
  PROJECT_COLORS,
  type FrameworkType,
  type PlatformType,
  type Project,
  type ProjectInput,
} from "@/lib/types";

interface ProjectModalProps {
  initial?: Project | null;
  onClose: () => void;
  onSave: (input: ProjectInput, editId?: string) => Promise<void>;
}

export function ProjectModal({ initial, onClose, onSave }: ProjectModalProps) {
  const [projectName, setProjectName] = useState(initial?.project_name ?? "");
  const [repoName, setRepoName] = useState(initial?.repo_name ?? "");
  const [repoUrl, setRepoUrl] = useState(initial?.repo_url ?? "");
  const [sandboxUrl, setSandboxUrl] = useState(initial?.sandbox_url ?? "");
  const [liveUrl, setLiveUrl] = useState(initial?.live_url ?? "");
  const [platformType, setPlatformType] = useState<PlatformType | null>(
    initial?.platform_type ?? null
  );
  const [framework, setFramework] = useState<FrameworkType | null>(
    initial?.framework ?? null
  );
  const [angularVersion, setAngularVersion] = useState(
    initial?.angular_version ?? ""
  );
  const [ionicVersion, setIonicVersion] = useState(
    initial?.ionic_version ?? ""
  );
  const [lastPrNumber, setLastPrNumber] = useState(
    initial?.last_pr_number ? String(initial.last_pr_number) : ""
  );
  const [accentColor, setAccentColor] = useState(
    initial?.accent_color ?? PROJECT_COLORS[0]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!projectName.trim() || !repoName.trim() || !repoUrl.trim()) {
      setError("Nama project, nama repo, dan link repo wajib diisi.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          project_name: projectName,
          repo_name: repoName,
          repo_url: repoUrl,
          sandbox_url: sandboxUrl || null,
          live_url: liveUrl || null,
          platform_type: platformType,
          framework: framework,
          angular_version: framework ? angularVersion || null : null,
          ionic_version:
            framework === "angular_ionic" ? ionicVersion || null : null,
          last_pr_number:
            lastPrNumber.trim() && Number(lastPrNumber) > 0
              ? Math.floor(Number(lastPrNumber))
              : null,
          accent_color: accentColor,
        },
        initial?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan repo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md">
      <div className="glass-modal relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--divider)]">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: `${accentColor}22`,
                border: `1px solid ${accentColor}55`,
                color: accentColor,
              }}
            >
              <FolderGit2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                {initial ? "Edit Master Repo" : "Tambah Master Repo"}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Simpan detail project sekali, lalu pilih langsung saat membuat task baru.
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                Nama Project *
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="cth: NusaStore E-Commerce"
                className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                Nama Repository *
              </label>
              <input
                type="text"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                placeholder="cth: nusastore-frontend"
                className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <Link2 className="h-3.5 w-3.5 text-sky-400" />
              Link Repository (GitHub / GitLab / Bitbucket) *
            </label>
            <input
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/org/repo-name"
              className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Rocket className="h-3.5 w-3.5 text-teal-400" />
                URL Sandbox / Staging
              </label>
              <input
                type="url"
                value={sandboxUrl}
                onChange={(e) => setSandboxUrl(e.target.value)}
                placeholder="https://sandbox.domain.dev"
                className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Globe className="h-3.5 w-3.5 text-emerald-400" />
                URL Live / Production
              </label>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://domain.com"
                className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <MonitorSmartphone className="h-3.5 w-3.5 text-sky-400" />
                Tipe Platform (Opsional)
              </label>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map((opt) => {
                  const active = platformType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setPlatformType(active ? null : opt.value)
                      }
                      className={`rounded-2xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-sky-500 text-white shadow-sm"
                          : "glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Cpu className="h-3.5 w-3.5 text-rose-400" />
                Framework FE (Opsional)
              </label>
              <div className="flex flex-wrap gap-2">
                {FRAMEWORK_OPTIONS.map((opt) => {
                  const active = framework === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        const next = active ? null : opt.value;
                        setFramework(next);
                        if (next !== "angular_ionic") {
                          setIonicVersion("");
                        }
                        if (!next) {
                          setAngularVersion("");
                        }
                      }}
                      className={`rounded-2xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-rose-500 text-white shadow-sm"
                          : "glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {framework && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  Versi Angular (Opsional)
                </label>
                <input
                  type="text"
                  value={angularVersion}
                  onChange={(e) => setAngularVersion(e.target.value)}
                  placeholder="cth: 18 atau 19.2"
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-mono"
                />
              </div>

              {framework === "angular_ionic" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                    Versi Ionic (Opsional)
                  </label>
                  <input
                    type="text"
                    value={ionicVersion}
                    onChange={(e) => setIonicVersion(e.target.value)}
                    placeholder="cth: 8 atau 7.8"
                    className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <GitPullRequest className="h-3.5 w-3.5 text-purple-400" />
              Nomor Last PR (Opsional)
            </label>
            <input
              type="number"
              min={0}
              value={lastPrNumber}
              onChange={(e) => setLastPrNumber(e.target.value)}
              placeholder="cth: 12 (otomatis jadi /pull/13 saat copy pesan PR, default /pull/1)"
              className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm font-mono"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[var(--text-secondary)]">
              Warna Aksen Project
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {PROJECT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAccentColor(color)}
                  className={`h-8 w-8 rounded-full transition-transform cursor-pointer ${
                    accentColor === color
                      ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900"
                      : "opacity-75 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Pilih warna ${color}`}
                />
              ))}
            </div>
          </div>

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
              disabled={saving}
              className="glass-btn-primary rounded-2xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Menyimpan..." : initial ? "Simpan Perubahan" : "Simpan Master Repo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

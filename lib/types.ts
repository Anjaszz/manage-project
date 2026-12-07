export type StageKey =
  | "briefing"
  | "slicing"
  | "waiting_be"
  | "integration"
  | "sandbox_deploy"
  | "pr_merge";

export type TaskCurrentStage = StageKey | "done";

export type StageStatus = "pending" | "in_progress" | "completed" | "skipped";

export interface StageDefinition {
  key: StageKey;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  glow: string;
  optional?: boolean;
}

export const WORKFLOW_STAGES: StageDefinition[] = [
  {
    key: "briefing",
    label: "UI/UX Briefing & Figma",
    shortLabel: "Briefing",
    description: "Terima link Figma & penjelasan alur/task dari UI/UX",
    color: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.35)",
  },
  {
    key: "slicing",
    label: "UI Slicing",
    shortLabel: "Slicing",
    description: "Implementasi desain Figma ke komponen & halaman frontend",
    color: "#818cf8",
    glow: "rgba(129, 140, 248, 0.35)",
  },
  {
    key: "waiting_be",
    label: "Menunggu API Backend",
    shortLabel: "Tunggu BE",
    description: "API belum tersedia — menunggu tim Backend (bisa di-skip jika sudah ready)",
    color: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.35)",
    optional: true,
  },
  {
    key: "integration",
    label: "Integrasi API",
    shortLabel: "Integrasi",
    description: "Menghubungkan UI frontend dengan endpoint API Backend",
    color: "#c084fc",
    glow: "rgba(192, 132, 252, 0.35)",
  },
  {
    key: "sandbox_deploy",
    label: "Deploy & QA Sandbox",
    shortLabel: "Sandbox",
    description: "Deploy branch ke environment sandbox untuk testing QA/PM",
    color: "#2dd4bf",
    glow: "rgba(45, 212, 191, 0.35)",
  },
  {
    key: "pr_merge",
    label: "PR & Merge ke Main",
    shortLabel: "PR & Main",
    description: "Request Pull Request, code review, dan merge ke branch main",
    color: "#34d399",
    glow: "rgba(52, 211, 153, 0.35)",
  },
];

export const PROJECT_COLORS = [
  "#38bdf8",
  "#818cf8",
  "#c084fc",
  "#2dd4bf",
  "#34d399",
  "#fb7185",
  "#fbbf24",
  "#f97316",
];

export type PlatformType = "web" | "app" | "both";
export type FrameworkType = "angular" | "angular_ionic";
export type TaskType = "feature" | "bugfix" | "ui_fix";

export const TASK_TYPE_OPTIONS: {
  value: TaskType;
  label: string;
  branchPrefix: string;
  colorClass: string;
}[] = [
  {
    value: "feature",
    label: "Add Fitur",
    branchPrefix: "feat/",
    colorClass: "bg-sky-400/15 border border-sky-400/35 text-sky-300",
  },
  {
    value: "bugfix",
    label: "Fix Bug",
    branchPrefix: "fix/",
    colorClass: "bg-rose-400/15 border border-rose-400/35 text-rose-300",
  },
  {
    value: "ui_fix",
    label: "Perbaikan UI",
    branchPrefix: "fix/",
    colorClass: "bg-amber-400/15 border border-amber-400/35 text-amber-300",
  },
];

export function getTaskTypeMeta(type?: TaskType | null) {
  return (
    TASK_TYPE_OPTIONS.find((t) => t.value === type) ?? TASK_TYPE_OPTIONS[0]
  );
}

export const PLATFORM_OPTIONS: { value: PlatformType; label: string }[] = [
  { value: "web", label: "Web" },
  { value: "app", label: "App" },
  { value: "both", label: "Web & App" },
];

export const FRAMEWORK_OPTIONS: { value: FrameworkType; label: string }[] = [
  { value: "angular", label: "Angular" },
  { value: "angular_ionic", label: "Angular Ionic" },
];

export function getPlatformLabel(platform?: PlatformType | null): string | null {
  if (!platform) return null;
  return PLATFORM_OPTIONS.find((p) => p.value === platform)?.label ?? null;
}

export function getFrameworkLabel(
  framework?: FrameworkType | null,
  angularVersion?: string | null,
  ionicVersion?: string | null
): string | null {
  if (!framework) return null;
  const ngVer = angularVersion?.trim();
  const ioVer = ionicVersion?.trim();

  if (framework === "angular") {
    return ngVer ? `Angular ${ngVer}` : "Angular";
  }

  if (framework === "angular_ionic") {
    if (ngVer && ioVer) return `Angular ${ngVer} · Ionic ${ioVer}`;
    if (ngVer) return `Angular ${ngVer} · Ionic`;
    if (ioVer) return `Angular · Ionic ${ioVer}`;
    return "Angular Ionic";
  }

  return FRAMEWORK_OPTIONS.find((f) => f.value === framework)?.label ?? null;
}

export interface Project {
  id: string;
  project_name: string;
  repo_name: string;
  repo_url: string;
  sandbox_url: string | null;
  live_url: string | null;
  platform_type?: PlatformType | null;
  framework?: FrameworkType | null;
  angular_version?: string | null;
  ionic_version?: string | null;
  last_pr_number?: number | null;
  description: string | null;
  accent_color: string;
  created_at: string;
  updated_at: string;
}

export interface TaskScreenshot {
  id: string;
  url: string;
  caption?: string;
  uploaded_at: string;
}

export interface TaskStage {
  id: string;
  task_id: string;
  stage_key: StageKey;
  status: StageStatus;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  sort_order: number;
}

export interface BackendDev {
  id: string;
  name: string;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  be_dev_id?: string | null;
  task_type?: TaskType;
  title: string;
  description: string | null;
  figma_url: string | null;
  branch_name: string;
  pr_url: string | null;
  start_date: string;
  end_date: string | null;
  current_stage: TaskCurrentStage;
  is_deployed_sandbox: boolean;
  sandbox_deployed_at: string | null;
  is_merged_main: boolean;
  merged_main_at: string | null;
  screenshots: TaskScreenshot[];
  created_at: string;
  updated_at: string;
  stages: TaskStage[];
  project?: Project;
  be_dev?: BackendDev | null;
}

export interface ProjectInput {
  project_name: string;
  repo_name: string;
  repo_url: string;
  sandbox_url?: string | null;
  live_url?: string | null;
  platform_type?: PlatformType | null;
  framework?: FrameworkType | null;
  angular_version?: string | null;
  ionic_version?: string | null;
  last_pr_number?: number | null;
  description?: string | null;
  accent_color?: string;
}

export interface StageInput {
  stage_key: StageKey;
  status: StageStatus;
  start_date?: string | null;
  end_date?: string | null;
  notes?: string | null;
}

export interface TaskInput {
  project_id: string;
  be_dev_id?: string | null;
  task_type: TaskType;
  title: string;
  description?: string | null;
  figma_url?: string | null;
  branch_name: string;
  pr_url?: string | null;
  start_date: string;
  end_date?: string | null;
  current_stage: TaskCurrentStage;
  is_deployed_sandbox: boolean;
  sandbox_deployed_at?: string | null;
  is_merged_main: boolean;
  merged_main_at?: string | null;
  screenshots: TaskScreenshot[];
  stages: StageInput[];
}

export function createDefaultStages(startDate?: string): StageInput[] {
  const today = startDate || new Date().toISOString().slice(0, 10);
  return WORKFLOW_STAGES.map((stage, index) => ({
    stage_key: stage.key,
    status: index === 0 ? "in_progress" : "pending",
    start_date: index === 0 ? today : null,
    end_date: null,
    notes: "",
  }));
}

export function deriveCurrentStage(stages: Pick<TaskStage, "stage_key" | "status">[]): TaskCurrentStage {
  const ordered = WORKFLOW_STAGES.map((def) =>
    stages.find((s) => s.stage_key === def.key)
  );
  const inProgress = ordered.find((s) => s?.status === "in_progress");
  if (inProgress) return inProgress.stage_key;

  const allDoneOrSkipped = ordered.every(
    (s) => s && (s.status === "completed" || s.status === "skipped")
  );
  if (allDoneOrSkipped) return "done";

  const firstPending = ordered.find((s) => !s || s.status === "pending");
  if (firstPending) return firstPending.stage_key;

  return "briefing";
}

export function getStageDurationDays(
  startDate?: string | null,
  endDate?: string | null
): number | null {
  if (!startDate) return null;
  const start = new Date(startDate + "T00:00:00");
  const end = endDate
    ? new Date(endDate + "T00:00:00")
    : new Date(new Date().toISOString().slice(0, 10) + "T00:00:00");
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatCompactDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

export function buildPrReviewMessage(task: Task): string {
  const repoName = task.project?.repo_name || "-";
  const domain =
    task.project?.live_url || task.project?.sandbox_url || "-";

  let prLink = task.pr_url?.trim() || "";
  if (!prLink) {
    const cleanRepoUrl = (task.project?.repo_url || "")
      .trim()
      .replace(/\.git$/i, "")
      .replace(/\/+$/, "");
    const nextPrNumber =
      task.project?.last_pr_number && task.project.last_pr_number > 0
        ? task.project.last_pr_number + 1
        : 1;
    prLink = cleanRepoUrl ? `${cleanRepoUrl}/pull/${nextPrNumber}` : "-";
  }

  return `[Request Review PR]\nRepo : ${repoName}\nDomain Project: ${domain}\nPR Link : ${prLink}`;
}

export interface QuickStageAction {
  id: string;
  label: string;
  variant: "primary" | "amber" | "emerald";
  toastMessage: string;
  apply: (task: Task, today: string) => TaskInput;
}

function buildTaskInputFromTask(
  task: Task,
  stagePatches: Partial<
    Record<
      StageKey,
      {
        status?: StageStatus;
        start_date?: string | null;
        end_date?: string | null;
      }
    >
  >,
  taskOverride?: Partial<TaskInput>
): TaskInput {
  const nextStages: StageInput[] = WORKFLOW_STAGES.map((def) => {
    const existing = task.stages.find((s) => s.stage_key === def.key);
    const patch = stagePatches[def.key];
    return {
      stage_key: def.key,
      status: patch?.status ?? existing?.status ?? "pending",
      start_date:
        patch && "start_date" in patch
          ? patch.start_date
          : existing?.start_date ?? null,
      end_date:
        patch && "end_date" in patch
          ? patch.end_date
          : existing?.end_date ?? null,
      notes: existing?.notes ?? null,
    };
  });

  const computedStage = deriveCurrentStage(
    nextStages.map((s) => ({ stage_key: s.stage_key, status: s.status }))
  );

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
    current_stage: computedStage,
    is_deployed_sandbox: task.is_deployed_sandbox,
    sandbox_deployed_at: task.sandbox_deployed_at,
    is_merged_main: task.is_merged_main,
    merged_main_at: task.merged_main_at,
    screenshots: task.screenshots,
    stages: nextStages,
    ...taskOverride,
  };
}

export function getTaskQuickActions(task: Task): QuickStageAction[] {
  if (task.current_stage === "done") return [];

  const getStage = (key: StageKey) =>
    task.stages.find((s) => s.stage_key === key);

  const briefing = getStage("briefing");
  const slicing = getStage("slicing");
  const waitingBe = getStage("waiting_be");
  const integration = getStage("integration");
  const sandbox = getStage("sandbox_deploy");
  const prMerge = getStage("pr_merge");
  const isFixTask = task.task_type === "bugfix" || task.task_type === "ui_fix";
  const workLabel = isFixTask ? "Fix" : "Slicing";

  // 1. Sedang di Briefing (atau semua masih pending) -> langsung "Mulai Slicing / Fix"
  if (
    briefing?.status === "in_progress" ||
    (!briefing || briefing.status === "pending")
  ) {
    return [
      {
        id: "start-slicing",
        label: `Mulai ${workLabel}`,
        variant: "primary",
        toastMessage: `Briefing selesai · Mulai tahap ${workLabel}`,
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            briefing: {
              status: "completed",
              start_date: briefing?.start_date || t.start_date || today,
              end_date: briefing?.end_date || today,
            },
            slicing: {
              status: "in_progress",
              start_date: slicing?.start_date || today,
              end_date: null,
            },
          }),
      },
    ];
  }

  // 2. Briefing selesai, Slicing/Fix belum mulai -> "Mulai Slicing / Fix"
  if (!slicing || slicing.status === "pending") {
    return [
      {
        id: "start-slicing",
        label: `Mulai ${workLabel}`,
        variant: "primary",
        toastMessage: `Mulai tahap ${workLabel}`,
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            slicing: { status: "in_progress", start_date: today, end_date: null },
          }),
      },
    ];
  }

  // 3. Sedang Slicing / Fix -> "Selesai Slicing / Fix"
  if (slicing.status === "in_progress") {
    return [
      {
        id: "finish-slicing",
        label: `Selesai ${workLabel}`,
        variant: "emerald",
        toastMessage: `${workLabel} selesai! Lanjut cek API BE, Integrasi, atau langsung Sandbox`,
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            slicing: {
              status: "completed",
              start_date: slicing.start_date || today,
              end_date: today,
            },
          }),
      },
    ];
  }

  // 4. Slicing/Fix selesai, Tunggu BE & Integrasi masih pending -> pilih Tunggu BE, Mulai Integrasi, atau Langsung Sandbox (tanpa integrasi)
  if (
    (!waitingBe || waitingBe.status === "pending") &&
    (!integration || integration.status === "pending")
  ) {
    return [
      {
        id: "start-waiting-be",
        label: "Tunggu API BE",
        variant: "amber",
        toastMessage: "Status diubah: Menunggu API Backend",
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            waiting_be: {
              status: "in_progress",
              start_date: today,
              end_date: null,
            },
          }),
      },
      {
        id: "start-integration",
        label: "Mulai Integrasi",
        variant: "primary",
        toastMessage: "API BE ready · Mulai tahap Integrasi",
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            waiting_be: { status: "skipped", start_date: null, end_date: null },
            integration: {
              status: "in_progress",
              start_date: today,
              end_date: null,
            },
          }),
      },
      {
        id: "skip-to-sandbox",
        label: "Langsung Sandbox",
        variant: "emerald",
        toastMessage: "Tanpa integrasi BE · Langsung deploy ke Sandbox",
        apply: (t, today) =>
          buildTaskInputFromTask(
            t,
            {
              waiting_be: { status: "skipped", start_date: null, end_date: null },
              integration: { status: "skipped", start_date: null, end_date: null },
              sandbox_deploy: {
                status: "in_progress",
                start_date: today,
                end_date: null,
              },
            },
            {
              is_deployed_sandbox: true,
              sandbox_deployed_at: t.sandbox_deployed_at || today,
            }
          ),
      },
    ];
  }

  // 5. Sedang Menunggu BE -> "BE Ready · Mulai Integrasi"
  if (waitingBe?.status === "in_progress") {
    return [
      {
        id: "finish-waiting-be",
        label: "BE Ready · Mulai Integrasi",
        variant: "primary",
        toastMessage: "API BE ready · Mulai tahap Integrasi",
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            waiting_be: {
              status: "completed",
              start_date: waitingBe.start_date || today,
              end_date: today,
            },
            integration: {
              status: "in_progress",
              start_date: integration?.start_date || today,
              end_date: null,
            },
          }),
      },
    ];
  }

  // 6. Integrasi belum mulai -> "Mulai Integrasi"
  if (!integration || integration.status === "pending") {
    return [
      {
        id: "start-integration",
        label: "Mulai Integrasi",
        variant: "primary",
        toastMessage: "Mulai tahap Integrasi API",
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            integration: {
              status: "in_progress",
              start_date: today,
              end_date: null,
            },
          }),
      },
    ];
  }

  // 7. Sedang Integrasi -> "Selesai Integrasi"
  if (integration.status === "in_progress") {
    return [
      {
        id: "finish-integration",
        label: "Selesai Integrasi",
        variant: "emerald",
        toastMessage: "Integrasi API selesai! Siap deploy Sandbox",
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            integration: {
              status: "completed",
              start_date: integration.start_date || today,
              end_date: today,
            },
          }),
      },
    ];
  }

  // 8. Sandbox belum mulai -> "Deploy Sandbox"
  if (!sandbox || sandbox.status === "pending") {
    return [
      {
        id: "start-sandbox",
        label: "Deploy Sandbox",
        variant: "primary",
        toastMessage: "Task di-deploy ke Sandbox untuk QA",
        apply: (t, today) =>
          buildTaskInputFromTask(
            t,
            {
              sandbox_deploy: {
                status: "in_progress",
                start_date: today,
                end_date: null,
              },
            },
            {
              is_deployed_sandbox: true,
              sandbox_deployed_at: t.sandbox_deployed_at || today,
            }
          ),
      },
    ];
  }

  // 9. Sedang di Sandbox -> "Selesai QA Sandbox"
  if (sandbox.status === "in_progress") {
    return [
      {
        id: "finish-sandbox",
        label: "Selesai QA Sandbox",
        variant: "emerald",
        toastMessage: "QA Sandbox selesai! Siap ajukan PR Merge",
        apply: (t, today) =>
          buildTaskInputFromTask(
            t,
            {
              sandbox_deploy: {
                status: "completed",
                start_date: sandbox.start_date || today,
                end_date: today,
              },
            },
            {
              is_deployed_sandbox: true,
              sandbox_deployed_at: t.sandbox_deployed_at || today,
            }
          ),
      },
    ];
  }

  // 10. PR Merge belum mulai -> "Ajukan PR Merge"
  if (!prMerge || prMerge.status === "pending") {
    return [
      {
        id: "start-pr",
        label: "Ajukan PR Merge",
        variant: "primary",
        toastMessage: "PR diajukan untuk review & merge ke main",
        apply: (t, today) =>
          buildTaskInputFromTask(t, {
            pr_merge: {
              status: "in_progress",
              start_date: today,
              end_date: null,
            },
          }),
      },
    ];
  }

  // 11. Sedang PR Merge -> "Selesai · Merge ke Main"
  if (prMerge.status === "in_progress") {
    return [
      {
        id: "finish-pr",
        label: "Selesai · Merge Main",
        variant: "emerald",
        toastMessage: "Task selesai dan sudah merge ke main!",
        apply: (t, today) =>
          buildTaskInputFromTask(
            t,
            {
              pr_merge: {
                status: "completed",
                start_date: prMerge.start_date || today,
                end_date: today,
              },
            },
            {
              is_deployed_sandbox: true,
              sandbox_deployed_at: t.sandbox_deployed_at || today,
              is_merged_main: true,
              merged_main_at: t.merged_main_at || today,
              end_date: t.end_date || today,
            }
          ),
      },
    ];
  }

  return [];
}

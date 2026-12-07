import { getSupabaseClient } from "./supabase";
import {
  WORKFLOW_STAGES,
  deriveCurrentStage,
  type BackendDev,
  type Project,
  type ProjectInput,
  type Task,
  type TaskInput,
  type TaskStage,
} from "./types";

function requireSupabase() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error(
      "Konfigurasi Supabase belum ditemukan. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY sudah diisi."
    );
  }
  return supabase;
}

// ============================================================================
// PROJECTS (MASTER REPO) CRUD
// ============================================================================

export async function fetchProjects(): Promise<Project[]> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Project[];
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const supabase = requireSupabase();
  const payload = {
    project_name: input.project_name.trim(),
    repo_name: input.repo_name.trim(),
    repo_url: input.repo_url.trim(),
    sandbox_url: input.sandbox_url?.trim() || null,
    live_url: input.live_url?.trim() || null,
    platform_type: input.platform_type || null,
    framework: input.framework || null,
    angular_version: input.framework ? input.angular_version?.trim() || null : null,
    ionic_version:
      input.framework === "angular_ionic"
        ? input.ionic_version?.trim() || null
        : null,
    last_pr_number:
      typeof input.last_pr_number === "number" && input.last_pr_number > 0
        ? Math.floor(input.last_pr_number)
        : null,
    description: input.description?.trim() || null,
    accent_color: input.accent_color || "#38bdf8",
  };

  const { data, error } = await supabase
    .from("projects")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Project;
}

export async function updateProject(
  id: string,
  input: ProjectInput
): Promise<Project> {
  const supabase = requireSupabase();
  const payload = {
    project_name: input.project_name.trim(),
    repo_name: input.repo_name.trim(),
    repo_url: input.repo_url.trim(),
    sandbox_url: input.sandbox_url?.trim() || null,
    live_url: input.live_url?.trim() || null,
    platform_type: input.platform_type || null,
    framework: input.framework || null,
    angular_version: input.framework ? input.angular_version?.trim() || null : null,
    ionic_version:
      input.framework === "angular_ionic"
        ? input.ionic_version?.trim() || null
        : null,
    last_pr_number:
      typeof input.last_pr_number === "number" && input.last_pr_number > 0
        ? Math.floor(input.last_pr_number)
        : null,
    description: input.description?.trim() || null,
    accent_color: input.accent_color || "#38bdf8",
  };

  const { data, error } = await supabase
    .from("projects")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Project;
}

export async function deleteProject(id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================================
// BACKEND DEVS (PIC BE) CRUD
// ============================================================================

export async function fetchBackendDevs(): Promise<BackendDev[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from("backend_devs")
    .select("*")
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as BackendDev[];
}

export async function createBackendDev(name: string): Promise<BackendDev> {
  const supabase = requireSupabase();
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Nama Backend Developer tidak boleh kosong.");

  const { data, error } = await supabase
    .from("backend_devs")
    .insert({ name: trimmed })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as BackendDev;
}

export async function deleteBackendDev(id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from("backend_devs").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================================
// TASKS & STAGES CRUD
// ============================================================================

export async function fetchTasks(): Promise<Task[]> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("tasks")
    .select("*, project:projects(*), be_dev:backend_devs(*), stages:task_stages(*)")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return ((data ?? []) as Task[]).map((task) => ({
    ...task,
    screenshots: Array.isArray(task.screenshots) ? task.screenshots : [],
    stages: [...(task.stages ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  }));
}

export async function createTask(input: TaskInput): Promise<Task> {
  const supabase = requireSupabase();
  const computedStage = deriveCurrentStage(
    input.stages.map((s) => ({ stage_key: s.stage_key, status: s.status }))
  );

  const taskPayload = {
    project_id: input.project_id,
    be_dev_id: input.be_dev_id || null,
    task_type: input.task_type || "feature",
    title: input.title.trim(),
    description: input.description?.trim() || null,
    figma_url: input.figma_url?.trim() || null,
    branch_name: input.branch_name.trim(),
    pr_url: input.pr_url?.trim() || null,
    start_date: input.start_date,
    end_date: input.end_date || null,
    current_stage: computedStage,
    is_deployed_sandbox: input.is_deployed_sandbox,
    sandbox_deployed_at: input.is_deployed_sandbox
      ? input.sandbox_deployed_at || new Date().toISOString().slice(0, 10)
      : null,
    is_merged_main: input.is_merged_main,
    merged_main_at: input.is_merged_main
      ? input.merged_main_at || new Date().toISOString().slice(0, 10)
      : null,
    screenshots: input.screenshots ?? [],
  };

  const { data: createdTask, error: taskError } = await supabase
    .from("tasks")
    .insert(taskPayload)
    .select("*")
    .single();

  if (taskError) throw new Error(taskError.message);

  const stageRows = WORKFLOW_STAGES.map((def, idx) => {
    const found = input.stages.find((s) => s.stage_key === def.key);
    return {
      task_id: createdTask.id,
      stage_key: def.key,
      status: found?.status ?? "pending",
      start_date: found?.start_date || null,
      end_date: found?.end_date || null,
      notes: found?.notes?.trim() || null,
      sort_order: idx,
    };
  });

  const { data: createdStages, error: stageError } = await supabase
    .from("task_stages")
    .insert(stageRows)
    .select("*");

  if (stageError) throw new Error(stageError.message);

  const [{ data: project }, beDevResult] = await Promise.all([
    supabase.from("projects").select("*").eq("id", createdTask.project_id).single(),
    createdTask.be_dev_id
      ? supabase.from("backend_devs").select("*").eq("id", createdTask.be_dev_id).single()
      : Promise.resolve({ data: null }),
  ]);

  return {
    ...(createdTask as Task),
    project: (project as Project) ?? undefined,
    be_dev: (beDevResult.data as BackendDev) ?? null,
    stages: ((createdStages ?? []) as TaskStage[]).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  };
}

export async function updateTask(id: string, input: TaskInput): Promise<Task> {
  const supabase = requireSupabase();
  const computedStage = deriveCurrentStage(
    input.stages.map((s) => ({ stage_key: s.stage_key, status: s.status }))
  );

  const taskPayload = {
    project_id: input.project_id,
    be_dev_id: input.be_dev_id || null,
    task_type: input.task_type || "feature",
    title: input.title.trim(),
    description: input.description?.trim() || null,
    figma_url: input.figma_url?.trim() || null,
    branch_name: input.branch_name.trim(),
    pr_url: input.pr_url?.trim() || null,
    start_date: input.start_date,
    end_date: input.end_date || null,
    current_stage: computedStage,
    is_deployed_sandbox: input.is_deployed_sandbox,
    sandbox_deployed_at: input.is_deployed_sandbox
      ? input.sandbox_deployed_at || new Date().toISOString().slice(0, 10)
      : null,
    is_merged_main: input.is_merged_main,
    merged_main_at: input.is_merged_main
      ? input.merged_main_at || new Date().toISOString().slice(0, 10)
      : null,
    screenshots: input.screenshots ?? [],
  };

  const { data: updated, error: taskError } = await supabase
    .from("tasks")
    .update(taskPayload)
    .eq("id", id)
    .select("*")
    .single();

  if (taskError) throw new Error(taskError.message);

  const stageRows = WORKFLOW_STAGES.map((def, idx) => {
    const found = input.stages.find((s) => s.stage_key === def.key);
    return {
      task_id: id,
      stage_key: def.key,
      status: found?.status ?? "pending",
      start_date: found?.start_date || null,
      end_date: found?.end_date || null,
      notes: found?.notes?.trim() || null,
      sort_order: idx,
    };
  });

  const { data: upsertedStages, error: stageError } = await supabase
    .from("task_stages")
    .upsert(stageRows, { onConflict: "task_id,stage_key" })
    .select("*");

  if (stageError) throw new Error(stageError.message);

  const [{ data: project }, beDevResult] = await Promise.all([
    supabase.from("projects").select("*").eq("id", updated.project_id).single(),
    updated.be_dev_id
      ? supabase.from("backend_devs").select("*").eq("id", updated.be_dev_id).single()
      : Promise.resolve({ data: null }),
  ]);

  return {
    ...(updated as Task),
    project: (project as Project) ?? undefined,
    be_dev: (beDevResult.data as BackendDev) ?? null,
    stages: ((upsertedStages ?? []) as TaskStage[]).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  };
}

export async function deleteTask(id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

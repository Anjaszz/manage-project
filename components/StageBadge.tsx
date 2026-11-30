"use client";

import {
  CheckCircle2,
  Circle,
  Clock,
  SkipForward,
  CircleCheckBig,
} from "lucide-react";
import {
  WORKFLOW_STAGES,
  type StageStatus,
  type TaskCurrentStage,
  type TaskStage,
} from "@/lib/types";

export function StagePill({ stage }: { stage: TaskCurrentStage }) {
  if (stage === "done") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
        <CircleCheckBig className="h-3.5 w-3.5" />
        Selesai
      </span>
    );
  }

  const def = WORKFLOW_STAGES.find((s) => s.key === stage) ?? WORKFLOW_STAGES[0];
  return (
    <span
      className="stage-pill-dynamic inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{
        backgroundColor: `${def.color}22`,
        border: `1px solid ${def.color}55`,
        color: def.color,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full animate-pulse"
        style={{ backgroundColor: def.color }}
      />
      {def.shortLabel}
    </span>
  );
}

export function StageStatusIcon({ status }: { status: StageStatus }) {
  switch (status) {
    case "completed":
      return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />;
    case "in_progress":
      return <Clock className="h-4 w-4 text-sky-400 shrink-0 animate-pulse" />;
    case "skipped":
      return <SkipForward className="h-4 w-4 text-slate-400 shrink-0" />;
    default:
      return <Circle className="h-4 w-4 text-slate-500/70 shrink-0" />;
  }
}

export function MiniPipeline({ stages }: { stages: TaskStage[] }) {
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-6 gap-1.5">
        {WORKFLOW_STAGES.map((def) => {
          const st = stages.find((s) => s.stage_key === def.key);
          const status = st?.status ?? "pending";

          let bgStyle: React.CSSProperties = {
            backgroundColor: "rgba(148, 163, 184, 0.18)",
          };
          if (status === "completed") {
            bgStyle = {
              backgroundColor: def.color,
              boxShadow: `0 0 10px ${def.glow}`,
            };
          } else if (status === "in_progress") {
            bgStyle = {
              background: `linear-gradient(90deg, ${def.color}, ${def.color}66)`,
              boxShadow: `0 0 12px ${def.glow}`,
            };
          } else if (status === "skipped") {
            bgStyle = {
              background:
                "repeating-linear-gradient(45deg, rgba(148,163,184,0.28), rgba(148,163,184,0.28) 3px, transparent 3px, transparent 6px)",
            };
          }

          return (
            <div
              key={def.key}
              title={`${def.label} — ${
                status === "completed"
                  ? "Selesai"
                  : status === "in_progress"
                  ? "Sedang Dikerjakan"
                  : status === "skipped"
                  ? "Di-skip"
                  : "Belum"
              }`}
              className="group relative flex flex-col gap-1"
            >
              <div
                className="h-1.5 w-full rounded-full transition-all"
                style={bgStyle}
              />
              <span className="truncate text-[10px] font-medium text-[var(--text-muted)]">
                {def.shortLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

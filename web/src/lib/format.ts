export function message(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

export function clockTime(seconds: number | null): string {
  if (!seconds) return "—";
  return new Date(seconds * 1000).toLocaleTimeString();
}

/** "刚刚" / "12 分钟前" / "3 天前" for file and project timestamps. */
export function relativeTime(seconds: number | null): string {
  if (!seconds) return "—";
  const diff = Date.now() / 1000 - seconds;
  if (diff < 45) return "刚刚";
  if (diff < 3600) return `${Math.max(1, Math.round(diff / 60))} 分钟前`;
  if (diff < 86400) return `${Math.round(diff / 3600)} 小时前`;
  if (diff < 86400 * 30) return `${Math.round(diff / 86400)} 天前`;
  return new Date(seconds * 1000).toLocaleDateString();
}

export function bytesText(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

export function duration(job: { started_at: number | null; finished_at: number | null }): string {
  if (!job.started_at) return "—";
  const end = job.finished_at ?? Date.now() / 1000;
  return `${(end - job.started_at).toFixed(1)}s`;
}

/** Compact, human elapsed time: 8.4s / 1m 04s / 12m 30s. */
export function elapsedText(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0.0s";
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

const STATUS_TEXT: Record<string, string> = {
  queued: "排队中",
  running: "运行中",
  succeeded: "已完成",
  failed: "失败",
  cancelled: "已取消",
  interrupted: "已中断",
};

export function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

const ISSUE_TEXT: Record<string, string> = {
  error: "错误",
  warning: "疑似幻觉",
  info: "遗漏",
};

export function issueText(severity: string): string {
  return ISSUE_TEXT[severity] ?? severity;
}

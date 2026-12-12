import { useEffect, useMemo, useRef } from "react";

import type { JobStream } from "../hooks/useJob";
import { useNow } from "../hooks/useNow";
import { clockTime, elapsedText, issueText, statusText } from "../lib/format";
import type { Artifact, Job, PipelineEvent } from "../types";
import { ArtifactList } from "./ArtifactList";
import { Icon } from "./Icon";
import { PipelineTrack, type TrackStage } from "./PipelineTrack";
import { STAGE_LABEL, STEPS } from "./Stepper";

interface Props {
  job: Job | null;
  events: PipelineEvent[];
  stream: JobStream;
  running: boolean;
  error: string | null;
  onCancel?: () => void;
  showIssues?: boolean;
}

interface LogLine {
  ts: number;
  level: string;
  stage: string | null;
  message: string;
}

interface View {
  stage: string | null;
  progress: string;
  logs: LogLine[];
  issues: { severity: string; message: string }[];
  todos: string[];
  stageStarted: Record<string, number>;
  stageFinished: Record<string, number>;
}

const KIND_LABEL: Record<string, string> = {
  inspect: "解析工程",
  analyze: "LLM 分析",
  generate: "代码生成",
  verify: "一致性校验",
  deploy: "导出服务端",
};

/** Which pipeline step a job kind belongs to. */
const KIND_STEP: Record<string, number> = {
  inspect: 0,
  analyze: 1,
  verify: 2,
  generate: 3,
  deploy: 4,
};

/** UI step key → the event stage name it correlates with. */
const STEP_STAGE: Record<string, string> = {
  import: "inspect",
  analyze: "analyze",
  specs: "verify",
  generate: "generate",
  deploy: "deploy",
};

export function JobConsole({
  job,
  events,
  stream,
  running,
  error,
  onCancel,
  showIssues = true,
}: Props) {
  const now = useNow(running);
  const logRef = useRef<HTMLDivElement>(null);

  const view = useMemo<View>(() => {
    const result: View = {
      stage: null,
      progress: "",
      logs: [],
      issues: [],
      todos: [],
      stageStarted: {},
      stageFinished: {},
    };
    for (const event of events) {
      const stageLabel = event.stage
        ? (STAGE_LABEL[event.stage as keyof typeof STAGE_LABEL] ?? event.stage)
        : "";
      switch (event.type) {
        case "stage_started":
          result.stage = event.stage;
          if (event.stage) result.stageStarted[event.stage] = event.ts;
          result.logs.push({
            ts: event.ts,
            level: "title",
            stage: event.stage,
            message: `开始 · ${stageLabel}`,
          });
          break;
        case "stage_finished":
          if (event.stage) result.stageFinished[event.stage] = event.ts;
          result.logs.push({
            ts: event.ts,
            level: "info",
            stage: event.stage,
            message: `完成 · ${stageLabel}`,
          });
          break;
        case "progress": {
          const message = String(event.data.message ?? "");
          result.progress = message;
          result.logs.push({
            ts: event.ts,
            level: "info",
            stage: event.stage,
            message,
          });
          break;
        }
        case "log":
          result.logs.push({
            ts: event.ts,
            level: String(event.data.level ?? "info"),
            stage: event.stage,
            message: String(event.data.message ?? ""),
          });
          break;
        case "artifact": {
          const label = String(event.data.label ?? event.data.path ?? "产物");
          const path = String(event.data.path ?? "");
          result.logs.push({
            ts: event.ts,
            level: "info",
            stage: event.stage,
            message: `产出 · ${label}${path ? ` → ${path}` : ""}`,
          });
          break;
        }
        case "issue": {
          const severity = String(event.data.severity ?? "info");
          const message = String(event.data.message ?? "");
          result.issues.push({ severity, message });
          result.logs.push({
            ts: event.ts,
            level: severity === "error" ? "error" : "warn",
            stage: event.stage,
            message: `${issueText(severity)} · ${message}`,
          });
          break;
        }
        case "todo": {
          const message = String(event.data.message ?? "");
          result.todos.push(message);
          result.logs.push({
            ts: event.ts,
            level: "warn",
            stage: event.stage,
            message: `TODO · ${message}`,
          });
          break;
        }
        case "job_failed":
          result.logs.push({
            ts: event.ts,
            level: "error",
            stage: event.stage,
            message: String(event.data.error ?? "任务失败"),
          });
          break;
        default:
          break;
      }
    }
    return result;
  }, [events]);

  const artifacts = useMemo<Artifact[]>(() => {
    const map = new Map<string, Artifact>();
    for (const artifact of job?.artifacts ?? []) map.set(artifact.path, artifact);
    for (const event of events) {
      if (event.type !== "artifact") continue;
      const path = String(event.data.path ?? "");
      if (!path) continue;
      map.set(path, {
        path,
        kind: String(event.data.kind ?? "file"),
        label: String(event.data.label ?? path.split(/[\\/]/).pop() ?? path),
        stage: event.stage ?? "",
      });
    }
    return [...map.values()];
  }, [job, events]);

  useEffect(() => {
    const element = logRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [view.logs.length]);

  if (!job && !error) return null;

  const stage = view.stage;
  const stageLabel = stage ? (KIND_LABEL[stage] ?? stage) : "准备中";
  const status = error ? "failed" : (job?.status ?? "running");
  const failed = status === "failed";
  const done = status === "succeeded";
  const reasoningChars = stream.reasoning.length;
  const contentChars = stream.content.length;
  const currentIndex = job ? (KIND_STEP[job.kind] ?? 0) : 0;

  const elapsedStart = job?.started_at ?? events[0]?.ts ?? job?.created_at ?? null;
  const elapsed = job && elapsedStart ? (job.finished_at ?? now) - elapsedStart : 0;
  const percent = done
    ? 100
    : failed
      ? Math.round((currentIndex / STEPS.length) * 100)
      : running
        ? Math.round(((currentIndex + 0.5) / STEPS.length) * 100)
        : 0;

  const tracks: TrackStage[] = STEPS.map((step, index) => {
    const state =
      index < currentIndex
        ? "done"
        : index === currentIndex
          ? done
            ? "done"
            : failed
              ? "failed"
              : running
                ? "current"
                : "todo"
          : "todo";
    const eventStage = STEP_STAGE[step.key];
    const started = view.stageStarted[eventStage];
    const finished = view.stageFinished[eventStage];
    let meta: string | undefined;
    if (state === "current" && started) {
      meta = elapsedText(Math.max(0, (finished ?? now) - started));
    } else if (state === "done" && started && finished) {
      meta = elapsedText(finished - started);
    }
    return { key: step.key, label: step.label, icon: step.icon, state, meta };
  });

  const progressText =
    view.progress ||
    (running
      ? "正在准备下一个事件…"
      : done
        ? "作业已完成。"
        : failed
          ? "作业失败，查看下方错误与日志。"
          : "等待开始。");

  return (
    <section className={`console console-${status}${running ? " console-running" : ""}`}>
      <header className="console-head">
        <span className={`pill pill-${status}`}>
          <span className="pill-dot" />
          {statusText(status)}
        </span>
        <span className="console-kind">{job ? (KIND_LABEL[job.kind] ?? job.kind) : "任务"}</span>
        <span className="console-stage-label">
          <Icon name="activity" size={13} />
          阶段 · {STEPS[currentIndex]?.label ?? stageLabel}
        </span>
        <span className="console-head-spacer" />
        <span className="console-clock">
          <Icon name="clock" size={13} />
          {elapsedText(elapsed)}
        </span>
        {job?.seq ? <span className="console-seq">#{job.seq}</span> : null}
        {running && onCancel && (
          <button type="button" className="btn btn-danger btn-sm" onClick={onCancel}>
            <Icon name="x" size={13} />
            取消
          </button>
        )}
      </header>

      <div className="console-track">
        <PipelineTrack stages={tracks} compact />
      </div>

      <div className="console-progress">
        <div className="console-progress-copy">
          <span className="console-progress-text">{progressText}</span>
          {(reasoningChars > 0 || contentChars > 0) && (
            <span className="console-stream-chars">
              推理 {reasoningChars.toLocaleString()} 字符 · 结构化输出{" "}
              {contentChars.toLocaleString()} 字符
            </span>
          )}
        </div>
        <span className="console-percent">{percent}%</span>
      </div>
      <div
        className={`progress-track${running ? " is-running" : ""}${failed ? " is-failed" : ""}`}
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${percent}%` }} />
      </div>

      <div className="console-metrics">
        <div className="console-metric">
          <span className="console-metric-icon">
            <Icon name="activity" size={15} />
          </span>
          <span>
            <strong>{events.length}</strong>
            <small>事件</small>
          </span>
        </div>
        <div className="console-metric">
          <span className="console-metric-icon">
            <Icon name="terminal" size={15} />
          </span>
          <span>
            <strong>{view.logs.length}</strong>
            <small>日志</small>
          </span>
        </div>
        <div className="console-metric">
          <span className="console-metric-icon">
            <Icon name="box" size={15} />
          </span>
          <span>
            <strong>{artifacts.length}</strong>
            <small>产物</small>
          </span>
        </div>
        <div className="console-metric">
          <span className="console-metric-icon">
            <Icon name="alert" size={15} />
          </span>
          <span>
            <strong>{view.issues.length + view.todos.length}</strong>
            <small>待处理</small>
          </span>
        </div>
      </div>

      {(reasoningChars > 0 || contentChars > 0) && (
        <details className="stream" open={running}>
          <summary>
            <span>
              <Icon name="sparkles" size={14} />
              模型输出流
            </span>
            <span className="stream-chars">
              {reasoningChars.toLocaleString()} / {contentChars.toLocaleString()}
            </span>
          </summary>
          {reasoningChars > 0 && (
            <div className="stream-block">
              <span className="stream-label">推理</span>
              <pre>
                {stream.reasoning}
                {running && <span className="caret" />}
              </pre>
            </div>
          )}
          {contentChars > 0 && (
            <div className="stream-block">
              <span className="stream-label">结构化输出</span>
              <pre>
                {stream.content}
                {running && <span className="caret" />}
              </pre>
            </div>
          )}
        </details>
      )}

      <div className="terminal">
        <div className="terminal-bar">
          <span className="terminal-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="terminal-title">pipeline.log</span>
          <span className="terminal-count">{view.logs.length} lines</span>
        </div>
        <div className="terminal-body" ref={logRef}>
          {view.logs.length === 0 ? (
            <p className="terminal-empty">
              等待事件
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
            </p>
          ) : (
            view.logs.map((line, index) => (
              <div key={`${index}-${line.ts}`} className={`terminal-line level-${line.level}`}>
                <span className="terminal-time">{clockTime(line.ts)}</span>
                <span className="terminal-level">{line.level}</span>
                <span className="terminal-msg">{line.message}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {showIssues && view.issues.length > 0 && (
        <ul className="issues">
          {view.issues.map((issue, index) => (
            <li key={`${index}-${issue.message}`} className={`issue issue-${issue.severity}`}>
              <span className="issue-tag">{issueText(issue.severity)}</span>
              <span>{issue.message}</span>
            </li>
          ))}
        </ul>
      )}

      {view.todos.length > 0 && (
        <div className="todos">
          <h4>
            <Icon name="alert" size={14} />
            需要人工补全（refactors）
          </h4>
          <ul>
            {view.todos.map((todo) => (
              <li key={todo}>
                <code>{todo}</code>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="alert alert-bad">{error}</p>}

      <ArtifactList artifacts={artifacts} />
    </section>
  );
}

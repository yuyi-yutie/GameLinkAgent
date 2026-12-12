import type { Health, Job } from "../types";
import { clockTime, statusText } from "../lib/format";
import { Icon } from "./Icon";
import { STEPS, type StepKey } from "./Stepper";

export interface PipelineSnapshot {
  step: StepKey;
  done: StepKey[];
  name?: string;
}

type Page = "home" | "manage" | "project";

interface Props {
  health: Health | null;
  jobs: Job[];
  page: Page;
  projectPath: string | null;
  snapshot: PipelineSnapshot | null;
  onHome: () => void;
  onManage: () => void;
  onWorkflow: () => void;
  onOpenConfig: (section?: "godot") => void;
}

const KIND_LABEL: Record<string, string> = {
  inspect: "解析工程",
  analyze: "LLM 分析",
  generate: "代码生成",
  verify: "一致性校验",
  deploy: "导出服务端",
};

function jobLabel(job: Job): string {
  return KIND_LABEL[job.kind] ?? job.kind;
}

function shortHash(id: string): string {
  return id.length > 8 ? id.slice(-6) : id;
}

export function Sidebar({
  health,
  jobs,
  page,
  projectPath,
  snapshot,
  onHome,
  onManage,
  onWorkflow,
  onOpenConfig,
}: Props) {
  const done = new Set(snapshot?.done ?? []);
  const current = snapshot?.step ?? null;
  const completed = snapshot ? snapshot.done.length : 0;
  const percent = Math.round((completed / STEPS.length) * 100);

  return (
    <aside className="sidebar">
      <button type="button" className="brand" onClick={onHome}>
        <span className="brand-mark">
          <Icon name="gamepad" size={20} />
        </span>
        <span className="brand-copy">
          <strong>GameLink</strong>
          <small>Godot → 联机服务端</small>
        </span>
      </button>

      <nav className="side-nav">
        <button
          type="button"
          className={`side-nav-item${page === "home" ? " is-active" : ""}`}
          onClick={onHome}
        >
          <Icon name="compass" size={17} />
          项目总览
        </button>
        <button
          type="button"
          className={`side-nav-item${page === "manage" ? " is-active" : ""}`}
          onClick={onManage}
        >
          <Icon name="grid" size={17} />
          项目管理
        </button>
        <button
          type="button"
          className={`side-nav-item${page === "project" ? " is-active" : ""}`}
          disabled={!projectPath}
          title={projectPath ? undefined : "先选择一个 Godot 工程"}
          onClick={onWorkflow}
        >
          <Icon name="layers" size={17} />
          转换工作流
          {projectPath && <span className="side-nav-badge">进行中</span>}
        </button>
      </nav>

      <section className="side-block">
        <header className="side-block-head">
          <span>管线进度</span>
          <span className="side-percent">{percent}%</span>
        </header>
        <div className="side-meter" aria-hidden="true">
          <span style={{ width: `${percent}%` }} />
        </div>
        <ol className="side-pipeline">
          {STEPS.map((step, index) => {
            const isDone = done.has(step.key);
            const isCurrent = projectPath != null && current === step.key;
            const state = isDone ? "done" : isCurrent ? "current" : "todo";
            return (
              <li key={step.key} className={`side-stage side-stage-${state}`}>
                <span className="side-stage-dot">
                  {isDone ? <Icon name="check" size={11} /> : <span>{index + 1}</span>}
                </span>
                <span className="side-stage-copy">
                  <span className="side-stage-label">{step.label}</span>
                  <span className="side-stage-hint">{step.hint}</span>
                </span>
              </li>
            );
          })}
        </ol>
        {!projectPath && (
          <p className="side-hint">
            <Icon name="info" size={13} />
            选择一个工程后，这里会显示实时进度。
          </p>
        )}
      </section>

      <section className="side-block side-jobs">
        <header className="side-block-head">
          <span>最近任务</span>
          <span className="side-count">{jobs.length}</span>
        </header>
        {jobs.length === 0 ? (
          <p className="side-empty">还没有运行记录。</p>
        ) : (
          <ul className="side-job-list">
            {jobs.slice(0, 5).map((job) => (
              <li key={job.id} className={`side-job side-job-${job.status}`}>
                <span className="side-job-dot" />
                <span className="side-job-copy">
                  <span className="side-job-kind">{jobLabel(job)}</span>
                  <span className="side-job-meta">
                    {statusText(job.status)} · {clockTime(job.created_at)} · #{shortHash(job.id)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="side-system">
        <button
          type="button"
          className="side-system-row"
          onClick={() => onOpenConfig()}
          title={health?.llm.base_url}
        >
          <span className={`dot ${health?.llm.configured ? "dot-ok" : "dot-warn"}`} />
          <span>LLM</span>
          <span className="side-system-value">{health?.llm.model ?? "未连接"}</span>
        </button>
        <button
          type="button"
          className="side-system-row"
          onClick={() => onOpenConfig("godot")}
          title={health?.godot.bin ?? "未配置 Godot 路径"}
        >
          <span className={`dot ${health?.godot.exists ? "dot-ok" : "dot-warn"}`} />
          <span>Godot</span>
          <span className="side-system-value">{health?.godot.exists ? "就绪" : "未配置"}</span>
        </button>
        <button type="button" className="side-system-row" onClick={() => onOpenConfig()}>
          <span className={`dot ${health ? "dot-ok" : "dot-bad"}`} />
          <span>后端</span>
          <span className="side-system-value">
            {health ? `v${health.version}` : "离线"}
          </span>
        </button>
      </section>

      <footer className="side-foot">
        <span className="side-workspace" title={health?.workspace}>
          <Icon name="folder" size={13} />
          {health ? health.workspace.split(/[\\/]/).filter(Boolean).slice(-1)[0] : "—"}
        </span>
        <button type="button" className="side-config" onClick={() => onOpenConfig()}>
          <Icon name="gear" size={16} />
        </button>
      </footer>
    </aside>
  );
}

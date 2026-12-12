import { useCallback, useEffect } from "react";

import { Icon } from "../components/Icon";
import { JobConsole } from "../components/JobConsole";
import { ProcessList, type ProcessItem } from "../components/ProcessList";
import { StepHeader } from "../components/StepHeader";
import { useJob } from "../hooks/useJob";

export interface GenerateOutcome {
  out: string;
  files: number;
  todos: number;
}

interface Props {
  projectPath: string;
  specsDir: string | null;
  onOutcome: (outcome: GenerateOutcome) => void;
  onNext: () => void;
}

export function GenerateStep({ projectPath, specsDir, onOutcome, onNext }: Props) {
  const job = useJob();

  useEffect(() => {
    const outcome = job.outcome;
    if (!outcome || typeof outcome.out !== "string") return;
    onOutcome({
      out: outcome.out,
      files: Number(outcome.files ?? 0),
      todos: Number(outcome.todos ?? 0),
    });
  }, [job.outcome, onOutcome]);

  const start = useCallback(() => {
    if (!specsDir) return;
    void job.start("generate", { project: projectPath, specs: specsDir });
  }, [job, projectPath, specsDir]);

  const succeeded = job.job?.status === "succeeded";
  const failed = Boolean(job.error) || job.job?.status === "failed";
  const files = Number(job.outcome?.files ?? job.job?.artifacts.length ?? 0);
  const todos = Number(job.outcome?.todos ?? job.job?.todos.length ?? 0);
  const out = typeof job.outcome?.out === "string" ? job.outcome.out : null;

  const process: ProcessItem[] = succeeded
    ? [
        { title: "读取并校验两份规格", note: "Schema 校验通过", state: "done" },
        { title: "复制原始工程", note: "保留资源与场景", state: "done" },
        { title: "写入权威网络层", note: "RPC 适配与状态同步", state: "done" },
        { title: "注册 autoload 与入口", note: "服务端启动链路", state: "done" },
        { title: "写出导出预设与清单", note: "含部署说明与 TODO", state: "done" },
      ]
    : [
        { title: "读取并校验两份规格", note: "Schema 校验通过", state: job.running ? "done" : "todo" },
        {
          title: "复制原始工程",
          note: "保留资源与场景",
          state: failed ? "warn" : job.running ? "active" : "todo",
        },
        { title: "写入权威网络层", note: "RPC 适配与状态同步", state: "todo" },
        { title: "注册 autoload 与入口", note: "服务端启动链路", state: "todo" },
        { title: "写出导出预设与清单", note: "含部署说明与 TODO", state: "todo" },
      ];

  return (
    <div className="step-body">
      <StepHeader
        index="04"
        icon="cpu"
        title="按规格生成服务端"
        caption="复制输入工程，写入网络层、补 autoload，并写出导出预设与部署清单。refactors 会作为 TODO 留出。"
        tags={[
          { label: "Godot 原生", tone: "accent" },
          { label: "GDScript", tone: "blue" },
          { label: "保留资源与场景", tone: "ok" },
        ]}
      />

      <div className="analysis-grid">
        <section className="panel">
          <header className="panel-head">
            <div>
              <span className="section-kicker">GENERATION PLAN</span>
              <h2>生成计划</h2>
              <p className="muted small">
                生成器只做规格里写明的事；规格没覆盖的改造会以 TODO 列出，交给人工补全。
              </p>
            </div>
            <span className={`panel-badge panel-badge-${job.running ? "busy" : succeeded ? "ok" : "idle"}`}>
              <Icon name={succeeded ? "checkCircle" : job.running ? "activity" : "layers"} size={14} />
              {succeeded ? "已完成" : job.running ? "生成中" : "待运行"}
            </span>
          </header>

          <ProcessList items={process} title="执行顺序" caption="规格 → 工程" />

          {succeeded && (
            <div className="result-grid">
              <div className="result-card">
                <span className="result-icon">
                  <Icon name="box" size={17} />
                </span>
                <span>
                  <strong>{files}</strong>
                  <small>写入文件</small>
                </span>
              </div>
              <div className="result-card">
                <span className="result-icon">
                  <Icon name="alert" size={17} />
                </span>
                <span>
                  <strong>{todos}</strong>
                  <small>待补 TODO</small>
                </span>
              </div>
              <div className="result-card result-card-wide">
                <span className="result-icon">
                  <Icon name="folder" size={17} />
                </span>
                <span className="result-copy">
                  <small>输出目录</small>
                  <code>{out ?? "见产物列表"}</code>
                </span>
              </div>
            </div>
          )}

          <div className="action-bar action-bar-inline">
            <span className="action-note">
              <Icon name="info" size={14} />
              {succeeded
                ? "服务端工程已就绪，可以进入导出阶段。"
                : job.running
                  ? "正在生成，完成后会自动汇总文件与 TODO。"
                  : "生成是纯本地操作，不会修改原始工程目录。"}
            </span>
            <div className="action-buttons">
              {succeeded && (
                <button type="button" className="btn" onClick={onNext}>
                  下一步：导出
                  <Icon name="arrowRight" size={14} />
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                disabled={job.running || !specsDir}
                onClick={start}
              >
                {job.running ? (
                  <>
                    <span className="spinner" />
                    生成中…
                  </>
                ) : succeeded ? (
                  <>
                    <Icon name="refresh" size={15} />
                    重新生成
                  </>
                ) : (
                  <>
                    <Icon name="play" size={15} />
                    开始生成
                  </>
                )}
              </button>
            </div>
          </div>

          {!specsDir && <p className="alert alert-warn">缺少规格目录，请先完成「分析」步骤。</p>}
        </section>

        <aside className="stack">
          <section className="panel">
            <header className="panel-head">
              <div>
                <span className="section-kicker">DELIVERABLES</span>
                <h2>将写入什么</h2>
              </div>
            </header>
            <ul className="meta-list meta-list-rich">
              <li>
                <span>
                  <Icon name="layers" size={13} />
                  autoload
                </span>
                <strong>网络单例注册</strong>
              </li>
              <li>
                <span>
                  <Icon name="globe" size={13} />
                  网络层
                </span>
                <strong>@rpc / 同步机制</strong>
              </li>
              <li>
                <span>
                  <Icon name="rocket" size={13} />
                  导出
                </span>
                <strong>preset + 部署清单</strong>
              </li>
              <li>
                <span>
                  <Icon name="file" size={13} />
                  文档
                </span>
                <strong>使用说明 + TODO</strong>
              </li>
            </ul>
          </section>

          <section className="panel note-panel">
            <header className="panel-head">
              <div>
                <span className="section-kicker">REVIEW GATE</span>
                <h2>人工复核点</h2>
              </div>
            </header>
            <ul className="check-list">
              <li className="is-info">
                <span className="check-icon">
                  <Icon name="shield" size={13} />
                </span>
                <span className="check-copy">
                  <strong>先校验再用</strong>
                  <span>建议在上一阶段跑一次 Godot 内省校验。</span>
                </span>
              </li>
              <li className="is-info">
                <span className="check-icon">
                  <Icon name="terminal" size={13} />
                </span>
                <span className="check-copy">
                  <strong>查看 TODO</strong>
                  <span>生成后逐条确认需人工补全的 refactor。</span>
                </span>
              </li>
              <li className="is-info">
                <span className="check-icon">
                  <Icon name="play" size={13} />
                </span>
                <span className="check-copy">
                  <strong>本地起服</strong>
                  <span>用 Godot 打开生成工程，先跑 headless 冒烟测试。</span>
                </span>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <JobConsole
        job={job.job}
        events={job.events}
        stream={job.stream}
        running={job.running}
        error={job.error}
        onCancel={job.cancel}
      />
    </div>
  );
}

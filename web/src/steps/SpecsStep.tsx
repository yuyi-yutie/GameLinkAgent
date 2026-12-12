import { useCallback, useMemo } from "react";

import { Icon } from "../components/Icon";
import { JobConsole } from "../components/JobConsole";
import { ProcessList, type ProcessItem } from "../components/ProcessList";
import { SpecEditor } from "../components/SpecEditor";
import { StepHeader } from "../components/StepHeader";
import { VerifyList, type VerifyIssue } from "../components/VerifyList";
import { useJob } from "../hooks/useJob";

interface Props {
  projectPath: string;
  specsDir: string | null;
  specs: string[];
  onNext: () => void;
}

export function SpecsStep({ projectPath, specsDir, specs, onNext }: Props) {
  const job = useJob();

  const issues = useMemo<VerifyIssue[]>(
    () =>
      job.events
        .filter((event) => event.type === "issue")
        .map((event) => ({
          severity: String(event.data.severity ?? "info"),
          message: String(event.data.message ?? ""),
        })),
    [job.events],
  );

  const counts = useMemo(
    () => ({
      error: issues.filter((issue) => issue.severity === "error").length,
      warning: issues.filter((issue) => issue.severity === "warning").length,
      info: issues.filter((issue) => issue.severity === "info").length,
    }),
    [issues],
  );

  const succeeded = job.job?.status === "succeeded";
  const failed = Boolean(job.error) || job.job?.status === "failed";

  const process: ProcessItem[] = succeeded
    ? [
        { title: "读取两份 YAML 规格", state: "done" },
        { title: "启动 headless Godot 内省", note: "@rpc / autoload / 场景", state: "done" },
        { title: "逐条比对规格与实现", state: "done" },
        { title: "汇总错误 / 幻觉 / 遗漏", state: "done" },
      ]
    : [
        { title: "读取两份 YAML 规格", state: job.running ? "done" : "todo" },
        {
          title: "启动 headless Godot 内省",
          note: "@rpc / autoload / 场景",
          state: failed ? "warn" : job.running ? "active" : "todo",
        },
        { title: "逐条比对规格与实现", state: "todo" },
        { title: "汇总错误 / 幻觉 / 遗漏", state: "todo" },
      ];

  const runVerify = useCallback(() => {
    if (!specsDir) return;
    void job.start("verify", { project: projectPath, specs: specsDir });
  }, [job, projectPath, specsDir]);

  if (!specsDir || specs.length === 0) {
    return (
      <div className="step-body">
        <StepHeader
          index="03"
          icon="shield"
          title="规格审阅"
          caption="协议规格与服务端架构规格是生成的唯一契约。先回「分析」阶段产出规格。"
          tags={[{ label: "等待规格", tone: "warn" }]}
        />
        <div className="empty-state empty-state-lg">
          <span className="empty-icon">
            <Icon name="shield" size={22} />
          </span>
          <h3>还没有可审阅的规格</h3>
          <p className="muted small">回到「分析」步骤跑一次，分析会同时导出两份 YAML 规格。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="step-body">
      <StepHeader
        index="03"
        icon="shield"
        title="规格审阅"
        caption="所有代码都由规格派生。修改后保存，服务端会按 JSON Schema 校验；再用 Godot 内省检查幻觉与遗漏。"
        tags={[
          { label: `${specs.length} 份契约`, tone: "accent" },
          { label: "JSON Schema", tone: "blue" },
          { label: "可编辑", tone: "ok" },
        ]}
      />

      <div className="contract-strip">
        <span className="contract-icon">
          <Icon name="shield" size={17} />
        </span>
        <p>
          <strong>规格是唯一契约。</strong>
          协议描述 @rpc 与消息流，架构描述节点树、autoload 与状态归属；两者通过 Schema
          校验后，生成阶段只按规格落码。
        </p>
        <span className="mini-tag mini-tag-ok">只读事实来源</span>
      </div>

      <div className="spec-grid">
        {specs.map((path, index) => {
          const name = path.split(/[\\/]/).pop() ?? path;
          const title = name.startsWith("protocol")
            ? "协议规格"
            : name.startsWith("server-architecture")
              ? "服务端架构规格"
              : name;
          return (
            <SpecEditor
              key={path}
              artifactPath={path}
              title={title}
              note={index === 0 ? "RPC 方法、消息与状态同步契约" : "节点树、autoload 与服务端职责"}
            />
          );
        })}
      </div>

      <section className="panel verify-panel">
        <header className="panel-head">
          <div>
            <span className="section-kicker">CONSISTENCY CHECK</span>
            <h2>一致性校验</h2>
            <p className="muted small">
              用 headless Godot 内省工程里真实存在的 @rpc 与 autoload，与规格逐条比对，抓 LLM
              的幻觉与遗漏。
            </p>
          </div>
          <div className="verify-summary">
            <span className="verify-stat verify-stat-error">
              <strong>{counts.error}</strong>
              <span>错误</span>
            </span>
            <span className="verify-stat verify-stat-warning">
              <strong>{counts.warning}</strong>
              <span>疑似幻觉</span>
            </span>
            <span className="verify-stat verify-stat-info">
              <strong>{counts.info}</strong>
              <span>遗漏</span>
            </span>
          </div>
        </header>

        <div className="verify-layout">
          <ProcessList items={process} title="校验流程" caption="headless Godot 内省" />
          <div className="verify-action">
            <div className="verify-action-copy">
              <strong>
                {succeeded
                  ? counts.error + counts.warning + counts.info === 0
                    ? "规格与工程一致"
                    : "校验完成，查看下方问题"
                  : "准备好后开始内省"}
              </strong>
              <span>
                需要已配置 Godot 引擎路径；不会修改工程，只读内省。
              </span>
            </div>
            <div className="action-buttons">
              <button type="button" className="btn btn-secondary" disabled={job.running} onClick={runVerify}>
                {job.running ? (
                  <>
                    <span className="spinner" />
                    校验中…
                  </>
                ) : (
                  <>
                    <Icon name="scan" size={15} />
                    用 Godot 内省校验
                  </>
                )}
              </button>
              <button type="button" className="btn btn-primary" onClick={onNext}>
                下一步：生成
                <Icon name="arrowRight" size={15} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <JobConsole
        job={job.job}
        events={job.events}
        stream={job.stream}
        running={job.running}
        error={job.error}
        onCancel={job.cancel}
        showIssues={false}
      />

      {(issues.length > 0 || succeeded) && <VerifyList issues={issues} />}
    </div>
  );
}

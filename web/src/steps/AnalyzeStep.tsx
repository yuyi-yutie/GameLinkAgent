import { useCallback, useEffect, useState } from "react";

import { api } from "../api";
import { Icon } from "../components/Icon";
import { JobConsole } from "../components/JobConsole";
import { OptionsForm } from "../components/OptionsForm";
import { ProcessList, type ProcessItem } from "../components/ProcessList";
import { ReportView } from "../components/ReportView";
import { StepHeader } from "../components/StepHeader";
import { useJob } from "../hooks/useJob";
import { message } from "../lib/format";
import type { DesignerOptions } from "../types";

export interface AnalyzeOutcome {
  report: string | null;
  specs: string[];
  out: string | null;
}

interface Props {
  projectPath: string;
  choices: Record<string, string[]>;
  options: DesignerOptions | null;
  onOptions: (next: DesignerOptions) => void;
  onOutcome: (outcome: AnalyzeOutcome) => void;
  onNext: () => void;
}

export function AnalyzeStep({
  projectPath,
  choices,
  options,
  onOptions,
  onOutcome,
  onNext,
}: Props) {
  const job = useJob();
  const [report, setReport] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const outcome = job.outcome;
    if (!outcome) return;

    const reportPath = typeof outcome.report === "string" ? outcome.report : null;
    const specs = Array.isArray(outcome.specs) ? (outcome.specs as string[]) : [];
    const out = typeof outcome.out === "string" ? outcome.out : null;

    onOutcome({ report: reportPath, specs, out });
    if (!reportPath) return;
    api
      .artifact(reportPath)
      .then((artifact) => setReport(artifact.text))
      .catch((cause) => setLoadError(message(cause)));
  }, [job.outcome, onOutcome]);

  const start = useCallback(() => {
    if (!options) return;
    setReport(null);
    setLoadError(null);
    void job.start("analyze", {
      project: projectPath,
      options: { ...options },
      emit_specs: true,
    });
  }, [job, options, projectPath]);

  const status = job.job?.status;
  const succeeded = status === "succeeded";
  const streaming = job.stream.reasoning.length + job.stream.content.length > 0;
  const failed = Boolean(job.error) || status === "failed";

  const process: ProcessItem[] = succeeded
    ? [
        { title: "汇总工程上下文", note: "项目结构、脚本与场景清单", state: "done" },
        { title: "组装提示与设计选项", note: "权威模型、同步机制、传输层", state: "done" },
        { title: "LLM 推理与结构化输出", note: "流式推理 + 结构化结果", state: "done" },
        { title: "解析报告", note: "Markdown 分析报告", state: "done" },
        { title: "写出两份规格", note: "protocol / server-architecture", state: "done" },
      ]
    : [
        { title: "汇总工程上下文", note: "项目结构、脚本与场景清单", state: "done" },
        {
          title: "组装提示与设计选项",
          note: "权威模型、同步机制、传输层",
          state: job.running ? "done" : "todo",
        },
        {
          title: "LLM 推理与结构化输出",
          note: streaming ? "正在接收流式输出…" : "等待模型响应",
          state: failed ? "warn" : job.running ? "active" : "todo",
        },
        {
          title: "解析报告",
          note: "Markdown 分析报告",
          state: "todo",
        },
        {
          title: "写出两份规格",
          note: "protocol / server-architecture",
          state: "todo",
        },
      ];

  return (
    <div className="step-body">
      <StepHeader
        index="02"
        icon="sparkles"
        title="LLM 分析与规格产出"
        caption="模型读取工程上下文，输出分析报告，并同时写出协议规格与服务端架构规格。"
        tags={[
          { label: "流式推理", tone: "accent" },
          { label: "结构化输出", tone: "blue" },
          { label: "自动导出规格", tone: "ok" },
        ]}
      />

      <div className="analysis-grid">
        <section className="panel options-panel">
          <header className="panel-head">
            <div>
              <span className="section-kicker">DESIGN OPTIONS</span>
              <h2>生成选项</h2>
              <p className="muted small">
                这些选项会写入规格并直接决定服务端实现。分析开始后不可修改，建议先设好。
              </p>
            </div>
            <span className={`panel-badge panel-badge-${job.running ? "busy" : "idle"}`}>
              <Icon name={job.running ? "activity" : "gear"} size={14} />
              {job.running ? "已锁定" : "可编辑"}
            </span>
          </header>
          {options ? (
            <OptionsForm
              choices={choices}
              value={options}
              disabled={job.running}
              onChange={onOptions}
            />
          ) : (
            <p className="muted">加载选项…</p>
          )}
          <div className="action-bar action-bar-inline">
            <span className="action-note">
              <Icon name="info" size={14} />
              {succeeded
                ? "分析已完成，报告与规格已写入工作区。"
                : job.running
                  ? "正在运行，可在下方实时查看推理与事件。"
                  : "分析会产生一份报告与两份 YAML 规格。"}
            </span>
            <div className="action-buttons">
              {succeeded && (
                <button type="button" className="btn" onClick={onNext}>
                  下一步：审阅规格
                  <Icon name="arrowRight" size={14} />
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                disabled={job.running || !options}
                onClick={start}
              >
                {job.running ? (
                  <>
                    <span className="spinner" />
                    分析中…
                  </>
                ) : succeeded ? (
                  <>
                    <Icon name="refresh" size={15} />
                    重新分析
                  </>
                ) : (
                  <>
                    <Icon name="play" size={15} />
                    开始分析
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        <aside className="stack">
          <section className="panel">
            <header className="panel-head">
              <div>
                <span className="section-kicker">RUN PROFILE</span>
                <h2>本次运行</h2>
              </div>
            </header>
            <ul className="meta-list">
              <li>
                <span>模式</span>
                <strong>流式推理 + 结构化输出</strong>
              </li>
              <li>
                <span>规格</span>
                <strong>自动导出 2 份</strong>
              </li>
              <li>
                <span>输出目录</span>
                <strong>specs/</strong>
              </li>
              <li>
                <span>可取消</span>
                <strong>是 · 随时中断</strong>
              </li>
            </ul>
          </section>

          <ProcessList items={process} title="分析流水线" caption="实时状态" />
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

      {loadError && <p className="alert alert-bad">{loadError}</p>}
      {report && <ReportView source={report} title="分析报告" />}
    </div>
  );
}

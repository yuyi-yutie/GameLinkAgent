import { useCallback, useEffect, useState } from "react";

import { api } from "../api";
import { Icon } from "../components/Icon";
import { JobConsole } from "../components/JobConsole";
import { ProcessList, type ProcessItem } from "../components/ProcessList";
import { ReportView } from "../components/ReportView";
import { StepHeader } from "../components/StepHeader";
import { useJob } from "../hooks/useJob";
import { message } from "../lib/format";

export interface DeployOutcome {
  dist: string;
  files: number;
}

interface Props {
  serverDir: string | null;
  onOutcome: (outcome: DeployOutcome) => void;
}

export function DeployStep({ serverDir, onOutcome }: Props) {
  const job = useJob();
  const [guide, setGuide] = useState<string | null>(null);
  const [guideError, setGuideError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const outcome = job.outcome;
    if (!outcome || typeof outcome.dist !== "string") return;
    onOutcome({ dist: outcome.dist, files: Number(outcome.files ?? 0) });

    const guidePath = (job.job?.artifacts ?? []).find((artifact) =>
      artifact.path.endsWith("使用说明.md"),
    )?.path;
    if (!guidePath) return;
    api
      .artifact(guidePath)
      .then((artifact) => setGuide(artifact.text))
      .catch((cause) => setGuideError(message(cause)));
  }, [job.outcome, job.job, onOutcome]);

  const start = useCallback(() => {
    if (!serverDir) return;
    setGuide(null);
    setGuideError(null);
    void job.start("deploy", { server: serverDir });
  }, [job, serverDir]);

  const succeeded = job.job?.status === "succeeded";
  const failed = Boolean(job.error) || job.job?.status === "failed";
  const files = Number(job.outcome?.files ?? job.job?.artifacts.length ?? 0);
  const dist = typeof job.outcome?.dist === "string" ? job.outcome.dist : null;

  const process: ProcessItem[] = succeeded
    ? [
        { title: "构建部署计划", note: "目标平台、端口与产物目录", state: "done" },
        { title: "导出 headless 服务端", note: "Godot CLI 单文件导出", state: "done" },
        { title: "写入服务脚本", note: "启动脚本与防火墙规则", state: "done" },
        { title: "生成部署说明", note: "使用说明.md", state: "done" },
      ]
    : [
        { title: "构建部署计划", note: "目标平台、端口与产物目录", state: job.running ? "done" : "todo" },
        {
          title: "导出 headless 服务端",
          note: "Godot CLI 单文件导出",
          state: failed ? "warn" : job.running ? "active" : "todo",
        },
        { title: "写入服务脚本", note: "启动脚本与防火墙规则", state: "todo" },
        { title: "生成部署说明", note: "使用说明.md", state: "todo" },
      ];

  const copyDist = () => {
    if (!dist) return;
    const pending = navigator.clipboard?.writeText(dist);
    if (!pending) return;
    void pending.then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="step-body">
      <StepHeader
        index="05"
        icon="rocket"
        title="导出可部署服务端"
        caption="用 Godot CLI 导出单文件 Windows 服务端，并生成部署说明与防火墙 / 服务脚本。全程不触碰远端服务器。"
        tags={[
          { label: "headless", tone: "accent" },
          { label: "Windows", tone: "blue" },
          { label: "本地导出", tone: "ok" },
        ]}
      />

      <div className="analysis-grid">
        <section className="panel">
          <header className="panel-head">
            <div>
              <span className="section-kicker">DEPLOY PLAN</span>
              <h2>导出计划</h2>
              <p className="muted small">
                首次导出需要 Godot 导入资源，通常比后续导出更慢。导出过程可随时取消。
              </p>
            </div>
            <span className={`panel-badge panel-badge-${job.running ? "busy" : succeeded ? "ok" : "idle"}`}>
              <Icon name={succeeded ? "checkCircle" : job.running ? "activity" : "rocket"} size={14} />
              {succeeded ? "已导出" : job.running ? "导出中" : "待运行"}
            </span>
          </header>

          <ProcessList items={process} title="执行顺序" caption="服务端 → 部署包" />

          {serverDir ? (
            <div className="target-card">
              <span className="target-icon">
                <Icon name="cpu" size={16} />
              </span>
              <span className="target-copy">
                <span className="target-label">服务端工程</span>
                <code>{serverDir}</code>
              </span>
            </div>
          ) : (
            <p className="alert alert-warn">还没有生成的服务端工程，请先完成「生成」步骤。</p>
          )}

          {succeeded && (
            <div className="result-grid">
              <div className="result-card">
                <span className="result-icon">
                  <Icon name="box" size={17} />
                </span>
                <span>
                  <strong>{files}</strong>
                  <small>导出文件</small>
                </span>
              </div>
              <div className="result-card">
                <span className="result-icon">
                  <Icon name="globe" size={17} />
                </span>
                <span>
                  <strong>headless</strong>
                  <small>服务端模式</small>
                </span>
              </div>
              <div className="result-card result-card-wide">
                <button type="button" className="result-copy result-copy-button" onClick={copyDist}>
                  <small>产物目录 · {copied ? "已复制" : "点击复制"}</small>
                  <code>{dist ?? "见产物列表"}</code>
                </button>
                <Icon name="copy" size={15} />
              </div>
            </div>
          )}

          <div className="action-bar action-bar-inline">
            <span className="action-note">
              <Icon name="info" size={14} />
              {succeeded
                ? "导出完成，按使用说明把 dist 目录复制到目标机器即可。"
                : job.running
                  ? "正在调用 Godot 导出，首次可能较慢。"
                  : "导出不会启动服务器，也不会修改任何远端配置。"}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={job.running || !serverDir}
              onClick={start}
            >
              {job.running ? (
                <>
                  <span className="spinner" />
                  导出中…
                </>
              ) : succeeded ? (
                <>
                  <Icon name="refresh" size={15} />
                  重新导出
                </>
              ) : (
                <>
                  <Icon name="rocket" size={15} />
                  导出服务端
                </>
              )}
            </button>
          </div>
        </section>

        <aside className="stack">
          <section className="panel">
            <header className="panel-head">
              <div>
                <span className="section-kicker">PACKAGE</span>
                <h2>部署包里有什么</h2>
              </div>
            </header>
            <ul className="meta-list meta-list-rich">
              <li>
                <span>
                  <Icon name="box" size={13} />
                  二进制
                </span>
                <strong>headless server</strong>
              </li>
              <li>
                <span>
                  <Icon name="terminal" size={13} />
                  脚本
                </span>
                <strong>启动 / 防火墙</strong>
              </li>
              <li>
                <span>
                  <Icon name="book" size={13} />
                  文档
                </span>
                <strong>使用说明.md</strong>
              </li>
              <li>
                <span>
                  <Icon name="shield" size={13} />
                  安全
                </span>
                <strong>仅本机操作</strong>
              </li>
            </ul>
          </section>

          <section className="panel note-panel">
            <header className="panel-head">
              <div>
                <span className="section-kicker">BEFORE YOU SHIP</span>
                <h2>上线前</h2>
              </div>
            </header>
            <ul className="check-list">
              <li className="is-info">
                <span className="check-icon">
                  <Icon name="play" size={13} />
                </span>
                <span className="check-copy">
                  <strong>本地冒烟</strong>
                  <span>先在本机启动服务端，确认端口与日志正常。</span>
                </span>
              </li>
              <li className="is-info">
                <span className="check-icon">
                  <Icon name="globe" size={13} />
                </span>
                <span className="check-copy">
                  <strong>放行端口</strong>
                  <span>按使用说明配置防火墙与端口映射。</span>
                </span>
              </li>
              <li className="is-info">
                <span className="check-icon">
                  <Icon name="users" size={13} />
                </span>
                <span className="check-copy">
                  <strong>联机验证</strong>
                  <span>用两台客户端连接，验证房间与同步。</span>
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

      {guideError && <p className="alert alert-bad">{guideError}</p>}
      {guide && <ReportView source={guide} title="部署说明（使用说明.md）" />}
    </div>
  );
}

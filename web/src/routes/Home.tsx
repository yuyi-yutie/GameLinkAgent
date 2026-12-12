import { DirPicker } from "../components/DirPicker";
import { Icon, type IconName } from "../components/Icon";
import { clockTime, duration, statusText } from "../lib/format";
import type { Health, Job } from "../types";

interface Props {
  health: Health | null;
  jobs: Job[];
  onPick: (path: string) => void;
}

const FLOW: { title: string; note: string; icon: IconName; output: string }[] = [
  { title: "导入工程", note: "扫描 project.godot / autoload / 场景", icon: "folder", output: "工程摘要" },
  { title: "LLM 分析", note: "推理玩法结构与网络改造面", icon: "sparkles", output: "分析报告" },
  { title: "审阅规格", note: "协议 + 架构，JSON Schema 校验", icon: "shield", output: "2 份规格" },
  { title: "生成服务端", note: "注入权威网络层与 autoload", icon: "cpu", output: "服务端工程" },
  { title: "导出部署", note: "Godot headless 打包与部署说明", icon: "rocket", output: "可部署产物" },
];

const KIND_LABEL: Record<string, string> = {
  inspect: "解析工程",
  analyze: "LLM 分析",
  generate: "代码生成",
  verify: "一致性校验",
  deploy: "导出服务端",
};

const CAPABILITIES: { title: string; body: string; icon: IconName }[] = [
  {
    title: "权威模型可配置",
    body: "服务端权威 / 客户端预测 / 混合同步，全部由规格与设计选项决定。",
    icon: "shield",
  },
  {
    title: "规格即契约",
    body: "先产出协议与服务端架构，两份 YAML 经过 Schema 校验才允许生成。",
    icon: "book",
  },
  {
    title: "Godot 原生实现",
    body: "生成的是 GDScript 工程与 @rpc 调用，不是外部框架或代理层。",
    icon: "gamepad",
  },
  {
    title: "本地优先",
    body: "分析、校验、导出都在本机完成，不触碰任何远端服务器。",
    icon: "terminal",
  },
];

function shorten(path: string, keep = 3): string {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts.length <= keep ? path : `…/${parts.slice(-keep).join("/")}`;
}

export function Home({ health, jobs, onPick }: Props) {
  const succeeded = jobs.filter((job) => job.status === "succeeded").length;
  const artifacts = jobs.reduce((total, job) => total + job.artifacts.length, 0);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="home">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-eyebrow">
            <span className="live-dot" />
            Godot 单机 → 权威联机服务端
          </span>
          <h1>
            把单机游戏，
            <br />
            交给一条可审阅的转换管线。
          </h1>
          <p>
            导入 Godot 工程，LLM 分析玩法与网络改造面，人工审阅协议与架构规格，
            再生成 Godot 原生 headless 权威服务端并导出部署包。
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => scrollTo("picker")}>
              <Icon name="folder" size={16} />
              选择 Godot 工程
            </button>
            <button type="button" className="btn btn-lg" onClick={() => scrollTo("pipeline")}>
              <Icon name="layers" size={16} />
              查看转换管线
            </button>
          </div>
          <dl className="hero-stats">
            <div>
              <dt>5</dt>
              <dd>自动化阶段</dd>
            </div>
            <div>
              <dt>2</dt>
              <dd>规格契约</dd>
            </div>
            <div>
              <dt>{jobs.length}</dt>
              <dd>本地任务</dd>
            </div>
            <div>
              <dt>{artifacts}</dt>
              <dd>已产出文件</dd>
            </div>
          </dl>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="hero-glow" />
          <div className="flow-card">
            <header className="flow-card-head">
              <span className="flow-card-title">
                <Icon name="activity" size={14} />
                PIPELINE
              </span>
              <span className="flow-card-state">
                <span className="live-dot" />
                就绪
              </span>
            </header>
            <ol className="flow-list">
              {FLOW.map((stage, index) => (
                <li key={stage.title} className="flow-node" style={{ animationDelay: `${index * 180}ms` }}>
                  <span className="flow-node-dot">
                    <Icon name={stage.icon} size={15} />
                  </span>
                  <span className="flow-node-copy">
                    <strong>{stage.title}</strong>
                    <small>{stage.note}</small>
                  </span>
                  <span className="flow-node-out">{stage.output}</span>
                </li>
              ))}
            </ol>
            <footer className="flow-card-foot">
              <span>state machine</span>
              <span>5 / 5 stages wired</span>
            </footer>
          </div>
        </div>
      </section>

      <section id="pipeline" className="section">
        <header className="section-head">
          <div>
            <span className="section-kicker">END-TO-END PIPELINE</span>
            <h2>一条管线，五个可回看的阶段</h2>
          </div>
          <span className="mini-tag mini-tag-accent">可中断 · 可重跑 · 全程留痕</span>
        </header>
        <div className="pipe-grid">
          {FLOW.map((stage, index) => (
            <article key={stage.title} className="pipe-card" style={{ animationDelay: `${index * 70}ms` }}>
              <span className="pipe-card-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="pipe-card-icon">
                <Icon name={stage.icon} size={20} />
              </span>
              <h3>{stage.title}</h3>
              <p>{stage.note}</p>
              <span className="pipe-card-out">
                <Icon name="arrowRight" size={13} />
                {stage.output}
              </span>
              {index < FLOW.length - 1 && <span className="pipe-card-link" aria-hidden="true" />}
            </article>
          ))}
        </div>
      </section>

      <section className="home-split">
        <div id="picker" className="panel panel-picker">
          <header className="panel-head">
            <div>
              <span className="section-kicker">STEP 01 · IMPORT</span>
              <h2>选择 Godot 工程</h2>
              <p className="muted small">
                挑一个包含 <code>project.godot</code> 的目录。只会读取本地文件，不会上传。
              </p>
            </div>
            <span className="panel-badge">
              <Icon name="scan" size={14} />
              自动识别
            </span>
          </header>
          <DirPicker onPick={onPick} />
        </div>

        <aside className="home-aside">
          <section className="panel env-card">
            <header className="panel-head">
              <div>
                <span className="section-kicker">ENVIRONMENT</span>
                <h2>运行环境</h2>
              </div>
            </header>
            <ul className="env-list">
              <li>
                <span className="env-icon">
                  <Icon name="sparkles" size={16} />
                </span>
                <span className="env-copy">
                  <span className="env-label">LLM 供应商</span>
                  <span className="env-value" title={health?.llm.base_url}>
                    {health ? health.llm.model : "未连接"}
                  </span>
                </span>
                <span className={`dot ${health?.llm.configured ? "dot-ok" : "dot-warn"}`} />
              </li>
              <li>
                <span className="env-icon">
                  <Icon name="cpu" size={16} />
                </span>
                <span className="env-copy">
                  <span className="env-label">Godot 引擎</span>
                  <span className="env-value" title={health?.godot.bin ?? undefined}>
                    {health?.godot.exists
                      ? shorten(health.godot.bin ?? "", 2)
                      : "未配置路径"}
                  </span>
                </span>
                <span className={`dot ${health?.godot.exists ? "dot-ok" : "dot-warn"}`} />
              </li>
              <li>
                <span className="env-icon">
                  <Icon name="globe" size={16} />
                </span>
                <span className="env-copy">
                  <span className="env-label">部署目标</span>
                  <span className="env-value">{health?.deploy.host ?? "仅本地导出"}</span>
                </span>
                <span className={`dot ${health?.deploy.host ? "dot-ok" : "dot-muted"}`} />
              </li>
              <li>
                <span className="env-icon">
                  <Icon name="folder" size={16} />
                </span>
                <span className="env-copy">
                  <span className="env-label">工作区</span>
                  <span className="env-value" title={health?.workspace}>
                    {health ? shorten(health.workspace, 2) : "—"}
                  </span>
                </span>
                <span className={`dot ${health ? "dot-ok" : "dot-bad"}`} />
              </li>
            </ul>
            <p className="env-note">
              <Icon name="info" size={13} />
              缺少 Godot 路径时仍可完成分析与规格审阅，但一致性校验与导出会跳过。
            </p>
          </section>

          <section className="panel cap-card">
            <header className="panel-head">
              <div>
                <span className="section-kicker">WHY IT WORKS</span>
                <h2>设计原则</h2>
              </div>
            </header>
            <ul className="cap-list">
              {CAPABILITIES.map((item) => (
                <li key={item.title}>
                  <span className="cap-icon">
                    <Icon name={item.icon} size={15} />
                  </span>
                  <span className="cap-copy">
                    <strong>{item.title}</strong>
                    <span>{item.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </section>

      <section className="section">
        <header className="section-head">
          <div>
            <span className="section-kicker">ACTIVITY</span>
            <h2>最近任务</h2>
          </div>
          <span className="muted small">
            {jobs.length > 0 ? `${succeeded} 个成功 · 最新 ${clockTime(jobs[0]?.created_at ?? null)}` : "尚无记录"}
          </span>
        </header>

        {jobs.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <Icon name="terminal" size={22} />
            </span>
            <h3>任务队列是空的</h3>
            <p className="muted small">选择工程并运行一次分析，这里会留下完整的执行记录。</p>
            <button type="button" className="btn btn-ghost" onClick={() => scrollTo("picker")}>
              去选择工程
              <Icon name="arrowRight" size={14} />
            </button>
          </div>
        ) : (
          <ul className="job-cards">
            {jobs.slice(0, 8).map((job) => (
              <li key={job.id} className="job-card">
                <span className={`job-card-mark job-card-mark-${job.status}`}>
                  <Icon
                    name={
                      job.status === "succeeded"
                        ? "check"
                        : job.status === "failed"
                          ? "x"
                          : job.status === "running"
                            ? "activity"
                            : "clock"
                    }
                    size={16}
                  />
                </span>
                <span className="job-card-copy">
                  <span className="job-card-top">
                    <strong>{KIND_LABEL[job.kind] ?? job.kind}</strong>
                    <span className={`pill pill-${job.status}`}>{statusText(job.status)}</span>
                  </span>
                  <span className="job-card-meta">
                    <span>
                      <Icon name="clock" size={12} />
                      {clockTime(job.created_at)}
                    </span>
                    <span>
                      <Icon name="activity" size={12} />
                      {duration(job)}
                    </span>
                    <span>
                      <Icon name="box" size={12} />
                      {job.artifacts.length} 产物
                    </span>
                    {job.todos.length > 0 && (
                      <span>
                        <Icon name="alert" size={12} />
                        {job.todos.length} TODO
                      </span>
                    )}
                  </span>
                  {job.error && <span className="job-card-error">{job.error}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="home-foot">
        <span>
          GameLink Agent {health ? `v${health.version}` : ""} · 本地运行 · 无远端上传
        </span>
        <span>Godot 4 · FastAPI · React</span>
      </footer>
    </main>
  );
}

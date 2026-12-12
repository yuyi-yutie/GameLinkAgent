import { Icon, type IconName } from "../components/Icon";
import { ProcessList } from "../components/ProcessList";
import { StepHeader } from "../components/StepHeader";
import type { ProjectInfo } from "../types";

interface Props {
  project: ProjectInfo | null;
  error: string | null;
  onNext: () => void;
}

interface Fact {
  label: string;
  value: string;
  hint?: string;
  icon: IconName;
  wide?: boolean;
}

function groupFiles(files: string[]) {
  const groups = {
    scripts: [] as string[],
    scenes: [] as string[],
    resources: [] as string[],
    config: [] as string[],
    other: [] as string[],
  };
  for (const file of files) {
    const ext = file.split(".").pop()?.toLowerCase() ?? "";
    if (ext === "gd") groups.scripts.push(file);
    else if (ext === "tscn" || ext === "scn") groups.scenes.push(file);
    else if (ext === "tres" || ext === "res") groups.resources.push(file);
    else if (ext === "godot" || ext === "cfg") groups.config.push(file);
    else groups.other.push(file);
  }
  return groups;
}

const GROUPS: { key: keyof ReturnType<typeof groupFiles>; label: string; icon: IconName }[] = [
  { key: "scripts", label: "脚本", icon: "terminal" },
  { key: "scenes", label: "场景", icon: "layers" },
  { key: "resources", label: "资源", icon: "box" },
  { key: "config", label: "配置", icon: "gear" },
  { key: "other", label: "其它", icon: "file" },
];

export function ImportStep({ project, error, onNext }: Props) {
  if (error) return <p className="alert alert-bad">{error}</p>;

  if (!project) {
    return (
      <div className="step-body">
        <div className="loading-stack">
          <div className="skeleton skeleton-title" />
          <div className="skeleton-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="skeleton skeleton-card" />
            ))}
          </div>
          <p className="muted small">正在解析 project.godot、autoload 与文件树…</p>
        </div>
      </div>
    );
  }

  const groups = groupFiles(project.file_tree);
  const facts: Fact[] = [
    { label: "工程名", value: project.name, hint: "来自 project.godot", icon: "gamepad" },
    { label: "根目录", value: project.root, hint: "只读扫描", icon: "folder", wide: true },
    { label: "主场景", value: project.main_scene ?? "未指定", hint: "run/main_scene", icon: "play" },
    { label: "引擎特性", value: project.features.join(", ") || "未知", hint: "config/features", icon: "cpu" },
    {
      label: "autoload",
      value: Object.keys(project.autoloads).join(", ") || "无",
      hint: `${Object.keys(project.autoloads).length} 个全局单例`,
      icon: "layers",
    },
    {
      label: "文件规模",
      value: `${project.counts.scripts} 脚本 · ${project.counts.scenes} 场景 · ${project.counts.resources} 资源`,
      hint: `${project.file_tree.length} 个条目被索引`,
      icon: "database",
    },
  ];

  const checks = [
    {
      title: "project.godot 可解析",
      note: "工程配置与特性列表已读取",
      ok: true,
    },
    {
      title: "主场景已声明",
      note: project.main_scene ? project.main_scene : "未声明主场景，分析仍可继续",
      ok: Boolean(project.main_scene),
    },
    {
      title: "存在可分析的脚本",
      note: project.counts.scripts > 0 ? `${project.counts.scripts} 个 GDScript 文件` : "没有脚本，分析价值有限",
      ok: project.counts.scripts > 0,
    },
    {
      title: "存在场景与资源",
      note:
        project.counts.scenes + project.counts.resources > 0
          ? `${project.counts.scenes} 场景 / ${project.counts.resources} 资源`
          : "没有场景或资源",
      ok: project.counts.scenes + project.counts.resources > 0,
    },
    {
      title: "autoload 可被网络层接管",
      note:
        Object.keys(project.autoloads).length > 0
          ? Object.keys(project.autoloads).join(", ")
          : "没有 autoload，服务端会新增网络单例",
      ok: true,
    },
  ];

  return (
    <div className="step-body">
      <StepHeader
        index="01"
        icon="folder"
        title="工程摘要"
        caption="确认扫描结果：引擎特性、主场景、autoload 与文件规模。分析会以此作为唯一事实来源。"
        tags={[
          { label: `${project.counts.scripts} 脚本`, tone: "accent" },
          { label: `${project.counts.scenes} 场景`, tone: "blue" },
          { label: `${project.counts.resources} 资源`, tone: "muted" },
          { label: "本地扫描", tone: "ok" },
        ]}
      />

      <div className="fact-grid">
        {facts.map((fact) => (
          <article key={fact.label} className={`fact-card${fact.wide ? " fact-wide" : ""}`}>
            <span className="fact-icon">
              <Icon name={fact.icon} size={16} />
            </span>
            <span className="fact-copy">
              <span className="fact-label">{fact.label}</span>
              <span className="fact-value" title={fact.value}>
                {fact.value}
              </span>
              {fact.hint && <span className="fact-hint">{fact.hint}</span>}
            </span>
          </article>
        ))}
      </div>

      <div className="two-col">
        <section className="panel file-panel">
          <header className="panel-head">
            <div>
              <span className="section-kicker">FILE INDEX</span>
              <h2>文件索引</h2>
              <p className="muted small">
                共 {project.file_tree.length} 个条目 · 分析时只引用必要的脚本与场景。
              </p>
            </div>
          </header>
          <div className="file-groups">
            {GROUPS.map((group) => {
              const items = groups[group.key];
              if (items.length === 0) return null;
              return (
                <details key={group.key} className="file-group" open={group.key === "scripts"}>
                  <summary>
                    <span className="file-group-icon">
                      <Icon name={group.icon} size={14} />
                    </span>
                    <span className="file-group-label">{group.label}</span>
                    <span className="file-group-count">{items.length}</span>
                    <Icon name="chevronDown" size={14} className="file-group-caret" />
                  </summary>
                  <ul>
                    {items.slice(0, 40).map((file) => (
                      <li key={file}>
                        <code>{file}</code>
                      </li>
                    ))}
                    {items.length > 40 && <li className="muted small">还有 {items.length - 40} 个…</li>}
                  </ul>
                </details>
              );
            })}
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <header className="panel-head">
              <div>
                <span className="section-kicker">READINESS</span>
                <h2>就绪检查</h2>
              </div>
            </header>
            <ul className="check-list">
              {checks.map((check) => (
                <li key={check.title} className={check.ok ? "is-ok" : "is-warn"}>
                  <span className="check-icon">
                    <Icon name={check.ok ? "check" : "info"} size={13} />
                  </span>
                  <span className="check-copy">
                    <strong>{check.title}</strong>
                    <span>{check.note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <ProcessList
            title="接下来会发生什么"
            caption="分析阶段"
            items={[
              { title: "汇总工程上下文", note: "项目结构、脚本与场景清单", state: "done" },
              { title: "调用 LLM 推理", note: "识别玩法状态与网络改造面", state: "todo" },
              { title: "产出分析报告", note: "Markdown，可直接阅读", state: "todo" },
              { title: "导出两份规格", note: "protocol + server-architecture", state: "todo" },
            ]}
          />
        </div>
      </div>

      <div className="action-bar">
        <span className="action-note">
          <Icon name="info" size={14} />
          下一步会调用已配置的 LLM，长工程可能需要几分钟。
        </span>
        <button type="button" className="btn btn-primary btn-lg" onClick={onNext}>
          下一步：分析
          <Icon name="arrowRight" size={15} />
        </button>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";

import { api } from "../api";
import { DirPicker } from "../components/DirPicker";
import { Icon } from "../components/Icon";
import { bytesText, message, relativeTime } from "../lib/format";
import type { ProjectSummary } from "../types";

interface Props {
  workspace: string | null;
  activePath: string | null;
  onOpen: (path: string) => void;
  onRemoved: (path: string) => void;
}

type Scope = "all" | "managed" | "external";
type Dialog = "add" | "delete" | null;

const SCOPES: { key: Scope; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "managed", label: "工作区内" },
  { key: "external", label: "工作区外" },
];

function samePath(a: string | null, b: string): boolean {
  if (!a) return false;
  const left = a.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  const right = b.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  return left === right || right.endsWith(`/${left}`);
}

export function Projects({ workspace, activePath, onOpen, onRemoved }: Props) {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [scope, setScope] = useState<Scope>("all");
  const [query, setQuery] = useState("");

  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [pending, setPending] = useState<ProjectSummary | null>(null);
  const [projectPath, setProjectPath] = useState("");
  const [browsing, setBrowsing] = useState(false);
  const [openAfter, setOpenAfter] = useState(true);

  const load = useCallback(async () => {
    setError(null);
    try {
      const payload = await api.projects();
      setProjects(payload.projects);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const closeDialog = useCallback(() => {
    if (busy) return;
    setDialog(null);
    setDialogError(null);
    setPending(null);
    setBrowsing(false);
  }, [busy]);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDialog();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, closeDialog]);

  const counts = useMemo(
    () => ({
      all: projects.length,
      managed: projects.filter((project) => project.managed).length,
      external: projects.filter((project) => !project.managed).length,
    }),
    [projects],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (scope === "managed" && !project.managed) return false;
      if (scope === "external" && project.managed) return false;
      if (!needle) return true;
      return (
        project.name.toLowerCase().includes(needle) ||
        project.path.toLowerCase().includes(needle)
      );
    });
  }, [projects, query, scope]);

  const totals = useMemo(
    () =>
      projects.reduce(
        (acc, project) => ({
          scripts: acc.scripts + project.counts.scripts,
          scenes: acc.scenes + project.counts.scenes,
          resources: acc.resources + project.counts.resources,
          files: acc.files + project.files,
          bytes: acc.bytes + project.bytes,
        }),
        { scripts: 0, scenes: 0, resources: 0, files: 0, bytes: 0 },
      ),
    [projects],
  );

  const openAdd = () => {
    setProjectPath("");
    setBrowsing(false);
    setOpenAfter(true);
    setDialogError(null);
    setDialog("add");
  };

  const openDelete = (project: ProjectSummary) => {
    setPending(project);
    setDialogError(null);
    setDialog("delete");
  };

  const add = async () => {
    if (!projectPath.trim()) {
      setDialogError("先选择一个包含 project.godot 的工程目录。");
      return;
    }
    setBusy(true);
    setDialogError(null);
    try {
      const result = await api.addProject(projectPath.trim());
      setDialog(null);
      setNotice(`已添加「${result.project.name}」`);
      await load();
      if (openAfter) onOpen(result.project.path);
    } catch (cause) {
      setDialogError(message(cause));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!pending) return;
    setBusy(true);
    setDialogError(null);
    try {
      await api.removeProject(pending.path);
      const removedName = pending.name;
      setDialog(null);
      setPending(null);
      setNotice(`已从列表移除「${removedName}」，磁盘文件未改动`);
      onRemoved(pending.path);
      await load();
    } catch (cause) {
      setDialogError(message(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="projects-page">
      <section className="projects-hero">
        <div className="projects-hero-copy">
          <span className="section-kicker">WORKSPACE · ANALYSIS TARGETS</span>
          <h1>项目管理</h1>
          <p>
            把已有的 Godot 工程加入分析列表，作为联网改造与服务端生成的目标。
            切换项目会直接进入工作流；删除只移除记录，不会改动任何工程文件。
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={openAdd}>
              <Icon name="folderPlus" size={16} />
              新建项目
            </button>
            <button type="button" className="btn btn-quiet btn-lg" onClick={() => void load()}>
              <Icon name="refresh" size={15} />
              刷新
            </button>
          </div>
          <p className="projects-workspace">
            <Icon name="folder" size={13} />
            {workspace ?? "工作区未连接"}
          </p>
        </div>

        <dl className="project-totals">
          <div>
            <dt>{counts.all}</dt>
            <dd>全部项目</dd>
          </div>
          <div>
            <dt>{counts.managed}</dt>
            <dd>工作区内</dd>
          </div>
          <div>
            <dt>{counts.external}</dt>
            <dd>工作区外</dd>
          </div>
          <div>
            <dt>{totals.scripts}</dt>
            <dd>脚本总数</dd>
          </div>
          <div>
            <dt>{bytesText(totals.bytes)}</dt>
            <dd>工程体积</dd>
          </div>
        </dl>
      </section>

      {notice && (
        <div className="alert alert-ok project-notice">
          <Icon name="checkCircle" size={15} />
          <span>{notice}</span>
          <button type="button" className="project-notice-close" onClick={() => setNotice(null)}>
            <Icon name="x" size={13} />
          </button>
        </div>
      )}

      {error && <p className="alert alert-bad">{error}</p>}

      <section className="panel projects-panel">
        <header className="projects-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="项目范围">
            {SCOPES.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={scope === item.key}
                className={`filter-tab${scope === item.key ? " is-active" : ""}`}
                onClick={() => setScope(item.key)}
              >
                {item.label}
                <span>{counts[item.key]}</span>
              </button>
            ))}
          </div>
          <label className="search-box">
            <Icon name="search" size={14} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索项目名或路径"
            />
            {query && (
              <button type="button" className="search-clear" onClick={() => setQuery("")}>
                <Icon name="x" size={12} />
              </button>
            )}
          </label>
        </header>

        {loading ? (
          <div className="project-grid">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="skeleton skeleton-project" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="empty-state empty-state-lg">
            <span className="empty-icon">
              <Icon name={projects.length === 0 ? "folderPlus" : "search"} size={22} />
            </span>
            <h3>{projects.length === 0 ? "还没有加入任何项目" : "没有匹配的项目"}</h3>
            <p className="muted small">
              {projects.length === 0
                ? "选择一个已有 Godot 工程目录，加入后即可运行分析与服务端生成。"
                : "换个关键词，或切换筛选范围。"}
            </p>
            {projects.length === 0 ? (
              <button type="button" className="btn btn-primary" onClick={openAdd}>
                <Icon name="folderPlus" size={14} />
                选择 Godot 工程
              </button>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => setQuery("")}>
                清空搜索
              </button>
            )}
          </div>
        ) : (
          <div className="project-grid">
            {visible.map((project) => {
              const active = samePath(activePath, project.path);
              return (
                <article key={project.path} className={`project-card${active ? " is-active" : ""}`}>
                  <header className="project-card-head">
                    <span className="project-avatar">
                      <Icon name="gamepad" size={18} />
                    </span>
                    <div className="project-card-title">
                      <div className="project-name-row">
                        <h3>{project.name}</h3>
                        {active && <span className="mini-tag mini-tag-ok">当前</span>}
                      </div>
                      <span className="project-card-tags">
                        <span className={`mini-tag ${project.managed ? "mini-tag-accent" : "mini-tag-muted"}`}>
                          <Icon name={project.managed ? "folder" : "globe"} size={10} />
                          {project.managed ? "工作区内" : "工作区外"}
                        </span>
                        {project.features.slice(0, 2).map((feature) => (
                          <span key={feature} className="mini-tag mini-tag-muted">
                            {feature}
                          </span>
                        ))}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      title="从列表移除"
                      aria-label={`移除 ${project.name}`}
                      onClick={() => openDelete(project)}
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </header>

                  <code className="project-card-path" title={project.path}>
                    {project.rel ?? project.path}
                  </code>

                  <div className="project-card-stats">
                    <span>
                      <Icon name="terminal" size={12} />
                      {project.counts.scripts} 脚本
                    </span>
                    <span>
                      <Icon name="layers" size={12} />
                      {project.counts.scenes} 场景
                    </span>
                    <span>
                      <Icon name="box" size={12} />
                      {project.counts.resources} 资源
                    </span>
                    <span>
                      <Icon name="database" size={12} />
                      {bytesText(project.bytes)}
                    </span>
                  </div>

                  <footer className="project-card-foot">
                    <span className="project-updated">
                      <Icon name="clock" size={12} />
                      {relativeTime(project.updated_at)}
                      {project.truncated && <span className="project-truncated">部分统计</span>}
                    </span>
                    <div className="project-card-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="复制路径"
                        aria-label={`复制 ${project.name} 的路径`}
                        onClick={() => {
                          const pendingClipboard = navigator.clipboard?.writeText(project.path);
                          if (!pendingClipboard) return;
                          void pendingClipboard.then(() => setNotice(`已复制路径：${project.name}`));
                        }}
                      >
                        <Icon name="copy" size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => onOpen(project.path)}
                      >
                        打开工作流
                        <Icon name="arrowRight" size={13} />
                      </button>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {!loading && projects.length > 0 && (
        <p className="projects-foot">
          <Icon name="info" size={13} />
          项目管理只记录分析目标。移除项目不会删除或移动磁盘上的任何文件。
        </p>
      )}

      {dialog === "add" && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="新建项目">
          <div className="modal-card project-dialog">
            <header className="dialog-head">
              <span className="dialog-icon dialog-icon-accent">
                <Icon name="folderPlus" size={20} />
              </span>
              <div>
                <span className="section-kicker">NEW ANALYSIS TARGET</span>
                <h2>新建项目</h2>
                <p className="muted small">
                  指向一个已有 Godot 工程。加入后即可对它做联网分析、规格审阅、服务端生成与导出。
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={closeDialog} aria-label="关闭">
                <Icon name="x" size={16} />
              </button>
            </header>

            {dialogError && <p className="alert alert-bad">{dialogError}</p>}

            <div className="field">
              <span className="field-label">Godot 工程目录</span>
              <div className="field-with-action">
                <input
                  autoFocus
                  value={projectPath}
                  placeholder={"C:\\games\\my-godot-game"}
                  onChange={(event) => setProjectPath(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !busy) void add();
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setBrowsing((current) => !current)}
                >
                  {browsing ? "收起" : "浏览…"}
                </button>
              </div>
            </div>

            {browsing && <DirPicker onPick={setProjectPath} />}

            <p className="dialog-note">
              <Icon name="info" size={13} />
              目录里必须有 <code>project.godot</code>。支持工作区外的工程；这里不会复制、移动或修改工程文件。
            </p>

            <label className="switch-row">
              <input
                type="checkbox"
                checked={openAfter}
                onChange={(event) => setOpenAfter(event.target.checked)}
              />
              <span>
                添加后直接打开工作流
                <small>加入列表后切换到该项目。</small>
              </span>
            </label>

            <footer className="modal-actions">
              <button type="button" className="btn" disabled={busy} onClick={closeDialog}>
                取消
              </button>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={add}>
                {busy ? (
                  <>
                    <span className="spinner" />
                    加入中…
                  </>
                ) : (
                  <>
                    <Icon name="plus" size={14} />
                    加入项目
                  </>
                )}
              </button>
            </footer>
          </div>
        </div>
      )}

      {dialog === "delete" && pending && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="移除项目">
          <div className="modal-card project-dialog">
            <header className="dialog-head">
              <span className="dialog-icon dialog-icon-danger">
                <Icon name="trash" size={19} />
              </span>
              <div>
                <span className="section-kicker">REMOVE FROM LIST</span>
                <h2>移除项目？</h2>
                <p className="muted small">
                  只会把它从分析列表移除，工程目录与所有文件都会保留。
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={closeDialog} aria-label="关闭">
                <Icon name="x" size={16} />
              </button>
            </header>

            {dialogError && <p className="alert alert-bad">{dialogError}</p>}

            <div className="delete-preview">
              <span className="project-avatar">
                <Icon name="gamepad" size={17} />
              </span>
              <span>
                <strong>{pending.name}</strong>
                <code>{pending.rel ?? pending.path}</code>
              </span>
            </div>

            <p className="dialog-note dialog-note-warn">
              <Icon name="shield" size={13} />
              没有文件会被删除。之后仍可以通过「新建项目」重新把它加入列表。
            </p>

            <footer className="modal-actions">
              <button type="button" className="btn" disabled={busy} onClick={closeDialog}>
                取消
              </button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>
                {busy ? (
                  <>
                    <span className="spinner" />
                    处理中…
                  </>
                ) : (
                  <>
                    <Icon name="trash" size={14} />
                    移除项目
                  </>
                )}
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}

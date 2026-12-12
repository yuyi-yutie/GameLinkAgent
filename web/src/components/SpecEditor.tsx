import { useEffect, useRef, useState } from "react";

import { api } from "../api";
import { message } from "../lib/format";
import { Icon } from "./Icon";

const SCHEMA_BY_FILE: Record<string, "protocol" | "architecture"> = {
  "protocol.spec.yaml": "protocol",
  "server-architecture.spec.yaml": "architecture",
};

interface Props {
  artifactPath: string;
  title: string;
  note?: string;
}

export function SpecEditor({ artifactPath, title, note }: Props) {
  const [text, setText] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [schema, setSchema] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const gutterRef = useRef<HTMLPreElement>(null);

  const name = artifactPath.split(/[\\/]/).pop() ?? "";
  const schemaKey = SCHEMA_BY_FILE[name];
  const lines = text === null ? 0 : text.split("\n").length;

  useEffect(() => {
    setText(null);
    setDirty(false);
    setError(null);
    setSaved(false);
    api
      .artifact(artifactPath)
      .then((artifact) => setText(artifact.text))
      .catch((cause) => setError(message(cause)));
  }, [artifactPath]);

  useEffect(() => {
    if (!schemaKey) return;
    api
      .schema(schemaKey)
      .then((loaded) => setSchema(JSON.stringify(loaded, null, 2)))
      .catch(() => setSchema(null));
  }, [schemaKey]);

  const save = async () => {
    if (text === null) return;
    setError(null);
    setSaving(true);
    try {
      await api.saveArtifact(artifactPath, text);
      setDirty(false);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setSaving(false);
    }
  };

  const reload = () => {
    if (dirty && !window.confirm("放弃未保存的修改并重新加载？")) return;
    setText(null);
    setDirty(false);
    setError(null);
    api
      .artifact(artifactPath)
      .then((artifact) => setText(artifact.text))
      .catch((cause) => setError(message(cause)));
  };

  const status = saved ? "saved" : dirty ? "dirty" : text === null ? "loading" : "clean";
  const statusLabel = saved
    ? "已保存"
    : dirty
      ? "有未保存修改"
      : text === null
        ? "加载中"
        : "与磁盘一致";

  return (
    <section className="editor">
      <header className="editor-head">
        <div className="editor-title">
          <span className="editor-icon">
            <Icon name={name.startsWith("protocol") ? "shield" : "layers"} size={17} />
          </span>
          <div>
            <h3>{title}</h3>
            <code className="muted small">{artifactPath}</code>
            {note && <p className="muted small">{note}</p>}
          </div>
        </div>
        <div className="editor-actions">
          <span className={`editor-status editor-status-${status}`}>
            <span className="dot" />
            {statusLabel}
          </span>
          {saved && <span className="pill pill-succeeded">校验通过</span>}
          <button type="button" className="btn btn-sm" disabled={text === null} onClick={reload}>
            <Icon name="refresh" size={14} />
            重载
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!dirty || text === null || saving}
            onClick={save}
          >
            {saving ? (
              <>
                <span className="spinner" />
                保存中…
              </>
            ) : (
              <>
                <Icon name="save" size={14} />
                保存并校验
              </>
            )}
          </button>
        </div>
      </header>

      <div className="editor-meta">
        <span>
          <Icon name="terminal" size={12} />
          {lines.toLocaleString()} 行
        </span>
        <span>
          <Icon name="database" size={12} />
          {text === null ? "—" : `${text.length.toLocaleString()} 字符`}
        </span>
        <span>
          <Icon name="shield" size={12} />
          {schemaKey ? "保存时按 JSON Schema 校验" : "普通文本"}
        </span>
        <span className="editor-meta-hint">Ctrl / ⌘ + S 保存</span>
      </div>

      {error && <p className="alert alert-bad">{error}</p>}

      {text === null ? (
        <div className="editor-loading">
          <span className="spinner spinner-lg" />
          <p className="muted">正在读取规格…</p>
        </div>
      ) : (
        <div className="editor-shell">
          <pre className="editor-gutter" ref={gutterRef} aria-hidden="true">
            {Array.from({ length: lines }, (_, index) => (
              <span key={index}>{index + 1}</span>
            ))}
          </pre>
          <textarea
            className="editor-text"
            spellCheck={false}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setDirty(true);
            }}
            onScroll={(event) => {
              if (gutterRef.current) {
                gutterRef.current.scrollTop = event.currentTarget.scrollTop;
              }
            }}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
                event.preventDefault();
                if (dirty) void save();
              }
            }}
          />
        </div>
      )}

      {schema && (
        <details className="editor-schema">
          <summary>
            <span>
              <Icon name="shield" size={13} />
              JSON Schema
            </span>
            <span className="muted small">保存时在服务端校验</span>
          </summary>
          <pre>{schema}</pre>
        </details>
      )}
    </section>
  );
}

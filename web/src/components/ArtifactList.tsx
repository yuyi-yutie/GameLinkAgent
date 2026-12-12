import { useState } from "react";

import type { Artifact } from "../types";
import { Icon, type IconName } from "./Icon";

interface Props {
  artifacts: Artifact[];
  title?: string;
}

const KIND_ICON: Record<string, IconName> = {
  report: "book",
  "protocol-spec": "shield",
  "architecture-spec": "layers",
  options: "gear",
  file: "file",
};

export function ArtifactList({ artifacts, title = "产物" }: Props) {
  const [copied, setCopied] = useState<string | null>(null);

  if (artifacts.length === 0) return null;

  const copy = (path: string) => {
    const pending = navigator.clipboard?.writeText(path);
    if (!pending) return;
    void pending.then(() => {
      setCopied(path);
      window.setTimeout(() => setCopied((current) => (current === path ? null : current)), 1500);
    });
  };

  return (
    <details className="artifacts" open>
      <summary>
        <span className="artifacts-title">
          <Icon name="box" size={14} />
          {title}
          <span className="artifacts-count">{artifacts.length}</span>
        </span>
        <span className="artifacts-hint">点击路径可复制</span>
      </summary>
      <ul className="artifact-grid">
        {artifacts.map((artifact) => (
          <li key={artifact.path} className="artifact-item">
            <span className="artifact-icon">
              <Icon name={KIND_ICON[artifact.kind] ?? "file"} size={15} />
            </span>
            <span className="artifact-copy">
              <span className="artifact-label">{artifact.label}</span>
              <button type="button" className="artifact-path" title={artifact.path} onClick={() => copy(artifact.path)}>
                <code>{artifact.path}</code>
                <span className="artifact-copied">{copied === artifact.path ? "已复制" : "复制"}</span>
              </button>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

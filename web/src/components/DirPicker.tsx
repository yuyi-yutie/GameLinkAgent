import { useCallback, useEffect, useState } from "react";

import { api } from "../api";
import { message } from "../lib/format";
import type { DirListing } from "../types";
import { Icon } from "./Icon";

interface Props {
  onPick: (path: string) => void;
}

export function DirPicker({ onPick }: Props) {
  const [listing, setListing] = useState<DirListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [loading, setLoading] = useState(true);

  const browse = useCallback((path?: string) => {
    setError(null);
    setLoading(true);
    api
      .dirs(path)
      .then((next) => {
        setListing(next);
        setTyped(next.path);
      })
      .catch((cause) => setError(message(cause)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => browse(), [browse]);

  return (
    <div className="browser">
      <div className="browser-head">
        <span className="browser-current">
          <Icon name="folder" size={15} />
          {listing?.name ?? "正在读取…"}
        </span>
        <span className="browser-count">
          {listing ? `${listing.dirs.length} 个子目录` : "—"}
          {listing?.is_project && (
            <span className="mini-tag mini-tag-ok">
              <Icon name="check" size={11} />
              Godot 工程
            </span>
          )}
        </span>
      </div>

      <div className="browser-bar">
        <button
          type="button"
          className="btn btn-sm"
          disabled={!listing?.parent}
          onClick={() => listing?.parent && browse(listing.parent)}
        >
          <Icon name="arrowLeft" size={14} />
          上级
        </button>
        <input
          className="browser-path"
          value={typed}
          spellCheck={false}
          aria-label="目录路径"
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") browse(typed);
          }}
        />
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => browse(typed)}>
          跳转
        </button>
      </div>

      {listing && listing.roots.length > 1 && (
        <div className="browser-roots">
          <span className="browser-roots-label">快捷入口</span>
          {listing.roots.map((root) => (
            <button key={root} type="button" className="root-chip" onClick={() => browse(root)}>
              <Icon name="folder" size={12} />
              {root}
            </button>
          ))}
        </div>
      )}

      {error && <p className="alert alert-bad">{error}</p>}

      <ul className={`browser-list${loading ? " is-loading" : ""}`}>
        {loading &&
          Array.from({ length: 4 }).map((_, index) => (
            <li key={`skeleton-${index}`} className="browser-skeleton" aria-hidden="true">
              <span className="skeleton skeleton-dir-icon" />
              <span className="skeleton skeleton-line" />
            </li>
          ))}
        {!loading &&
          listing?.dirs.map((dir) => (
            <li key={dir.path}>
              <button type="button" onClick={() => browse(dir.path)}>
                <span className="dir-icon">
                  <Icon name="folder" size={15} />
                </span>
                <span className="dir-name">{dir.name}</span>
                <span className="dir-enter">
                  进入
                  <Icon name="chevronRight" size={13} />
                </span>
              </button>
            </li>
          ))}
        {!loading && listing && listing.dirs.length === 0 && (
          <li className="browser-empty muted">这个目录没有子目录</li>
        )}
      </ul>

      <div className="browser-actions">
        {listing?.is_project ? (
          <>
            <span className="browser-detect">
              <span className="browser-detect-icon">
                <Icon name="check" size={13} />
              </span>
              <span>
                <strong>找到 project.godot</strong>
                <small>{listing.path}</small>
              </span>
            </span>
            <button type="button" className="btn btn-primary" onClick={() => onPick(listing.path)}>
              使用这个工程
              <Icon name="arrowRight" size={14} />
            </button>
          </>
        ) : (
          <span className="muted small browser-tip">
            <Icon name="info" size={13} />
            当前目录没有 project.godot，继续进入子目录查找。
          </span>
        )}
      </div>
    </div>
  );
}

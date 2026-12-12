import type { Health } from "../types";
import { Icon } from "./Icon";

export interface Crumb {
  label: string;
  onClick?: () => void;
}

interface Props {
  health: Health | null;
  crumbs: Crumb[];
  onOpenConfig: (section?: "godot") => void;
}

function shorten(path: string): string {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts.length <= 2 ? path : `…/${parts.slice(-2).join("/")}`;
}

export function StatusBar({ health, crumbs, onOpenConfig }: Props) {
  return (
    <header className="topbar">
      <nav className="crumbs" aria-label="位置">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <span key={`${crumb.label}-${index}`} className="crumb">
              {index > 0 && <Icon name="chevronRight" size={13} />}
              {crumb.onClick && !last ? (
                <button type="button" className="crumb-link" onClick={crumb.onClick}>
                  {crumb.label}
                </button>
              ) : (
                <span className="crumb-current">{crumb.label}</span>
              )}
            </span>
          );
        })}
      </nav>

      <div className="topbar-right">
        <span className={`live-pill ${health ? "is-live" : "is-offline"}`}>
          <span className="live-dot" />
          {health ? "本地管线在线" : "等待后端"}
        </span>

        {health && (
          <div className="topbar-meters">
            <span
              className={`meter meter-${health.llm.configured ? "ok" : "warn"}`}
              title={health.llm.base_url}
            >
              <Icon name="sparkles" size={13} />
              {health.llm.model}
            </span>
            <span
              className={`meter meter-${health.godot.exists ? "ok" : "warn"}`}
              title={health.godot.bin ?? "未配置 Godot 引擎路径"}
            >
              <Icon name="cpu" size={13} />
              {health.godot.exists ? "Godot 就绪" : "Godot 未配置"}
            </span>
            <span
              className={`meter meter-${health.deploy.host ? "ok" : "muted"}`}
              title={health.deploy.host ?? "未配置部署目标"}
            >
              <Icon name="globe" size={13} />
              {health.deploy.host ?? "未配置部署"}
            </span>
            <span className="meter meter-muted" title={health.workspace}>
              <Icon name="folder" size={13} />
              {shorten(health.workspace)}
            </span>
          </div>
        )}

        <button
          type="button"
          className="btn btn-quiet btn-icon"
          onClick={() => onOpenConfig()}
          title="打开配置"
          aria-label="打开配置"
        >
          <Icon name="gear" size={17} />
        </button>
      </div>
    </header>
  );
}

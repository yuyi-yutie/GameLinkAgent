import type { ReactNode } from "react";

import { Icon, type IconName } from "./Icon";

export type StepTagTone = "accent" | "ok" | "warn" | "muted" | "blue";

export interface StepTag {
  label: string;
  tone?: StepTagTone;
}

interface Props {
  index: string;
  icon: IconName;
  title: string;
  caption: string;
  tags?: StepTag[];
  aside?: ReactNode;
}

export function StepHeader({ index, icon, title, caption, tags = [], aside }: Props) {
  return (
    <header className="step-head">
      <span className="step-head-icon">
        <Icon name={icon} size={20} />
      </span>
      <div className="step-head-copy">
        <div className="step-head-eyebrow">
          <span className="step-head-index">STEP {index}</span>
          {tags.map((tag) => (
            <span key={tag.label} className={`mini-tag mini-tag-${tag.tone ?? "muted"}`}>
              {tag.label}
            </span>
          ))}
        </div>
        <h2>{title}</h2>
        <p>{caption}</p>
      </div>
      {aside && <div className="step-head-aside">{aside}</div>}
    </header>
  );
}

import { Icon, type IconName } from "./Icon";

export type TrackState = "done" | "current" | "todo" | "failed";

export interface TrackStage {
  key: string;
  label: string;
  icon: IconName;
  state: TrackState;
  meta?: string;
}

interface Props {
  stages: TrackStage[];
  compact?: boolean;
}

export function PipelineTrack({ stages, compact = false }: Props) {
  return (
    <ol className={`track${compact ? " track-compact" : ""}`}>
      {stages.map((stage) => (
        <li key={stage.key} className={`track-node track-${stage.state}`}>
          <span className="track-dot">
            <Icon name={stage.state === "done" ? "check" : stage.icon} size={compact ? 14 : 16} />
          </span>
          <span className="track-copy">
            <span className="track-label">{stage.label}</span>
            {stage.meta && <span className="track-meta">{stage.meta}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

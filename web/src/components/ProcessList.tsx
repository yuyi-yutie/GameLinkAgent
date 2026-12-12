import { Icon } from "./Icon";

export type ProcessState = "done" | "active" | "todo" | "warn";

export interface ProcessItem {
  title: string;
  note?: string;
  state: ProcessState;
}

interface Props {
  items: ProcessItem[];
  title?: string;
  caption?: string;
}

const STATE_TEXT: Record<ProcessState, string> = {
  done: "完成",
  active: "进行中",
  todo: "等待",
  warn: "注意",
};

export function ProcessList({ items, title = "执行流程", caption }: Props) {
  return (
    <section className="process">
      <header className="process-head">
        <h3>{title}</h3>
        {caption && <span className="muted small">{caption}</span>}
      </header>
      <ol className="process-list">
        {items.map((item, index) => (
          <li key={`${index}-${item.title}`} className={`process-item process-${item.state}`}>
            <span className="process-marker">
              {item.state === "done" ? <Icon name="check" size={13} /> : index + 1}
            </span>
            <span className="process-copy">
              <span className="process-title">{item.title}</span>
              {item.note && <span className="process-note">{item.note}</span>}
            </span>
            <span className="process-state">{STATE_TEXT[item.state]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

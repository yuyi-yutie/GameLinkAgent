import { Icon, type IconName } from "./Icon";
import { issueText } from "../lib/format";

export interface VerifyIssue {
  severity: string;
  message: string;
}

interface Props {
  issues: VerifyIssue[];
}

const GROUPS: { severity: string; blurb: string; icon: IconName }[] = [
  {
    severity: "error",
    blurb: "规格与引擎事实冲突，必须修正后才能生成。",
    icon: "x",
  },
  {
    severity: "warning",
    blurb: "规格里有、工程里没有 —— 疑似 LLM 幻觉。",
    icon: "alert",
  },
  {
    severity: "info",
    blurb: "工程里有、规格里没有 —— 可能是遗漏。",
    icon: "info",
  },
];

export function VerifyList({ issues }: Props) {
  if (issues.length === 0) {
    return (
      <div className="verify verify-clean">
        <span className="verify-clean-icon">
          <Icon name="checkCircle" size={20} />
        </span>
        <div>
          <strong>没有发现明显问题</strong>
          <p className="muted small">
            规格中的 @rpc 与 autoload 都能在工程里找到对应实现。仍建议人工快速扫一遍关键流程。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="verify">
      {GROUPS.map((group) => {
        const items = issues.filter((issue) => issue.severity === group.severity);
        if (items.length === 0) return null;
        return (
          <section key={group.severity} className={`verify-group verify-${group.severity}`}>
            <header>
              <span className="verify-group-icon">
                <Icon name={group.icon} size={14} />
              </span>
              <span className="verify-group-title">{issueText(group.severity)}</span>
              <span className="verify-group-count">{items.length}</span>
              <span className="muted small verify-group-blurb">{group.blurb}</span>
            </header>
            <ul>
              {items.map((issue) => (
                <li key={issue.message}>{issue.message}</li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

import type { Stage } from "../types";
import { Icon, type IconName } from "./Icon";

export type StepKey = "import" | "analyze" | "specs" | "generate" | "deploy";

export interface StepDoc {
  key: StepKey;
  label: string;
  hint: string;
  icon: IconName;
}

export const STEPS: StepDoc[] = [
  { key: "import", label: "导入", hint: "选择 Godot 工程并查看摘要", icon: "folder" },
  { key: "analyze", label: "分析", hint: "LLM 产出报告与两份规格", icon: "sparkles" },
  { key: "specs", label: "规格审阅", hint: "检查、修改并校验规格", icon: "shield" },
  { key: "generate", label: "生成", hint: "按规格生成服务端工程", icon: "cpu" },
  { key: "deploy", label: "导出", hint: "导出 headless 服务端", icon: "rocket" },
];

export const STAGE_LABEL: Record<Stage, string> = {
  inspect: "解析工程",
  analyze: "LLM 分析",
  generate: "代码生成",
  verify: "一致性校验",
  deploy: "导出服务端",
};

interface Props {
  current: StepKey;
  done: StepKey[];
  onSelect: (key: StepKey) => void;
}

export function Stepper({ current, done, onSelect }: Props) {
  return (
    <ol className="stepper">
      {STEPS.map((step, index) => {
        const isDone = done.includes(step.key);
        const isCurrent = step.key === current;
        const state = isCurrent ? "current" : isDone ? "done" : "todo";
        const flag = isCurrent ? "当前" : isDone ? "已完成" : "待开始";
        return (
          <li key={step.key} className={`step step-${state}`}>
            <button type="button" onClick={() => onSelect(step.key)} aria-current={isCurrent}>
              <span className="step-index">
                {isDone ? <Icon name="check" size={13} /> : <span>{index + 1}</span>}
              </span>
              <span className="step-text">
                <span className="step-top">
                  <span className="step-label">{step.label}</span>
                  <span className="step-flag">{flag}</span>
                </span>
                <span className="step-hint">{step.hint}</span>
              </span>
              <span className="step-icon">
                <Icon name={step.icon} size={16} />
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

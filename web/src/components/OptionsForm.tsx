import type { DesignerOptions } from "../types";
import { Icon } from "./Icon";

const LABELS: Record<keyof DesignerOptions, string> = {
  authority_model: "权威模型",
  sync_mechanism: "同步机制",
  transport: "传输层",
  room_mode: "房间模式",
  max_players: "最大玩家数",
  tick_rate: "Tick 率",
  persistence: "持久化",
  deploy_target: "部署目标",
};

const HINTS: Record<keyof DesignerOptions, string> = {
  authority_model: "谁拥有最终游戏状态",
  sync_mechanism: "状态如何同步给客户端",
  transport: "客户端与服务端的连接方式",
  room_mode: "房间如何分配与回收",
  max_players: "单局玩家上限",
  tick_rate: "服务端逻辑频率",
  persistence: "状态是否需要落盘",
  deploy_target: "导出包的目标平台",
};

const UNITS: Partial<Record<keyof DesignerOptions, string>> = {
  max_players: "人",
  tick_rate: "Hz",
};

const NUMERIC = new Set<keyof DesignerOptions>(["max_players", "tick_rate"]);

const GROUPS: { title: string; desc: string; keys: (keyof DesignerOptions)[] }[] = [
  {
    title: "网络与权威",
    desc: "决定服务端如何裁决状态",
    keys: ["authority_model", "sync_mechanism", "transport"],
  },
  {
    title: "会话与节奏",
    desc: "房间分配与逻辑频率",
    keys: ["room_mode", "max_players", "tick_rate"],
  },
  {
    title: "交付",
    desc: "状态保留与导出目标",
    keys: ["persistence", "deploy_target"],
  },
];

interface Props {
  choices: Record<string, string[]>;
  value: DesignerOptions;
  onChange: (next: DesignerOptions) => void;
  disabled?: boolean;
}

export function OptionsForm({ choices, value, onChange, disabled }: Props) {
  return (
    <div className="option-groups">
      {GROUPS.map((group) => (
        <section key={group.title} className="option-group">
          <header className="option-group-head">
            <span className="option-group-title">
              <Icon name="sliders" size={14} />
              {group.title}
            </span>
            <span className="option-group-desc">{group.desc}</span>
          </header>
          <div className="option-grid">
            {group.keys.map((key) => {
              const label = LABELS[key];
              const hint = HINTS[key];
              if (NUMERIC.has(key)) {
                return (
                  <label className="field" key={key}>
                    <span className="field-label">
                      {label}
                      <span className="field-hint">{hint}</span>
                    </span>
                    <span className="input-unit">
                      <input
                        type="number"
                        min={1}
                        value={value[key]}
                        disabled={disabled}
                        onChange={(event) =>
                          onChange({
                            ...value,
                            [key]: Number(event.target.value) || 0,
                          } as DesignerOptions)
                        }
                      />
                      <span className="input-unit-suffix">{UNITS[key]}</span>
                    </span>
                  </label>
                );
              }
              const options = choices[key] ?? [];
              return (
                <label className="field" key={key}>
                  <span className="field-label">
                    {label}
                    <span className="field-hint">{hint}</span>
                  </span>
                  <select
                    value={value[key]}
                    disabled={disabled}
                    onChange={(event) =>
                      onChange({ ...value, [key]: event.target.value } as DesignerOptions)
                    }
                  >
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";

import { api } from "../api";
import { Icon } from "../components/Icon";
import { Stepper, type StepKey } from "../components/Stepper";
import type { PipelineSnapshot } from "../components/Sidebar";
import { message } from "../lib/format";
import type { DesignerOptions, ProjectInfo } from "../types";
import { AnalyzeStep, type AnalyzeOutcome } from "../steps/AnalyzeStep";
import { DeployStep, type DeployOutcome } from "../steps/DeployStep";
import { GenerateStep, type GenerateOutcome } from "../steps/GenerateStep";
import { ImportStep } from "../steps/ImportStep";
import { SpecsStep } from "../steps/SpecsStep";

interface Props {
  path: string;
  onLeave: () => void;
  onSnapshot: (snapshot: PipelineSnapshot) => void;
}

export function Project({ path, onLeave, onSnapshot }: Props) {
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<StepKey>("import");
  const [choices, setChoices] = useState<Record<string, string[]>>({});
  const [options, setOptions] = useState<DesignerOptions | null>(null);
  const [analyzeOut, setAnalyzeOut] = useState<AnalyzeOutcome | null>(null);
  const [generateOut, setGenerateOut] = useState<GenerateOutcome | null>(null);
  const [deployOut, setDeployOut] = useState<DeployOutcome | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setProject(null);
    setLoadError(null);
    setAnalyzeOut(null);
    setGenerateOut(null);
    setDeployOut(null);
    setStep("import");

    api
      .project(path)
      .then((info) => {
        if (!cancelled) setProject(info);
      })
      .catch((cause) => {
        if (!cancelled) setLoadError(message(cause));
      });

    api
      .options()
      .then((response) => {
        if (cancelled) return;
        setChoices(response.choices);
        setOptions((current) => current ?? response.defaults);
      })
      .catch((cause) => {
        if (!cancelled) setLoadError(message(cause));
      });

    return () => {
      cancelled = true;
    };
  }, [path]);

  const handleAnalyze = useCallback((outcome: AnalyzeOutcome) => {
    setAnalyzeOut(outcome);
    setStep("specs");
  }, []);
  const handleGenerate = useCallback((outcome: GenerateOutcome) => {
    setGenerateOut(outcome);
  }, []);
  const handleDeploy = useCallback((outcome: DeployOutcome) => {
    setDeployOut(outcome);
  }, []);

  const done = useMemo<StepKey[]>(() => {
    const list: StepKey[] = ["import"];
    if (analyzeOut) list.push("analyze");
    if (analyzeOut && analyzeOut.specs.length > 0) list.push("specs");
    if (generateOut) list.push("generate");
    if (deployOut) list.push("deploy");
    return list;
  }, [analyzeOut, generateOut, deployOut]);

  useEffect(() => {
    onSnapshot({ step, done, name: project?.name });
  }, [step, done, project?.name, onSnapshot]);

  const percent = Math.round((done.length / 5) * 100);

  const copyPath = () => {
    const pending = navigator.clipboard?.writeText(project?.root ?? path);
    if (!pending) return;
    void pending.then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <main className="project">
      <section className="project-hero">
        <div className="project-hero-top">
          <button type="button" className="btn btn-quiet" onClick={onLeave}>
            <Icon name="arrowLeft" size={15} />
            换一个工程
          </button>
          <span className="project-hero-badges">
            <span className="mini-tag mini-tag-ok">
              <Icon name="check" size={11} />
              project.godot
            </span>
            {project?.features.map((feature) => (
              <span key={feature} className="mini-tag mini-tag-muted">
                {feature}
              </span>
            ))}
          </span>
        </div>

        <div className="project-hero-main">
          <div className="project-title">
            <span className="project-eyebrow">GODOT PROJECT</span>
            <h1>{project?.name ?? "正在解析工程…"}</h1>
            <button type="button" className="project-path" onClick={copyPath} title="复制路径">
              <Icon name="folder" size={13} />
              <code>{project?.root ?? path}</code>
              <span className="project-copy">{copied ? "已复制" : "复制"}</span>
            </button>
          </div>

          <dl className="project-facts">
            <div>
              <dt>脚本</dt>
              <dd>{project?.counts.scripts ?? "—"}</dd>
            </div>
            <div>
              <dt>场景</dt>
              <dd>{project?.counts.scenes ?? "—"}</dd>
            </div>
            <div>
              <dt>资源</dt>
              <dd>{project?.counts.resources ?? "—"}</dd>
            </div>
            <div>
              <dt>autoload</dt>
              <dd>{project ? Object.keys(project.autoloads).length : "—"}</dd>
            </div>
          </dl>
        </div>

        <div className="project-progress">
          <div className="project-progress-head">
            <span>
              <Icon name="activity" size={14} />
              管线推进
            </span>
            <span className="project-progress-count">
              {done.length} / 5 · {percent}%
            </span>
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${percent}%` }} />
          </div>
          <div className="project-progress-meta">
            <span>当前：{step === "import" ? "导入" : step === "analyze" ? "分析" : step === "specs" ? "规格审阅" : step === "generate" ? "生成" : "导出"}</span>
            <span>{done.length >= 5 ? "全部阶段已完成" : "阶段可随时回看与重跑"}</span>
          </div>
        </div>

        {loadError && <p className="alert alert-bad">{loadError}</p>}
      </section>

      <Stepper current={step} done={done} onSelect={setStep} />

      {/* Every step stays mounted: switching steps must not drop a running job. */}
      <div className={step === "import" ? "step-view" : "step-view hidden"}>
        <ImportStep project={project} error={loadError} onNext={() => setStep("analyze")} />
      </div>
      <div className={step === "analyze" ? "step-view" : "step-view hidden"}>
        <AnalyzeStep
          projectPath={path}
          choices={choices}
          options={options}
          onOptions={setOptions}
          onOutcome={handleAnalyze}
          onNext={() => setStep("specs")}
        />
      </div>
      <div className={step === "specs" ? "step-view" : "step-view hidden"}>
        <SpecsStep
          projectPath={path}
          specsDir={analyzeOut?.out ?? null}
          specs={analyzeOut?.specs ?? []}
          onNext={() => setStep("generate")}
        />
      </div>
      <div className={step === "generate" ? "step-view" : "step-view hidden"}>
        <GenerateStep
          projectPath={path}
          specsDir={analyzeOut?.out ?? null}
          onOutcome={handleGenerate}
          onNext={() => setStep("deploy")}
        />
      </div>
      <div className={step === "deploy" ? "step-view" : "step-view hidden"}>
        <DeployStep serverDir={generateOut?.out ?? null} onOutcome={handleDeploy} />
      </div>
    </main>
  );
}

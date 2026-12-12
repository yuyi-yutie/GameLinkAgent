import { useCallback, useEffect, useMemo, useState } from "react";

import { api } from "./api";
import { ConfigPanel } from "./components/ConfigPanel";
import { Sidebar, type PipelineSnapshot } from "./components/Sidebar";
import { StatusBar, type Crumb } from "./components/StatusBar";
import { STEPS } from "./components/Stepper";
import { Home } from "./routes/Home";
import { Project } from "./routes/Project";
import { Projects } from "./routes/Projects";
import type { Health, Job } from "./types";

const PATH_PARAM = "path";
const VIEW_PARAM = "view";

type Page = "home" | "manage" | "project";

function params(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

function samePath(a: string | null, b: string): boolean {
  if (!a) return false;
  const left = a.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  const right = b.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  return left === right || right.endsWith(`/${left}`);
}

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [configOpen, setConfigOpen] = useState(false);
  const [configSection, setConfigSection] = useState<"godot" | null>(null);
  const [snapshot, setSnapshot] = useState<PipelineSnapshot | null>(null);
  const [projectPath, setProjectPath] = useState<string | null>(() => params().get(PATH_PARAM));
  const [page, setPage] = useState<Page>(() => {
    const query = params();
    if (query.get(VIEW_PARAM) === "projects") return "manage";
    return query.get(PATH_PARAM) ? "project" : "home";
  });

  const refreshHealth = useCallback(() => {
    api
      .health()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const refreshJobs = useCallback(() => {
    api
      .jobs()
      .then(setJobs)
      .catch(() => undefined);
  }, []);

  const openConfig = useCallback((section?: "godot") => {
    setConfigSection(section ?? null);
    setConfigOpen(true);
  }, []);

  useEffect(() => {
    refreshHealth();
    refreshJobs();
    const healthTimer = window.setInterval(refreshHealth, 30_000);
    const jobTimer = window.setInterval(refreshJobs, 6_000);
    return () => {
      window.clearInterval(healthTimer);
      window.clearInterval(jobTimer);
    };
  }, [refreshHealth, refreshJobs]);

  // Keep the selected project and view in the URL so a refresh lands back here.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (projectPath) url.searchParams.set(PATH_PARAM, projectPath);
    else url.searchParams.delete(PATH_PARAM);
    if (page === "manage") url.searchParams.set(VIEW_PARAM, "projects");
    else url.searchParams.delete(VIEW_PARAM);
    window.history.replaceState(null, "", url);
  }, [projectPath, page]);

  useEffect(() => {
    if (page === "manage") document.title = "项目管理 · GameLink Agent";
    else if (page === "project") document.title = `${snapshot?.name ?? "工程"} · GameLink Agent`;
    else document.title = "GameLink Agent · Godot 联机服务端转换";
  }, [page, snapshot?.name]);

  // A new view starts at the top; otherwise you can land halfway down a page.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page, projectPath]);

  const goHome = useCallback(() => {
    setPage("home");
    setProjectPath(null);
    setSnapshot(null);
    refreshJobs();
  }, [refreshJobs]);

  const openManage = useCallback(() => {
    setPage("manage");
    refreshJobs();
  }, [refreshJobs]);

  const openProject = useCallback((path: string) => {
    setPage("project");
    setProjectPath(path);
    api.addProject(path).catch(() => undefined);
  }, []);

  const scrollToWorkflow = useCallback(() => {
    document.querySelector(".stepper")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const openWorkflow = useCallback(() => {
    if (!projectPath) return;
    if (page !== "project") {
      setPage("project");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      scrollToWorkflow();
    }
  }, [page, projectPath, scrollToWorkflow]);

  const handleRemoved = useCallback(
    (removedPath: string) => {
      if (samePath(projectPath, removedPath)) {
        setProjectPath(null);
        setSnapshot(null);
        setPage("manage");
      }
    },
    [projectPath],
  );

  const crumbs = useMemo<Crumb[]>(() => {
    if (page === "manage") {
      return [{ label: "项目总览", onClick: goHome }, { label: "项目管理" }];
    }
    if (page !== "project" || !projectPath) return [{ label: "项目总览" }];
    const name =
      snapshot?.name ??
      projectPath.split(/[\\/]/).filter(Boolean).slice(-1)[0] ??
      projectPath;
    const currentLabel = snapshot
      ? (STEPS.find((step) => step.key === snapshot.step)?.label ?? "工作流")
      : "工作流";
    return [
      { label: "项目总览", onClick: goHome },
      { label: name },
      { label: currentLabel },
    ];
  }, [page, projectPath, snapshot, goHome]);

  const content =
    page === "manage" ? (
      <Projects
        workspace={health?.workspace ?? null}
        activePath={projectPath}
        onOpen={openProject}
        onRemoved={handleRemoved}
      />
    ) : page === "project" && projectPath ? (
      <Project path={projectPath} onLeave={openManage} onSnapshot={setSnapshot} />
    ) : (
      <Home health={health} jobs={jobs} onPick={openProject} />
    );

  return (
    <div className="app-shell">
      <Sidebar
        health={health}
        jobs={jobs}
        page={page}
        projectPath={projectPath}
        snapshot={snapshot}
        onHome={goHome}
        onManage={openManage}
        onWorkflow={openWorkflow}
        onOpenConfig={openConfig}
      />

      <div className="app-main">
        <StatusBar health={health} crumbs={crumbs} onOpenConfig={openConfig} />
        <div className="app-content">{content}</div>
      </div>

      {configOpen && (
        <ConfigPanel
          focus={configSection}
          onClose={() => {
            setConfigOpen(false);
            setConfigSection(null);
            refreshHealth();
          }}
        />
      )}
    </div>
  );
}

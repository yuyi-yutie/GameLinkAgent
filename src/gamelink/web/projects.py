"""Managed analysis projects: register a Godot project and describe it.

A "project" here means an analysis target — an existing Godot project directory
that the user wants to convert. Creating one means pointing the tool at that
directory, never generating or deleting game files. The registry lives in
``.gamelink/projects.json`` inside the workspace.
"""

from __future__ import annotations

import json
import os
import time
from pathlib import Path
from typing import Any

from gamelink.errors import IngestError
from gamelink.ingest.godot import parse_godot_config

__all__ = [
    "delete_project",
    "describe_project",
    "list_projects",
    "register_project",
]

REGISTRY_FILE = Path(".gamelink") / "projects.json"
MAX_SCAN_FILES = 8000

SKIP_DIRS = {
    ".git",
    ".gamelink",
    ".godot",
    ".import",
    ".pytest_cache",
    ".ruff_cache",
    ".venv",
    ".vs",
    ".vscode",
    "__pycache__",
    "build",
    "dist",
    "node_modules",
    "out",
}


def _norm(path: Path) -> str:
    return os.path.normcase(str(path.resolve()))


def _within(root: Path, parent: Path) -> bool:
    try:
        root.resolve().relative_to(parent.resolve())
        return True
    except ValueError:
        return False


def _resolve(workspace: Path, raw: str) -> Path:
    target = Path(raw).expanduser()
    if not target.is_absolute():
        target = workspace / target
    return target.resolve()


def _load_registry(workspace: Path) -> list[dict[str, Any]]:
    path = workspace / REGISTRY_FILE
    if not path.is_file():
        return []
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []
    items = payload.get("projects", []) if isinstance(payload, dict) else payload
    if not isinstance(items, list):
        return []
    entries: list[dict[str, Any]] = []
    for item in items:
        if isinstance(item, str):
            entries.append({"path": item, "added_at": None})
        elif isinstance(item, dict) and item.get("path"):
            added = item.get("added_at")
            entries.append(
                {"path": str(item["path"]), "added_at": float(added) if added else None}
            )
    return entries


def _save_registry(workspace: Path, entries: list[dict[str, Any]]) -> None:
    path = workspace / REGISTRY_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps({"projects": entries}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def _register_path(workspace: Path, target: Path) -> None:
    entries = _load_registry(workspace)
    key = _norm(target)
    if any(_norm(Path(entry["path"]).expanduser()) == key for entry in entries):
        return
    entries.append({"path": str(target), "added_at": time.time()})
    _save_registry(workspace, entries)


def _unregister_path(workspace: Path, target: Path) -> bool:
    entries = _load_registry(workspace)
    key = _norm(target)
    kept = [entry for entry in entries if _norm(Path(entry["path"]).expanduser()) != key]
    if len(kept) != len(entries):
        _save_registry(workspace, kept)
        return True
    return False


def _counts(root: Path) -> dict[str, Any]:
    scripts = scenes = resources = files = 0
    total_bytes = 0
    newest = 0.0
    seen = 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [
            name for name in dirnames if name not in SKIP_DIRS and not name.startswith(".")
        ]
        for name in filenames:
            seen += 1
            if seen > MAX_SCAN_FILES:
                return {
                    "scripts": scripts,
                    "scenes": scenes,
                    "resources": resources,
                    "files": files,
                    "bytes": total_bytes,
                    "updated_at": newest,
                    "truncated": True,
                }
            path = Path(dirpath) / name
            suffix = path.suffix.lower()
            if suffix in {".gd", ".cs"}:
                scripts += 1
            elif suffix in {".tscn", ".scn"}:
                scenes += 1
            elif suffix in {".tres", ".res"}:
                resources += 1
            files += 1
            try:
                stat = path.stat()
            except OSError:
                continue
            total_bytes += stat.st_size
            newest = max(newest, stat.st_mtime)
    return {
        "scripts": scripts,
        "scenes": scenes,
        "resources": resources,
        "files": files,
        "bytes": total_bytes,
        "updated_at": newest,
        "truncated": False,
    }


def describe_project(
    workspace: Path,
    root: Path,
    *,
    added_at: float | None = None,
) -> dict[str, Any]:
    config_path = root / "project.godot"
    if not config_path.is_file():
        raise IngestError(f"not a Godot project (missing project.godot): {root}")
    cfg = parse_godot_config(config_path.read_text(encoding="utf-8", errors="replace"))
    name = cfg.get("application/config/name", "").strip().strip('"') or root.name
    features = cfg.get("application/config/features", "")
    main_scene = cfg.get("application/run/main_scene", "").strip().strip('"') or None
    autoloads = sum(1 for key in cfg if key.startswith("autoload/"))
    stats = _counts(root)
    managed = _within(root, workspace)
    rel = None
    if managed:
        try:
            rel = root.resolve().relative_to(workspace.resolve()).as_posix()
        except ValueError:
            rel = None
    updated_at = stats.pop("updated_at") or config_path.stat().st_mtime
    return {
        "path": str(root),
        "name": name,
        "rel": rel,
        "managed": managed,
        "source": "workspace" if managed else "registry",
        "features": [
            part.strip().strip('"')
            for part in features.replace("PackedStringArray(", "").replace(")", "").split(",")
            if part.strip()
        ]
        if features
        else [],
        "main_scene": main_scene,
        "autoloads": autoloads,
        "counts": {
            "scripts": stats["scripts"],
            "scenes": stats["scenes"],
            "resources": stats["resources"],
        },
        "files": stats["files"],
        "bytes": stats["bytes"],
        "truncated": stats["truncated"],
        "updated_at": updated_at,
        "added_at": added_at,
    }


def list_projects(workspace: Path) -> dict[str, Any]:
    workspace = workspace.resolve()
    projects: list[dict[str, Any]] = []
    entries = _load_registry(workspace)
    kept: list[dict[str, Any]] = []
    for entry in entries:
        target = Path(entry["path"]).expanduser().resolve()
        if not (target / "project.godot").is_file():
            continue
        kept.append(entry)
        try:
            projects.append(describe_project(workspace, target, added_at=entry.get("added_at")))
        except (IngestError, OSError):
            continue

    if len(kept) != len(entries):
        _save_registry(workspace, kept)

    projects.sort(
        key=lambda item: item.get("added_at") or item.get("updated_at") or 0,
        reverse=True,
    )
    return {"workspace": str(workspace), "projects": projects}


def register_project(workspace: Path, raw: str) -> dict[str, Any]:
    workspace = workspace.resolve()
    target = _resolve(workspace, raw)
    if not (target / "project.godot").is_file():
        raise IngestError(f"not a Godot project (missing project.godot): {target}")
    _register_path(workspace, target)
    entry = next(
        (
            item
            for item in _load_registry(workspace)
            if _norm(Path(item["path"]).expanduser()) == _norm(target)
        ),
        None,
    )
    return {
        "project": describe_project(
            workspace,
            target,
            added_at=entry.get("added_at") if entry else None,
        )
    }


def delete_project(workspace: Path, raw: str) -> dict[str, Any]:
    """Remove a project from the list. Never touches files on disk."""
    workspace = workspace.resolve()
    target = _resolve(workspace, raw)
    removed = _unregister_path(workspace, target)
    return {"removed": "registry" if removed else "missing", "path": str(target)}

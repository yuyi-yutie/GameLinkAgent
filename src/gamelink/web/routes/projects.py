"""Project collection endpoints: list, inspect, add and remove analysis targets."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

from gamelink.errors import GameLinkError, IngestError
from gamelink.ingest import GodotProject
from gamelink.web.projects import (
    delete_project,
    list_projects,
    register_project,
)

router = APIRouter(prefix="/api")


def _workspace(request: Request):
    return request.app.state.workspace


class AddProjectRequest(BaseModel):
    path: str


@router.get("/projects")
def projects(request: Request, path: str | None = None) -> dict[str, Any]:
    """List managed projects, or inspect one when ``path`` is supplied."""
    if path is None:
        return list_projects(_workspace(request))

    try:
        found = GodotProject.discover(path)
    except GameLinkError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        **found.to_dict(),
        "file_tree": found.file_tree(),
        "counts": {
            "scripts": len(found.scripts),
            "scenes": len(found.scenes),
            "resources": len(found.resources),
        },
    }


@router.post("/projects")
def add(request: Request, payload: AddProjectRequest) -> dict[str, Any]:
    try:
        return register_project(_workspace(request), payload.path)
    except IngestError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/projects")
def remove(request: Request, path: str) -> dict[str, Any]:
    return delete_project(_workspace(request), path)

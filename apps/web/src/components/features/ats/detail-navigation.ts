import { linkOptions } from "@tanstack/react-router";
import type {
  ApplicationDetailSearch,
  ApplicationListSearch,
  ApplicationTab,
  ResumeListSearch,
} from "./list-search";

export function applicationDetailLinkOptions(
  workspaceId: string,
  id: string,
  search: ApplicationListSearch & { tab?: ApplicationTab },
) {
  return linkOptions({
    mask: {
      params: { id, workspaceId },
      search,
      to: "/w/$workspaceId/hub/applications/$id",
    },
    params: { id, workspaceId },
    search,
    to: "/w/$workspaceId/hub/applications/overlay/$id",
    unmaskOnReload: true,
  });
}

export function resumeDetailLinkOptions(workspaceId: string, id: string, search: ResumeListSearch) {
  return linkOptions({
    mask: {
      params: { id, workspaceId },
      search,
      to: "/w/$workspaceId/hub/resumes/$id",
    },
    params: { id, workspaceId },
    search,
    to: "/w/$workspaceId/hub/resumes/overlay/$id",
    unmaskOnReload: true,
  });
}

export function applicationDetailBackOptions(
  workspaceId: string,
  { from, tab: _tab, ...search }: ApplicationDetailSearch,
) {
  const params = { workspaceId };
  return from === "dashboard"
    ? linkOptions({ params, to: "/w/$workspaceId/hub/dashboard" })
    : linkOptions({ params, search, to: "/w/$workspaceId/hub/applications" });
}

import { z } from "zod";

export const resumeStatuses = [
  "waiting",
  "queued",
  "running",
  "succeeded",
  "failed",
  "skipped",
] as const;
export const applicationStatuses = ["open", "closed"] as const;

export const listSearch = z.object({
  page: z.number().int().min(1).max(1_000_000).catch(1).default(1),
  pageSize: z.number().int().min(1).max(100).catch(20).default(20),
  search: z
    .union([z.string(), z.number()])
    .transform(String)
    .pipe(z.string().trim().max(200))
    .catch("")
    .default(""),
});

export const creatorIdSearch = z.string().trim().min(1).max(200).optional().catch(undefined);

export const jobListSearch = listSearch.extend({
  projectId: z.uuid().optional().catch(undefined),
});

export const applicationListSearch = jobListSearch.extend({
  creatorId: creatorIdSearch,
  status: z.enum(applicationStatuses).optional().catch(undefined),
});

export const applicationDetailSearch = applicationListSearch.extend({
  from: z.literal("dashboard").optional().catch(undefined),
  tab: z.enum(["overview", "evaluation", "interviews"]).catch("overview").default("overview"),
});
export type ApplicationDetailSearch = z.output<typeof applicationDetailSearch>;
export type ApplicationTab = ApplicationDetailSearch["tab"];

export const resumeListSearch = listSearch.extend({
  creatorId: creatorIdSearch,
  owner: z.literal("me").optional().catch(undefined),
  status: z.enum(resumeStatuses).optional().catch(undefined),
});

export const resumeDetailSearch = resumeListSearch.extend({
  from: z.literal("dashboard").optional().catch(undefined),
});

export type ListSearch = z.output<typeof listSearch>;
export type JobListSearch = z.output<typeof jobListSearch>;
export type ApplicationListSearch = z.output<typeof applicationListSearch>;
export type ResumeListSearch = z.output<typeof resumeListSearch>;

export function listParams<T extends ListSearch>({ page, pageSize, search, ...filters }: T) {
  return {
    ...filters,
    page: String(page),
    pageSize: String(pageSize),
    search: search || undefined,
  };
}

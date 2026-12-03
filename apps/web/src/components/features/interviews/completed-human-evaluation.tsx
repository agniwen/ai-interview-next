import { IconCheck } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { LocalTime } from "@/components/local-time";
import { MarkdownEditorSkeleton } from "@/components/skeletons/components/markdown-editor-skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { UserColumn } from "@/components/user-column";
import { useSkeletonPhase } from "@/hooks/use-skeleton-phase";
import { authClient } from "@/lib/auth/client";
import * as m from "@/paraglide/messages";
import { resultQuery } from "./client";
import type { InterviewResult } from "./client";
import { EvaluationDetails, EvaluationForm, SubmittedEvaluations } from "./evaluation-section";
import { EvaluationConclusionBadge } from "./evaluation-status";
import {
  CandidateFeedback,
  FeedbackBody,
  ResultFeedback,
  TranscriptContent,
} from "./result-records";

function TranscriptAction({ data, compact = false }: { data: InterviewResult; compact?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger
        render={<Button type="button" size={compact ? "sm" : "default"} variant="secondary" />}
      >
        {compact ? m.interviews_view_transcript() : m.interviews_transcript()}
      </DialogTrigger>
      <DialogPopup className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{m.interviews_transcript()}</DialogTitle>
        </DialogHeader>
        <DialogPanel>
          <TranscriptContent data={data} />
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

export function RoundTranscriptAction({
  workspaceId,
  roundId,
}: {
  workspaceId: string;
  roundId: string;
}) {
  const { data } = useQuery(resultQuery(workspaceId, roundId));
  return data ? <TranscriptAction data={data} compact /> : null;
}

function RecordActions({ data }: { data: InterviewResult }) {
  const hasEvaluations = data.evaluation.summary.submittedCount > 0;
  return (
    <>
      <TranscriptAction data={data} />
      <Dialog>
        <DialogTrigger render={<Button type="button" variant="secondary" />}>
          {m.interviews_feedback()}
        </DialogTrigger>
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{m.interviews_feedback()}</DialogTitle>
          </DialogHeader>
          <DialogPanel className="flex flex-col gap-5">
            <SubmittedEvaluations data={data} />
            {(data.feedback.length > 0 || !hasEvaluations) && <ResultFeedback data={data} />}
            <CandidateFeedback data={data} />
          </DialogPanel>
        </DialogPopup>
      </Dialog>
    </>
  );
}

function InterviewerFeedbackPanel({
  data,
  userId,
  canEdit,
  submitted,
}: {
  data: InterviewResult;
  userId: string;
  canEdit: boolean;
  submitted: InterviewResult["evaluation"]["evaluations"][number] | undefined;
}) {
  const feedback = data.feedback.filter((item) => item.author.id === userId);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {canEdit && <EvaluationForm data={data} inline />}
      {submitted && (
        <div className="flex flex-col gap-2">
          <LocalTime value={submitted.submittedAt} className="text-xs text-muted-foreground" />
          <EvaluationDetails content={submitted.content} showConclusion={false} />
        </div>
      )}
      {feedback.map((item) => (
        <article key={item.id} className="flex flex-col gap-2">
          <LocalTime value={item.createdAt} className="text-xs text-muted-foreground" />
          <FeedbackBody body={item.body} />
        </article>
      ))}
      {!canEdit && !submitted && feedback.length === 0 && (
        <p className="text-sm text-muted-foreground">{m.interviews_no_feedback()}</p>
      )}
    </div>
  );
}

function RoundEvaluationTabs({ data }: { data: InterviewResult }) {
  const { data: session } = authClient.useSession();
  const ownId = session?.user.id ?? data.evaluation.own?.authorUserId;
  const people = new Map<string, InterviewResult["feedback"][number]["author"]>(
    data.round.assignments.map((person) => [person.id, person]),
  );
  for (const item of data.feedback) {
    if (!people.has(item.author.id)) {
      people.set(item.author.id, item.author);
    }
  }
  const submittedByAuthor = new Map<string, InterviewResult["evaluation"]["evaluations"][number]>();
  for (const item of data.evaluation.evaluations) {
    if (item.submittedAt) {
      submittedByAuthor.set(item.authorUserId, item);
      if (!people.has(item.authorUserId)) {
        people.set(item.authorUserId, item.author);
      }
    }
  }
  const interviewers = [...people.values()];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {interviewers.length > 0 && (
        <Tabs defaultValue={interviewers[0]?.id} className="min-w-0 gap-3">
          <div className="overflow-x-auto">
            <TabsList aria-label={m.interviews_interviewers()} variant="underline" size="sm">
              {interviewers.map((person) => {
                const submitted = submittedByAuthor.get(person.id);
                return (
                  <TabsTab key={person.id} value={person.id}>
                    <UserColumn user={person} className="max-w-56" />
                    {submitted && (
                      <EvaluationConclusionBadge conclusion={submitted.content.conclusion} />
                    )}
                  </TabsTab>
                );
              })}
            </TabsList>
          </div>
          {interviewers.map((person) => (
            <TabsPanel key={person.id} value={person.id} keepMounted className="min-w-0">
              <InterviewerFeedbackPanel
                data={data}
                userId={person.id}
                canEdit={data.evaluation.canEdit && person.id === ownId}
                submitted={submittedByAuthor.get(person.id)}
              />
            </TabsPanel>
          ))}
        </Tabs>
      )}
      <CandidateFeedback data={data} />
    </div>
  );
}

function MeetingEvaluationLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <h1 className="text-3xl font-medium">{m.meeting_completed()}</h1>
      <div className="rounded-xl border bg-background p-4 text-start sm:p-6">{children}</div>
    </div>
  );
}

function EvaluationContent({
  query,
  phase,
  roundId,
  inMeeting,
}: {
  query: UseQueryResult<InterviewResult>;
  phase: ReturnType<typeof useSkeletonPhase>;
  roundId: string;
  inMeeting: boolean;
}) {
  if (phase === "skeleton") {
    return <MarkdownEditorSkeleton compact />;
  }
  if (phase !== "ready") {
    return null;
  }
  if (!query.data) {
    return (
      <Alert variant="error">
        <AlertDescription>{m.ats_error()}</AlertDescription>
        <Button size="sm" variant="outline" onClick={() => query.refetch()}>
          {m.ats_retry()}
        </Button>
      </Alert>
    );
  }
  if (!inMeeting) {
    return <RoundEvaluationTabs key={roundId} data={query.data} />;
  }
  const actions = <RecordActions data={query.data} />;
  if (query.data.evaluation.canEdit) {
    return <EvaluationForm key={roundId} data={query.data} inlineActions={actions} />;
  }
  return <div className="flex flex-wrap gap-2">{actions}</div>;
}

export function CompletedHumanEvaluation({
  inMeeting = false,
  workspaceId,
  roundId,
}: {
  inMeeting?: boolean;
  workspaceId: string;
  roundId: string;
}) {
  const query = useQuery(resultQuery(workspaceId, roundId));
  const phase = useSkeletonPhase(query.isPending);

  if (inMeeting && query.data?.evaluation.own?.submittedAt) {
    return (
      <section className="flex w-full max-w-sm flex-col items-center gap-5 rounded-2xl border bg-background px-5 py-8 text-center shadow-xs sm:p-8">
        <div className="grid size-12 place-items-center rounded-full bg-success/10 text-success-foreground">
          <IconCheck aria-hidden="true" className="size-6" />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-medium tracking-tight">{m.meeting_completed()}</h1>
          <output className="text-sm text-muted-foreground">
            {m.interview_evaluation_activity()}
          </output>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <RecordActions data={query.data} />
        </div>
      </section>
    );
  }

  const content = (
    <EvaluationContent query={query} phase={phase} roundId={roundId} inMeeting={inMeeting} />
  );
  return inMeeting ? <MeetingEvaluationLayout>{content}</MeetingEvaluationLayout> : content;
}

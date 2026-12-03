import { IconMessageCircle, IconStar } from "@tabler/icons-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LocalTime } from "@/components/local-time";
import { UserColumn } from "@/components/user-column";
import * as m from "@/paraglide/messages";
import type { InterviewResult } from "./client";
import { ResultSection } from "./result-section";

export function TranscriptContent({ data }: { data: InterviewResult }) {
  return (
    <div className="flex flex-col gap-5">
      {data.turns.length ? (
        data.turns.map((turn) => (
          <div
            id={`turn-${turn.id}`}
            key={turn.id}
            tabIndex={-1}
            className="scroll-mt-24 rounded-lg outline-none target:bg-accent focus:bg-accent"
          >
            <div className="mb-1.5 flex items-center gap-3 text-xs text-muted-foreground">
              <span>
                {turn.speakerName ??
                  (turn.role === "user" ? data.candidate.name : m.candidate_session_interviewer())}
              </span>
              <LocalTime value={new Date(turn.at).toISOString()} format="time" />
            </div>
            <p className="whitespace-pre-wrap wrap-anywhere text-sm leading-7">{turn.text}</p>
          </div>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">{m.interviews_no_transcript()}</p>
      )}
    </div>
  );
}

export function ResultTranscript({ data }: { data: InterviewResult }) {
  return (
    <ResultSection icon={IconMessageCircle} title={m.interviews_transcript()}>
      <TranscriptContent data={data} />
    </ResultSection>
  );
}

export function FeedbackBody({ body }: { body: string }) {
  return (
    <div className="prose prose-sm max-w-none wrap-anywhere dark:prose-invert">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
    </div>
  );
}

export function ResultFeedback({ data }: { data: InterviewResult }) {
  return (
    <ResultSection icon={IconMessageCircle} title={m.interviews_feedback()}>
      <div>
        {data.feedback.length ? (
          <div className="divide-y">
            {data.feedback.map((item) => (
              <article
                id={`feedback-${item.id}`}
                key={item.id}
                className="scroll-mt-24 py-5 first:pt-0 last:pb-0"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <UserColumn user={item.author} />
                  <LocalTime value={item.createdAt} className="text-xs text-muted-foreground" />
                </div>
                <FeedbackBody body={item.body} />
              </article>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{m.interviews_no_feedback()}</p>
        )}
      </div>
    </ResultSection>
  );
}

export function CandidateFeedback({ data }: { data: InterviewResult }) {
  const feedback = data.round.candidateFeedback;
  if (!feedback) {
    return null;
  }
  return (
    <ResultSection icon={IconStar} title={m.candidate_feedback_open()}>
      <p className="text-sm">{m.candidate_feedback_rating({ rating: feedback.rating })}</p>
      {feedback.comment && (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{feedback.comment}</p>
      )}
    </ResultSection>
  );
}

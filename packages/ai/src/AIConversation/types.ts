import type { Approval } from './ApprovalCard';
import type { ProgressStep } from './ProgressSteps';
import type { AISource } from './SourceList';
import type { ToolCallData } from './ToolCall';

/** One piece of a message. A message shows its parts in order. */
export type AIPart =
  | { type: 'text'; text: string; id?: string }
  | { type: 'steps'; steps: ProgressStep[] }
  | { type: 'tool'; tool: ToolCallData }
  | { type: 'approval'; approval: Approval }
  | { type: 'sources'; sources: AISource[] };

export type AIMessage = {
  id: string;
  role: 'user' | 'assistant';
  parts: AIPart[];
  /** `streaming` while the answer is still arriving. Default: `done`. */
  status?: 'streaming' | 'done' | 'stopped' | 'error';
  /** What went wrong, for the status `error`. Written for the user. */
  error?: string;
  /** The user's rating of this answer. */
  feedback?: 'up' | 'down';
};

import type { AIMessage, AIPart, Approval } from './AIConversation';

/** An event of the AG-UI protocol, version 1. Its types live in `@ag-ui/core`, which you do not need. */
export type AGUIEvent = { type: string; [field: string]: unknown };

export type AGUIOptions = {
  /** What a tool does, for people. Default: its name with spaces, `search_orders` → "Search orders". */
  toolTitle?: (name: string) => string;
  /** What a step or subagent does, for people. Default: like `toolTitle`. */
  stepTitle?: (name: string) => string;
};

type ToolPart = Extract<AIPart, { type: 'tool' }>;
type StepsPart = Extract<AIPart, { type: 'steps' }>;
type Step = StepsPart['steps'][number];
type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const list = (value: unknown): Fields[] => (Array.isArray(value) ? value.filter(isObject) : []);
// Events come over the network, so no field is taken on trust.
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

function readable(name: string): string {
  const words = name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/[_\-.\s]+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Arguments and results arrive as text that is usually JSON. */
function parsed(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  if (value.trim() === '') return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

/** The text of a message, whose content can also be a list with images and files. */
function contentText(content: unknown): string {
  if (typeof content === 'string') return content;
  return list(content)
    .map((part) => (part['type'] === 'text' ? text(part['text']) : `[${text(part['type'])}]`))
    .join('\n');
}

const partId = (part: AIPart): string | undefined => {
  if (part.type === 'tool') return part.tool.id;
  return part.type === 'text' ? part.id : undefined;
};

function toolPart(id: string, name: string, options: AGUIOptions): ToolPart {
  return {
    type: 'tool',
    tool: { id, title: (options.toolTitle ?? readable)(name), status: 'running' },
  };
}

/** Changes the last message, which belongs to the current run. Starts one if there is none. */
function inRun(messages: AIMessage[], change: (parts: AIPart[]) => AIPart[]): AIMessage[] {
  const last = messages.at(-1);
  if (last?.role === 'assistant' && last.status === 'streaming') {
    return [...messages.slice(0, -1), { ...last, parts: change(last.parts) }];
  }
  return [
    ...messages,
    {
      id: `run-${messages.length}`,
      role: 'assistant',
      status: 'streaming',
      parts: change([]),
    },
  ];
}

/** Changes one tool call, wherever it is: its result can arrive in a later run. */
function changeTool(
  messages: AIMessage[],
  id: string,
  change: (tool: ToolPart['tool']) => ToolPart['tool'],
): AIMessage[] {
  return messages.map((message) =>
    message.parts.some((part) => part.type === 'tool' && part.tool.id === id)
      ? {
          ...message,
          parts: message.parts.map((part) =>
            part.type === 'tool' && part.tool.id === id
              ? { ...part, tool: change(part.tool) }
              : part,
          ),
        }
      : message,
  );
}

const lastPart = (messages: AIMessage[], type: 'text' | 'tool') => {
  const parts = messages.at(-1)?.parts.filter((part) => part.type === type) ?? [];
  const last = parts.at(-1);
  return (last && partId(last)) ?? '';
};

const hasPart = (messages: AIMessage[], id: string) =>
  messages.some((message) => message.parts.some((part) => partId(part) === id));

function addText(messages: AIMessage[], id: string, delta: string): AIMessage[] {
  return messages.map((message) =>
    message.parts.some((part) => part.type === 'text' && part.id === id)
      ? {
          ...message,
          parts: message.parts.map((part) =>
            part.type === 'text' && part.id === id ? { ...part, text: part.text + delta } : part,
          ),
        }
      : message,
  );
}

function startText(messages: AIMessage[], id: string, role: string): AIMessage[] {
  if (hasPart(messages, id) || messages.some((message) => message.id === id)) return messages;
  if (role === 'user') {
    return [...messages, { id, role: 'user', parts: [{ type: 'text', id, text: '' }] }];
  }
  // Instructions to the model are not for the user.
  if (role !== 'assistant') return messages;
  return inRun(messages, (parts) => [...parts, { type: 'text', id, text: '' }]);
}

function addStep(messages: AIMessage[], name: string, id: string, options: AGUIOptions) {
  return inRun(messages, (parts) => {
    const step = (number: number): Step => ({
      id: id || `${name}-${number}`,
      label: (options.stepTitle ?? readable)(name),
      status: 'running',
    });
    const index = parts.findIndex((part) => part.type === 'steps');
    const steps = parts[index];
    if (steps?.type !== 'steps') return [...parts, { type: 'steps', steps: [step(0)] }];
    const more = { ...steps, steps: [...steps.steps, step(steps.steps.length)] };
    return parts.map((part, at) => (at === index ? more : part));
  });
}

function changeSteps(message: AIMessage, change: (step: Step) => Step): AIMessage {
  return {
    ...message,
    parts: message.parts.map((part) =>
      part.type === 'steps' ? { ...part, steps: part.steps.map(change) } : part,
    ),
  };
}

function endStep(
  messages: AIMessage[],
  matches: (step: Step) => boolean,
  status: 'done' | 'error',
): AIMessage[] {
  const last = messages.at(-1);
  if (!last) return messages;
  return [
    ...messages.slice(0, -1),
    changeSteps(last, (step) =>
      step.status === 'running' && matches(step) ? { ...step, status } : step,
    ),
  ];
}

function interruptPart(messages: AIMessage[], interrupt: Fields): AIPart | undefined {
  const id = text(interrupt['id']);
  const message = text(interrupt['message']);
  const toolId = text(interrupt['toolCallId']);
  if (!toolId) {
    // A question, which the user answers by writing.
    return message ? { type: 'text', id, text: message } : undefined;
  }
  const tool = messages
    .flatMap((item) => item.parts)
    .find((part): part is ToolPart => part.type === 'tool' && part.tool.id === toolId)?.tool;
  const input = parsed(tool?.input);
  const approval: Approval = {
    id,
    title: tool?.title ?? (message || readable(text(interrupt['reason']))),
    status: 'pending',
  };
  if (message && message !== approval.title) approval.description = message;
  // The arguments of the call itself, not what the agent says about them.
  if (isObject(input)) approval.details = input;
  else if (input !== undefined) approval.details = { [approval.title]: input };
  return { type: 'approval', approval };
}

function endRun(messages: AIMessage[], event: AGUIEvent): AIMessage[] {
  const outcome = isObject(event['outcome']) ? event['outcome'] : {};
  // The AG-UI client reports its own `abortRun()` as an error with this code.
  const aborted = event.type === 'RUN_ERROR' && event['code'] === 'abort';
  const failed = event.type === 'RUN_ERROR' && !aborted;
  const stopped = aborted || outcome['type'] === 'cancelled';
  const interrupts = outcome['type'] === 'interrupt' ? list(outcome['interrupts']) : [];
  const waiting = new Set(interrupts.map((interrupt) => text(interrupt['toolCallId'])));

  const ended = inRun(messages, (parts) => [
    ...parts,
    ...interrupts.flatMap((interrupt) => interruptPart(messages, interrupt) ?? []),
  ]);
  const last = ended.at(-1);
  if (!last) return messages;
  const message = changeSteps(last, (step) =>
    step.status === 'running' ? { ...step, status: failed || stopped ? 'error' : 'done' } : step,
  );
  const status = failed ? 'error' : stopped ? 'stopped' : 'done';
  return [
    ...ended.slice(0, -1),
    {
      ...message,
      status,
      parts: message.parts.map((part): AIPart => {
        if (part.type !== 'tool' || part.tool.status !== 'running') return part;
        // Without a result, a call either waits for the user, was cut off, or runs in the app.
        const next = waiting.has(part.tool.id)
          ? 'pending'
          : failed || stopped
            ? 'error'
            : part.tool.status;
        return { ...part, tool: { ...part.tool, input: parsed(part.tool.input), status: next } };
      }),
    },
  ];
}

/** The agent's own list of messages. Keeps what only the screen knows, such as approvals and ratings. */
function fromSnapshot(current: AIMessage[], snapshot: Fields[], options: AGUIOptions): AIMessage[] {
  const built: AIMessage[] = [];
  for (const item of snapshot) {
    const id = text(item['id']);
    const content = contentText(item['content']);
    if (item['role'] === 'user') {
      built.push({ id, role: 'user', parts: [{ type: 'text', id, text: content }] });
    } else if (item['role'] === 'assistant') {
      let answer = built.at(-1);
      if (answer?.role !== 'assistant') {
        answer = { id, role: 'assistant', status: 'done', parts: [] };
        built.push(answer);
      }
      if (content) answer.parts.push({ type: 'text', id, text: content });
      for (const call of list(item['toolCalls'])) {
        const fn = isObject(call['function']) ? call['function'] : {};
        const part = toolPart(text(call['id']), text(fn['name']), options);
        part.tool.input = parsed(fn['arguments']);
        answer.parts.push(part);
      }
    } else if (item['role'] === 'tool') {
      const answer = built.at(-1);
      const part = answer?.parts.find((one) => partId(one) === text(item['toolCallId']));
      if (part?.type === 'tool') {
        part.tool.output = parsed(item['error'] ?? content);
        part.tool.status = item['error'] ? 'error' : 'done';
      }
    }
  }

  const used = new Set<AIMessage>();
  const result = built.flatMap((message) => {
    if (message.role === 'user') return [message];
    const ids = new Set(message.parts.map(partId));
    // Several runs can answer one question, when the first one waited for an approval.
    const before = current.filter(
      (old) =>
        old.role === 'assistant' &&
        old.parts.some((part) => partId(part) !== undefined && ids.has(partId(part))),
    );
    for (const old of before) used.add(old);
    if (before.length === 0) return [message];
    return before.map((old, index) => {
      const own = new Set(old.parts.map(partId));
      const others = new Set(before.flatMap((one) => one.parts.map(partId)));
      const fresh = new Map(message.parts.map((part) => [partId(part), part]));
      return {
        ...old,
        parts: [
          ...old.parts.map((part): AIPart => {
            const update = fresh.get(partId(part));
            if (partId(part) === undefined || !update) return part;
            // A call that waits for the user is not running, which a snapshot cannot say.
            if (
              part.type === 'tool' &&
              update.type === 'tool' &&
              update.tool.status === 'running'
            ) {
              return { ...update, tool: { ...update.tool, status: part.tool.status } };
            }
            return update;
          }),
          ...(index === before.length - 1
            ? message.parts.filter((part) => !own.has(partId(part)) && !others.has(partId(part)))
            : []),
        ],
      };
    });
  });
  // An answer that has only just begun is not in the snapshot yet.
  const last = current.at(-1);
  if (last?.role === 'assistant' && last.status === 'streaming' && !used.has(last)) {
    result.push(last);
  }
  return result;
}

/**
 * Adds an event of an AG-UI agent to the messages of an `AIConversation`. Returns new messages and
 * leaves the old ones alone, so it fits `setMessages((list) => applyAGUIEvent(list, event))`.
 *
 * A run becomes one answer. When it stops to have a tool call approved, the answer ends with an
 * approval card that shows the arguments of the call. Events about reasoning, state and activities
 * change nothing here.
 */
export function applyAGUIEvent(
  messages: AIMessage[],
  event: AGUIEvent,
  options: AGUIOptions = {},
): AIMessage[] {
  const messageId = text(event['messageId']);
  const toolId = text(event['toolCallId']);
  const delta = text(event['delta']);

  switch (event.type) {
    case 'RUN_STARTED':
      return [
        ...messages,
        {
          id: text(event['runId']) || `run-${messages.length}`,
          role: 'assistant',
          status: 'streaming',
          parts: [],
        },
      ];
    case 'RUN_FINISHED':
    case 'RUN_ERROR':
      return endRun(messages, event);

    case 'TEXT_MESSAGE_START':
      return startText(messages, messageId, text(event['role']) || 'assistant');
    case 'TEXT_MESSAGE_CONTENT':
      return addText(messages, messageId, delta);

    case 'TEXT_MESSAGE_CHUNK': {
      // Only the first chunk has to say which message it belongs to.
      const id = messageId || lastPart(messages, 'text');
      return addText(startText(messages, id, text(event['role']) || 'assistant'), id, delta);
    }

    case 'TOOL_CALL_CHUNK': {
      const id = toolId || lastPart(messages, 'tool');
      const type = (name: string) => ({ ...event, type: name, toolCallId: id });
      const started = applyAGUIEvent(messages, type('TOOL_CALL_START'), options);
      return applyAGUIEvent(started, type('TOOL_CALL_ARGS'), options);
    }
    case 'TOOL_CALL_START':
      if (hasPart(messages, toolId)) return messages;
      return inRun(messages, (parts) => [
        ...parts,
        toolPart(toolId, text(event['toolCallName']), options),
      ]);
    case 'TOOL_CALL_ARGS':
      return changeTool(messages, toolId, (tool) => ({
        ...tool,
        input: text(tool.input) + delta,
      }));
    case 'TOOL_CALL_END':
      return changeTool(messages, toolId, (tool) => ({ ...tool, input: parsed(tool.input) }));
    case 'TOOL_CALL_RESULT':
      return changeTool(messages, toolId, (tool) => ({
        ...tool,
        input: parsed(tool.input),
        output: parsed(contentText(event['content'])),
        status: 'done',
      }));

    case 'STEP_STARTED':
      return addStep(messages, text(event['stepName']), '', options);
    case 'STEP_FINISHED': {
      const label = (options.stepTitle ?? readable)(text(event['stepName']));
      return endStep(messages, (step) => step.label === label, 'done');
    }
    case 'SUBAGENT_STARTED':
      return addStep(messages, text(event['name']), text(event['subagentRunId']), options);
    case 'SUBAGENT_FINISHED':
    case 'SUBAGENT_ERROR':
      return endStep(
        messages,
        (step) => step.id === event['subagentRunId'],
        event.type === 'SUBAGENT_ERROR' ? 'error' : 'done',
      );

    case 'MESSAGES_SNAPSHOT':
      return fromSnapshot(messages, list(event['messages']), options);
    default:
      return messages;
  }
}

/** Records the user's decision on an approval card. Call it from `onApprove` and `onDeny`. */
export function setApprovalStatus(
  messages: AIMessage[],
  approvalId: string,
  status: Approval['status'],
): AIMessage[] {
  return messages.map((message) =>
    message.parts.some((part) => part.type === 'approval' && part.approval.id === approvalId)
      ? {
          ...message,
          parts: message.parts.map((part) =>
            part.type === 'approval' && part.approval.id === approvalId
              ? { ...part, approval: { ...part.approval, status } }
              : part,
          ),
        }
      : message,
  );
}

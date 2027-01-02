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

/** Deeper JSON cannot be written out again without a risk of running out of stack. */
const MAX_DEPTH = 100;

/** The digits of a number, without the ways to write the same one differently. */
function digits(number: string): string {
  const all = (number.toLowerCase().split('e')[0] ?? '').replace(/[-.]/g, '');
  // Not with a regular expression, which is slow for a number with many zeros in the middle.
  let start = 0;
  let end = all.length;
  while (all[start] === '0') start += 1;
  while (end > start && all[end - 1] === '0') end -= 1;
  return all.slice(start, end);
}

/** Whether the parsed value of valid JSON shows everything that its text says. */
function isFaithful(json: string): boolean {
  let depth = 0;
  for (let at = 0; at < json.length; at += 1) {
    const sign = json.charAt(at);
    if (sign === '"') {
      at += 1;
      while (at < json.length && json[at] !== '"') at += json[at] === '\\' ? 2 : 1;
    } else if (sign === '[' || sign === '{') {
      depth += 1;
      if (depth > MAX_DEPTH) return false;
    } else if (sign === ']' || sign === '}') {
      depth -= 1;
    } else if (/[-\d]/.test(sign)) {
      const start = at;
      while (/[\d.eE+-]/.test(json.charAt(at + 1))) at += 1;
      const number = json.slice(start, at + 1);
      if (digits(number) !== digits(String(Number(number)))) return false;
    }
  }
  return true;
}

/**
 * Arguments and results arrive as text that is usually JSON. It stays text when the value would
 * differ from it, such as 12345678901234567891, which JavaScript rounds.
 */
function parsed(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  if (value.trim() === '') return undefined;
  try {
    const json = JSON.parse(value) as unknown;
    return isFaithful(value) ? json : value;
  } catch {
    return value;
  }
}

/** The opposite of `parsed`, for arguments that go on after their end. */
function unparsed(value: unknown): string {
  if (value === undefined) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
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

/** The answer of the current run. The app can add messages of the user after it. */
function openRun(messages: AIMessage[]): AIMessage | undefined {
  return messages.filter((one) => one.role === 'assistant' && one.status === 'streaming').at(-1);
}

const replace = (messages: AIMessage[], old: AIMessage, next: AIMessage) =>
  messages.map((message) => (message === old ? next : message));

function startRun(messages: AIMessage[], runId: string): AIMessage[] {
  const used = new Set(messages.map((message) => message.id));
  let id = runId || `run-${messages.length}`;
  for (let count = 2; used.has(id); count += 1) id = `${runId || 'run'}-${count}`;
  return [...messages, { id, role: 'assistant', status: 'streaming', parts: [] }];
}

/**
 * Whether the last run is over, and nothing has asked for another. What still arrives then is late
 * or a repetition.
 */
function isOver(messages: AIMessage[]): boolean {
  const last = messages.at(-1);
  return (
    last?.role === 'assistant' &&
    last.status !== 'streaming' &&
    !last.parts.some((part) => part.type === 'approval' && part.approval.status !== 'pending')
  );
}

/** Changes the answer of the current run. Starts one if there is none. */
function inRun(messages: AIMessage[], change: (parts: AIPart[]) => AIPart[]): AIMessage[] {
  const run = openRun(messages);
  if (run) return replace(messages, run, { ...run, parts: change(run.parts) });
  return isOver(messages) ? messages : inRun(startRun(messages, ''), change);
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
  const parts = openRun(messages)?.parts.filter((part) => part.type === type) ?? [];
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
  // The app has added the user's own message already.
  const isKnown = messages.some((message) => message.role === 'user' && message.id === id);
  if (isKnown || hasPart(messages, id)) return messages;
  if (role === 'user') {
    const message: AIMessage = { id, role: 'user', parts: [{ type: 'text', id, text: '' }] };
    // Before the answer that is on its way, which goes on.
    const run = openRun(messages);
    const at = run ? messages.indexOf(run) : messages.length;
    return [...messages.slice(0, at), message, ...messages.slice(at)];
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
    // Sent twice, as after a reconnection.
    if (id && steps.steps.some((one) => one.id === id)) return parts;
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
  const run = openRun(messages);
  if (!run) return messages;
  const change = (step: Step) =>
    step.status === 'running' && matches(step) ? { ...step, status } : step;
  return replace(messages, run, changeSteps(run, change));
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
    // Without the call, only the agent says what this is for. The card warns about that.
    title: tool?.title ?? '',
    toolCallId: toolId,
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
  // An error can come without a run, when there was no connection to start one.
  const isLate = event.type === 'RUN_FINISHED' || isOver(messages);
  if (isLate && !openRun(messages)) return messages;
  const waiting = new Set(interrupts.map((interrupt) => text(interrupt['toolCallId'])));

  const ended = inRun(messages, (parts) => [
    ...parts,
    ...interrupts.flatMap((interrupt) => interruptPart(messages, interrupt) ?? []),
  ]);
  const last = openRun(ended);
  if (!last) return messages;
  const message = changeSteps(last, (step) =>
    step.status === 'running' ? { ...step, status: failed || stopped ? 'error' : 'done' } : step,
  );
  const status = failed ? 'error' : stopped ? 'stopped' : 'done';
  return replace(ended, last, {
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
  });
}

/** The agent's own list of messages. Keeps what only the screen knows, such as approvals and ratings. */
function fromSnapshot(current: AIMessage[], snapshot: Fields[], options: AGUIOptions): AIMessage[] {
  const built: AIMessage[] = [];
  const ids = new Set<string>();
  for (const item of snapshot) {
    const id = text(item['id']);
    if (id && ids.has(id)) continue;
    ids.add(id);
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
        if (!hasPart(built, text(call['id']))) answer.parts.push(part);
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
        !used.has(old) &&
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
            // A call that waits for the user is not running, and one that the user refused is not
            // done, which a snapshot cannot say.
            if (
              part.type === 'tool' &&
              update.type === 'tool' &&
              (update.tool.status === 'running' || part.tool.status === 'denied')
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
  // An answer that has only just begun, failed or was stopped is not in the agent's messages.
  current.forEach((old, index) => {
    if (old.role !== 'assistant' || (old.status ?? 'done') === 'done' || used.has(old)) return;
    const before = current[index - 1]?.id;
    const at = result.findIndex((message) => message.id === before);
    result.splice(before !== undefined && at < 0 ? result.length : at + 1, 0, old);
  });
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
    case 'RUN_STARTED': {
      const runId = text(event['runId']);
      const run = openRun(messages);
      if (run && run.id === runId) return messages;
      // A run whose end never came would stay busy forever.
      const closed = run ? endRun(messages, { type: 'RUN_ERROR', code: 'abort' }) : messages;
      return startRun(closed, runId);
    }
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
        input: unparsed(tool.input) + delta,
      }));
    case 'TOOL_CALL_END':
      return changeTool(messages, toolId, (tool) => ({ ...tool, input: parsed(tool.input) }));
    case 'TOOL_CALL_RESULT':
      return changeTool(messages, toolId, (tool) => ({
        ...tool,
        input: parsed(tool.input),
        output: parsed(contentText(event['content'])),
        // The agent answers a call that the user refused too, to say so to the model.
        status: tool.status === 'denied' ? 'denied' : 'done',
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

/**
 * Records the user's decision on an approval card, and on the call that waits for it. Call it from
 * `onApprove` and `onDeny`.
 */
export function setApprovalStatus(
  messages: AIMessage[],
  approvalId: string,
  status: Approval['status'],
): AIMessage[] {
  const approval = messages
    .flatMap((message) => message.parts)
    .find((part) => part.type === 'approval' && part.approval.id === approvalId);
  const toolCallId = approval?.type === 'approval' ? approval.approval.toolCallId : undefined;
  const change = (part: AIPart): AIPart => {
    if (part.type === 'approval' && part.approval.id === approvalId) {
      return { ...part, approval: { ...part.approval, status } };
    }
    if (part.type !== 'tool' || part.tool.id !== toolCallId) return part;
    if (part.tool.status !== 'pending' || status === 'pending') return part;
    return { ...part, tool: { ...part.tool, status: status === 'denied' ? 'denied' : 'running' } };
  };
  return messages.map((message) => ({ ...message, parts: message.parts.map(change) }));
}

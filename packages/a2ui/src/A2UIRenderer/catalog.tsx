import { Accordion } from '@officina/ui/accordion';
import { Alert } from '@officina/ui/alert';
import { Badge } from '@officina/ui/badge';
import { Button } from '@officina/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@officina/ui/card';
import { Checkbox } from '@officina/ui/checkbox';
import { DatePicker } from '@officina/ui/date-picker';
import { DescriptionList } from '@officina/ui/description-list';
import { EmptyState } from '@officina/ui/empty-state';
import { FormControl, FormError, FormHelperText, FormLabel, Input } from '@officina/ui/form';
import { PrimitiveLink } from '@officina/ui/link';
import { NumberInput } from '@officina/ui/number-input';
import { Progress } from '@officina/ui/progress';
import { RadioGroup } from '@officina/ui/radio-group';
import { Select } from '@officina/ui/select';
import { Separator } from '@officina/ui/separator';
import { StatCard } from '@officina/ui/stat-card';
import { Stepper } from '@officina/ui/stepper';
import { Switch } from '@officina/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@officina/ui/table';
import { Tabs } from '@officina/ui/tabs';
import { Textarea } from '@officina/ui/textarea';
import { useId, type ComponentType, type ReactNode } from 'react';

import { isObject, own } from './data';
import { asBoolean, asShownText, asText, functions } from './functions';
import { propSchema, propsSchema, type Props, type Resolved } from './schema';

/** What the renderer knows about a component besides its properties. */
export type Field = {
  /** Message of the first check that fails. Inputs get it only once the user has been there. */
  error: string | undefined;
  /** The name the agent gave for screen readers. */
  label: string | undefined;
  /** Whether a link may be followed. */
  isAllowedUrl: (url: string) => boolean;
  /** Whether a button waits for a function of the agent. */
  isWaiting: boolean;
  /** Says that the last call of a button did not work. */
  failure: string | undefined;
};
type ComponentProps<P extends Props> = { props: Resolved<P>; field: Field };
export type Definition = {
  description: string;
  props: Props;
  /** Whether the agent can add `@checks`. */
  checkable?: true;
  Component: ComponentType<ComponentProps<Props>>;
};

function define<const P extends Props>(definition: {
  description: string;
  props: P;
  checkable?: true;
  Component: ComponentType<ComponentProps<P>>;
}): Definition {
  return definition as unknown as Definition;
}

const text = (description: string) => ({ kind: 'string', description }) as const;
const needed = (description: string) => ({ kind: 'string', description, required: true }) as const;
const label = needed('What the field is for.');
const help = text('A hint under the field.');
const required = { kind: 'boolean', description: 'Shows that the field must be filled.' } as const;
const children = { kind: 'children', description: 'The content.', required: true } as const;
const input = <const T extends 'string' | 'number' | 'boolean'>(of: T, description: string) =>
  ({ kind: 'input', of, required: true, description: `${description} Use a path.` }) as const;
const options = {
  kind: 'items',
  required: true,
  description: 'The choices.',
  fields: { value: needed('What is stored.'), label: needed('What the user sees.') },
} as const;

const GAP = { none: 'oui:gap-0', sm: 'oui:gap-2', md: 'oui:gap-4', lg: 'oui:gap-6' };
const ALIGN = {
  start: 'oui:items-start',
  center: 'oui:items-center',
  end: 'oui:items-end',
  stretch: 'oui:items-stretch',
};
const JUSTIFY = {
  start: 'oui:justify-start',
  center: 'oui:justify-center',
  end: 'oui:justify-end',
  between: 'oui:justify-between',
};
const COLUMNS = {
  '2': 'oui:sm:grid-cols-2',
  '3': 'oui:sm:grid-cols-2 oui:lg:grid-cols-3',
  '4': 'oui:sm:grid-cols-2 oui:lg:grid-cols-4',
};
const TAG = { '2': 'h2', '3': 'h3', '4': 'h4' } as const;
const TONE = {
  default: 'oui:text-[var(--color-fg-base)]',
  muted: 'oui:text-[var(--color-fg-muted)]',
};

const asNumber = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;
const unique = <T extends { value: string }>(items: T[]) =>
  items.filter((item, index) => items.findIndex(({ value }) => value === item.value) === index);

type FieldBoxProps = {
  props: { label: string; help: string; required: boolean };
  field: Field;
  children: Parameters<typeof FormControl>[0]['children'];
};

function FieldBox({ props, field, children: control }: FieldBoxProps) {
  return (
    <FormControl invalid={field.error !== undefined} required={props.required}>
      {(attributes) => (
        <>
          <FormLabel>{props.label}</FormLabel>
          {typeof control === 'function' ? control(attributes) : control}
          <FormHelperText className="oui:empty:hidden">{props.help}</FormHelperText>
          <FormError>{field.error}</FormError>
        </>
      )}
    </FormControl>
  );
}

/** For controls that have their label next to them, or are a group of their own. */
function ChoiceBox({
  field,
  children: control,
}: {
  field: Field;
  children: (aria: { 'aria-describedby'?: string; 'aria-label'?: string }) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="oui:flex oui:flex-col oui:gap-1.5">
      {control({
        ...(field.error !== undefined && { 'aria-describedby': id }),
        ...(field.label && { 'aria-label': field.label }),
      })}
      <FormError id={id}>{field.error}</FormError>
    </div>
  );
}

const day = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('-');
function fromDay(value: unknown): Date | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(value)) return undefined;
  const date = new Date(`${value.slice(0, 10)}T00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export const components: Record<string, Definition> = {
  Stack: define({
    description: 'Puts components below each other, or next to each other.',
    props: {
      children,
      direction: {
        kind: 'enum',
        values: ['vertical', 'horizontal'],
        description: 'Default: vertical. Horizontal stacks wrap.',
      },
      gap: { kind: 'enum', values: ['none', 'sm', 'md', 'lg'], description: 'Default: md.' },
      align: {
        kind: 'enum',
        values: ['start', 'center', 'end', 'stretch'],
        description: 'Across the direction.',
      },
      justify: {
        kind: 'enum',
        values: ['start', 'center', 'end', 'between'],
        description: 'Along the direction.',
      },
    },
    Component: ({ props }) => {
      const row = props.direction === 'horizontal';
      const layout = [
        'oui:flex oui:min-w-0',
        row ? 'oui:flex-row oui:flex-wrap' : 'oui:flex-col',
        GAP[props.gap ?? 'md'],
        ALIGN[props.align ?? (row ? 'center' : 'stretch')],
        JUSTIFY[props.justify ?? 'start'],
      ];
      return <div className={layout.join(' ')}>{props.children}</div>;
    },
  }),
  Grid: define({
    description: 'Puts components in columns of the same width. One column on small screens.',
    props: {
      children,
      columns: { kind: 'enum', values: ['2', '3', '4'], description: 'Default: 2.' },
    },
    Component: ({ props }) => (
      <div className={`oui:grid oui:grid-cols-1 oui:gap-4 ${COLUMNS[props.columns ?? '2']}`}>
        {props.children}
      </div>
    ),
  }),
  Card: define({
    description: 'A frame around content that belongs together.',
    props: {
      title: text('The heading.'),
      description: text('A sentence under the heading.'),
      children,
    },
    Component: ({ props }) => (
      <Card>
        {(props.title || props.description) && (
          <CardHeader>
            <div>
              {props.title && <CardTitle>{props.title}</CardTitle>}
              {props.description && <CardDescription>{props.description}</CardDescription>}
            </div>
          </CardHeader>
        )}
        <CardContent>{props.children}</CardContent>
      </Card>
    ),
  }),
  Tabs: define({
    description: 'Shows one of several contents, which the user picks.',
    props: {
      items: {
        kind: 'items',
        required: true,
        description: 'The tabs.',
        fields: {
          label: needed('The name of the tab.'),
          child: { kind: 'child', description: 'The content of the tab.', required: true },
        },
      },
    },
    Component: ({ props }) =>
      props.items.length > 0 && (
        <Tabs
          items={props.items.map((item, index) => ({
            id: String(index),
            label: item.label,
            content: item.child,
          }))}
        />
      ),
  }),
  Accordion: define({
    description: 'Headings that open to show more. For details that few users need.',
    props: {
      items: {
        kind: 'items',
        required: true,
        description: 'The sections.',
        fields: {
          title: needed('The heading.'),
          child: { kind: 'child', description: 'What opens.', required: true },
        },
      },
    },
    Component: ({ props }) => (
      <Accordion
        items={props.items.map((item, index) => ({
          id: String(index),
          title: item.title,
          content: item.child,
        }))}
      />
    ),
  }),
  Divider: define({
    description: 'A line between contents.',
    props: { label: text('Text in the line.') },
    Component: ({ props }) => <Separator {...(props.label && { label: props.label })} />,
  }),

  Heading: define({
    description: 'A heading.',
    props: {
      text: needed('The heading.'),
      level: {
        kind: 'enum',
        values: ['2', '3', '4'],
        description: 'Default: 3. Do not skip levels.',
      },
    },
    Component: ({ props }) => {
      const Tag = TAG[props.level ?? '3'];
      const size = { '2': 'oui:text-xl', '3': 'oui:text-lg', '4': 'oui:text-base' };
      return (
        <Tag
          className={`oui:font-semibold oui:text-[var(--color-fg-base)] ${size[props.level ?? '3']}`}
        >
          {props.text}
        </Tag>
      );
    },
  }),
  Text: define({
    description: 'A paragraph of plain text. Markdown is not supported.',
    props: {
      text: needed('The text.'),
      tone: { kind: 'enum', values: ['default', 'muted'], description: 'Default: default.' },
    },
    Component: ({ props }) => (
      <p
        className={`oui:text-sm oui:break-words oui:whitespace-pre-line ${TONE[props.tone ?? 'default']}`}
      >
        {props.text}
      </p>
    ),
  }),
  Link: define({
    description: 'A link to a web page. The app decides which domains are allowed.',
    props: { text: needed('What the link says.'), url: needed('An https address.') },
    Component: ({ props, field }) =>
      field.isAllowedUrl(props.url) ? (
        <PrimitiveLink href={props.url} external>
          {props.text}
        </PrimitiveLink>
      ) : (
        <span className="oui:text-sm">{props.text}</span>
      ),
  }),
  Badge: define({
    description: 'A word or two about the state of something.',
    props: {
      text: needed('The text.'),
      tone: {
        kind: 'enum',
        values: ['neutral', 'info', 'success', 'warning', 'danger'],
        description: 'Default: neutral.',
      },
    },
    Component: ({ props }) => <Badge variant={props.tone ?? 'neutral'}>{props.text}</Badge>,
  }),
  Alert: define({
    description: 'A message the user must not miss.',
    props: {
      title: text('The heading.'),
      text: needed('The message.'),
      tone: {
        kind: 'enum',
        values: ['info', 'success', 'warning', 'danger'],
        description: 'Default: info.',
      },
    },
    Component: ({ props }) => (
      <Alert variant={props.tone ?? 'info'} {...(props.title && { title: props.title })}>
        {props.text}
      </Alert>
    ),
  }),
  Progress: define({
    description: 'How much of something is done.',
    props: {
      label: needed('What is being done.'),
      value: { kind: 'number', description: 'From 0 to 100.', required: true },
    },
    Component: ({ props }) => (
      <Progress
        label={props.label}
        value={Math.min(100, Math.max(0, props.value ?? 0))}
        showValue
      />
    ),
  }),
  Stat: define({
    description: 'One important number.',
    props: {
      label: needed('What the number is.'),
      value: needed('The number, written for people.'),
      change: { kind: 'number', description: 'The change in percent, such as -4.5.' },
      hint: text('A few words under the number.'),
    },
    Component: ({ props }) => (
      <StatCard
        label={props.label}
        value={props.value}
        {...(props.change !== undefined && { delta: props.change })}
        {...(props.hint && { hint: props.hint })}
      />
    ),
  }),
  Details: define({
    description: 'Names with their values, such as the details of an order.',
    props: {
      items: {
        kind: 'items',
        required: true,
        description: 'The details.',
        fields: { term: needed('The name.'), value: needed('The value.') },
      },
    },
    Component: ({ props }) => (
      <DescriptionList items={props.items.map(({ term, value }) => ({ term, detail: value }))} />
    ),
  }),
  Table: define({
    description: 'A table of up to 200 rows and 20 columns.',
    props: {
      columns: {
        kind: 'items',
        required: true,
        description: 'The columns.',
        fields: {
          key: needed('The field of a row that the column shows.'),
          label: needed('The heading of the column.'),
          align: { kind: 'enum', values: ['start', 'end'], description: 'Use end for numbers.' },
        },
      },
      rows: {
        kind: 'value',
        required: true,
        description: 'A list of objects, usually a path. Write numbers and dates for people.',
      },
    },
    Component: ({ props }) => (
      <Table>
        <TableHeader>
          <TableRow>
            {props.columns.slice(0, 20).map((column, index) => (
              // Columns and rows have no ids, and nothing in them keeps state.
              // eslint-disable-next-line react/no-array-index-key
              <TableHead key={index} className={column.align === 'end' ? 'oui:text-end' : ''}>
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {(Array.isArray(props.rows) ? props.rows.filter(isObject) : [])
            .slice(0, 200)
            .map((row, index) => (
              // eslint-disable-next-line react/no-array-index-key
              <TableRow key={index}>
                {props.columns.slice(0, 20).map((column, at) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <TableCell key={at} className={column.align === 'end' ? 'oui:text-end' : ''}>
                    {asShownText(own(row, column.key))}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>
    ),
  }),
  Steps: define({
    description: 'The steps of a process, and where it is now.',
    props: {
      items: {
        kind: 'items',
        required: true,
        description: 'The steps.',
        fields: { label: needed('The name of the step.'), description: text('A few more words.') },
      },
      current: {
        kind: 'number',
        required: true,
        description: 'The step it is at. The first is 0.',
      },
    },
    Component: ({ props }) => (
      <Stepper
        orientation="vertical"
        current={props.current ?? 0}
        steps={props.items.map((item, index) => ({
          id: String(index),
          label: item.label,
          ...(item.description && { description: item.description }),
        }))}
      />
    ),
  }),
  EmptyState: define({
    description: 'Says that there is nothing to show.',
    props: { title: needed('What is missing.'), description: text('What the user can do.') },
    Component: ({ props }) => (
      <EmptyState
        title={props.title}
        {...(props.description && { description: props.description })}
      />
    ),
  }),

  Button: define({
    description: 'Runs an action. Disabled while one of its checks fails.',
    checkable: true,
    props: {
      text: needed('What happens, such as "Send order".'),
      action: { kind: 'action', description: 'What the button does.', required: true },
      variant: {
        kind: 'enum',
        values: ['primary', 'secondary', 'ghost', 'danger'],
        description: 'Default: secondary. One primary button at most.',
      },
    },
    Component: ({ props, field }) => (
      <>
        <Button
          variant={props.variant ?? 'secondary'}
          disabled={field.error !== undefined || !props.action}
          isLoading={field.isWaiting}
          aria-label={field.label}
          onClick={props.action}
        >
          {props.text}
        </Button>
        <FormError>{field.failure}</FormError>
      </>
    ),
  }),
  TextInput: define({
    description: 'One line of text.',
    checkable: true,
    props: {
      label,
      value: input('string', 'The text.'),
      type: {
        kind: 'enum',
        values: ['text', 'email', 'tel', 'url'],
        description: 'Default: text. Never ask for passwords or card numbers.',
      },
      placeholder: text('An example.'),
      help,
      required,
    },
    Component: ({ props, field }) => (
      <FieldBox props={props} field={field}>
        {(attributes) => (
          <Input
            {...attributes}
            aria-label={field.label}
            type={props.type ?? 'text'}
            value={asText(props.value.value)}
            placeholder={props.placeholder}
            onChange={(event) => props.value.set(event.target.value)}
          />
        )}
      </FieldBox>
    ),
  }),
  TextArea: define({
    description: 'Several lines of text.',
    checkable: true,
    props: {
      label,
      value: input('string', 'The text.'),
      placeholder: text('An example.'),
      help,
      required,
    },
    Component: ({ props, field }) => (
      <FieldBox props={props} field={field}>
        {(attributes) => (
          <Textarea
            {...attributes}
            aria-label={field.label}
            value={asText(props.value.value)}
            placeholder={props.placeholder}
            onChange={(event) => props.value.set(event.target.value)}
          />
        )}
      </FieldBox>
    ),
  }),
  NumberInput: define({
    description: 'A number.',
    checkable: true,
    props: {
      label,
      value: input('number', 'The number.'),
      min: { kind: 'number', description: 'The smallest allowed.' },
      max: { kind: 'number', description: 'The largest allowed.' },
      help,
      required,
    },
    Component: ({ props, field }) => (
      <FieldBox props={props} field={field}>
        {(attributes) => (
          <NumberInput
            id={attributes.id}
            aria-describedby={attributes['aria-describedby']}
            invalid={field.error !== undefined}
            required={props.required}
            {...(field.label && { ariaLabel: field.label })}
            value={asNumber(props.value.value)}
            onChange={props.value.set}
            {...(props.min !== undefined && { min: props.min })}
            {...(props.max !== undefined && { max: props.max })}
          />
        )}
      </FieldBox>
    ),
  }),
  DateInput: define({
    description: 'A day.',
    checkable: true,
    props: { label, value: input('string', 'The day, as 2027-01-31.'), help, required },
    Component: ({ props, field }) => (
      <FieldBox props={props} field={field}>
        {(attributes) => (
          <DatePicker
            id={attributes.id}
            aria-label={field.label ?? props.label}
            aria-describedby={attributes['aria-describedby']}
            invalid={field.error !== undefined}
            value={fromDay(props.value.value)}
            onChange={(date: Date | undefined) => props.value.set(date ? day(date) : null)}
          />
        )}
      </FieldBox>
    ),
  }),
  Select: define({
    description: 'One of many choices, in a menu.',
    checkable: true,
    props: {
      label,
      value: input('string', 'The value of the choice.'),
      options,
      placeholder: text('Shown until the user chooses.'),
      help,
      required,
    },
    Component: ({ props, field }) => (
      <FieldBox props={props} field={field}>
        {(attributes) => (
          <Select
            {...attributes}
            aria-label={field.label}
            value={asText(props.value.value)}
            onChange={(event) => props.value.set(event.target.value)}
          >
            <option value="">{props.placeholder}</option>
            {unique(props.options)
              .filter((option) => option.value !== '')
              .map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
          </Select>
        )}
      </FieldBox>
    ),
  }),
  RadioGroup: define({
    description: 'One of a few choices, all visible.',
    checkable: true,
    props: { label, value: input('string', 'The value of the choice.'), options, help, required },
    Component: ({ props, field }) => {
      const id = useId();
      return (
        <ChoiceBox field={field}>
          {(aria) => (
            <>
              <p id={`${id}-label`} className="oui:text-sm oui:font-medium">
                {props.label}
              </p>
              <RadioGroup
                options={unique(props.options)}
                value={asText(props.value.value)}
                onChange={props.value.set}
                required={props.required}
                invalid={field.error !== undefined}
                {...aria}
                {...(!field.label && { 'aria-labelledby': `${id}-label` })}
                aria-describedby={[props.help && `${id}-help`, aria['aria-describedby']]
                  .filter(Boolean)
                  .join(' ')}
              />
              {props.help && <FormHelperText id={`${id}-help`}>{props.help}</FormHelperText>}
            </>
          )}
        </ChoiceBox>
      );
    },
  }),
  Checkbox: define({
    description: 'Yes or no, such as agreeing to something.',
    checkable: true,
    props: { label, value: input('boolean', 'Whether it is checked.'), help, required },
    Component: ({ props, field }) => (
      <ChoiceBox field={field}>
        {(aria) => (
          <Checkbox
            label={props.label}
            checked={asBoolean(props.value.value)}
            onChange={props.value.set}
            required={props.required}
            invalid={field.error !== undefined}
            {...(props.help && { description: props.help })}
            {...aria}
          />
        )}
      </ChoiceBox>
    ),
  }),
  Switch: define({
    description: 'Turns a setting on or off.',
    checkable: true,
    props: { label, value: input('boolean', 'Whether it is on.'), help },
    Component: ({ props, field }) => (
      <ChoiceBox field={field}>
        {(aria) => (
          <Switch
            label={props.label}
            checked={asBoolean(props.value.value)}
            onChange={props.value.set}
            invalid={field.error !== undefined}
            {...(props.help && { description: props.help })}
            {...aria}
          />
        )}
      </ChoiceBox>
    ),
  }),
};

/** Identifies version 1 of the catalog. A change that breaks agents gets a new one. */
export const A2UI_CATALOG_ID =
  'https://github.com/lucio-chiummo/officina-ui/a2ui/catalogs/v1/catalog.json';

/** The catalog as a JSON Schema document, as `catalog.json` holds it. */
export function catalogDocument() {
  const refs = (group: string, names: string[]) =>
    names.map((name) => ({ $ref: `#/${group}/${name}` }));
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: A2UI_CATALOG_ID,
    protocolVersion: '1.0',
    title: 'Officina UI',
    description: 'Components of Officina UI that agents can use to describe a screen.',
    catalogId: A2UI_CATALOG_ID,
    instructions: [
      'Use one Stack as the root, and Cards only for content that belongs together.',
      'Bind every input to a path, and send those paths in the context of the button that submits them.',
      'Repeat the checks of the inputs on that button, so it stays disabled until they pass.',
      'The functionCall of a button can name a function of your own. The button waits for your agentFunctionResponse but does not show its value: change the screen with updateDataModel or updateComponents.',
      'Write in the language of the user. Say what a button does, not "OK" or "Submit".',
      'Never ask for passwords, card numbers or other secrets.',
    ]
      .map((line) => `- ${line}`)
      .join('\n'),
    components: Object.fromEntries(
      Object.entries(components).map(([name, { description, props, checkable }]) => {
        const schema = propsSchema(props);
        return [
          name,
          {
            type: 'object',
            description,
            ...(checkable && { allOf: [{ $ref: 'common_types.json#/$defs/Checkable' }] }),
            properties: { component: { const: name }, ...schema.properties },
            required: ['component', ...schema.required],
          },
        ];
      }),
    ),
    functions: Object.fromEntries(
      Object.entries(functions).map(
        ([name, { description, returnType, args, requiresUserActivation, allowedCallers }]) => [
          name,
          {
            type: 'object',
            description,
            returnType,
            allowedCallers: allowedCallers ?? 'rendererOnly',
            ...(requiresUserActivation && { requiresUserActivation }),
            properties: {
              '@call': { const: name },
              args: {
                type: 'object',
                properties: Object.fromEntries(
                  Object.entries(args).map(([key, arg]) => [key, propSchema(arg)]),
                ),
                required: Object.keys(args).filter((key) => args[key]?.required),
                additionalProperties: false,
              },
            },
            required: ['@call', 'args'],
          },
        ],
      ),
    ),
    $defs: {
      anyComponent: {
        oneOf: refs('components', Object.keys(components)),
        discriminator: { propertyName: 'component' },
      },
      anyFunction: { oneOf: refs('functions', Object.keys(functions)) },
    },
  };
}

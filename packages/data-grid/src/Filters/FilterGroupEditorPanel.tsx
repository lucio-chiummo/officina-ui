import { Button } from '@officina/ui/button';
import { useMessages, filtersText } from '@officina/ui/internal';
import { Select } from '@officina/ui/select';
import { nanoid } from 'nanoid';

import {
  DEFAULT_OPERATOR,
  isGroup,
  type FilterCondition,
  type FilterCombinator,
  type FilterFieldDef,
  type FilterGroup,
} from '../filters-core';
import { defaultValueForOperator, FilterBuilder } from './FilterBuilder';
import { useFiltersContext } from './FiltersContext';
import { keepFocus } from './keep-focus';

export type FilterGroupEditorProps<TRow = unknown> = {
  fields?: FilterFieldDef<TRow>[];
  maxDepth?: number;
};

const makeCondition = <TRow,>(fields: FilterFieldDef<TRow>[]): FilterCondition | null => {
  const field = fields[0];
  if (!field) return null;
  const op = field.operators?.[0] ?? DEFAULT_OPERATOR[field.type];
  return {
    id: nanoid(),
    field: field.id,
    op,
    value: defaultValueForOperator(op, field),
  };
};

const updateGroupById = (
  group: FilterGroup,
  id: string,
  update: (group: FilterGroup) => FilterGroup,
): FilterGroup => {
  if (group.id === id) return update(group);
  return {
    ...group,
    conditions: group.conditions.map((node) =>
      isGroup(node) ? updateGroupById(node, id, update) : node,
    ),
  };
};

function GroupNode<TRow>({
  group,
  fields,
  depth,
  maxDepth,
  root,
}: {
  group: FilterGroup;
  fields: FilterFieldDef<TRow>[];
  depth: number;
  maxDepth: number;
  root: boolean;
}) {
  const t = useMessages('filters', filtersText);
  const filters = useFiltersContext<TRow>();
  const canNest = depth + 1 < maxDepth;

  const updateGroup = (update: (group: FilterGroup) => FilterGroup) => {
    filters.setState((state) => ({
      root: updateGroupById(state.root, group.id, update),
    }));
  };

  const addCondition = () => {
    const condition = makeCondition(fields);
    if (!condition) return;
    updateGroup((current) => ({
      ...current,
      conditions: [...current.conditions, condition],
    }));
  };

  const addGroup = () => {
    const condition = makeCondition(fields);
    const nested: FilterGroup = {
      id: nanoid(),
      combinator: group.combinator === 'AND' ? 'OR' : 'AND',
      conditions: condition ? [condition] : [],
    };
    updateGroup((current) => ({
      ...current,
      conditions: [...current.conditions, nested],
    }));
  };

  return (
    <div
      className={
        root
          ? 'oui:space-y-3'
          : 'oui:space-y-3 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)] oui:p-3'
      }
    >
      <div className="oui:flex oui:flex-wrap oui:items-center oui:gap-2">
        <Select
          value={group.combinator}
          onChange={(event) =>
            updateGroup((current) => ({
              ...current,
              combinator: event.target.value as FilterCombinator,
            }))
          }
          aria-label={root ? t.rootCombinator : t.groupCombinator}
          className="oui:h-8 oui:w-24 oui:text-xs"
        >
          <option value="AND">{t.andOperator}</option>
          <option value="OR">{t.orOperator}</option>
        </Select>
        <Button variant="secondary" size="xs" onClick={addCondition} disabled={fields.length === 0}>
          {t.addRule}
        </Button>
        {canNest ? (
          <Button variant="ghost" size="xs" onClick={addGroup} disabled={fields.length === 0}>
            {t.addGroup}
          </Button>
        ) : null}
        {!root ? (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              keepFocus();
              filters.removeCondition(group.id);
            }}
          >
            {t.removeGroup}
          </Button>
        ) : null}
      </div>

      {group.conditions.length === 0 ? (
        <p className="oui:rounded-md oui:border oui:border-dashed oui:border-[var(--color-border)] oui:px-3 oui:py-4 oui:text-sm oui:text-[var(--color-fg-subtle)]">
          {t.noRules}
        </p>
      ) : (
        <div className="oui:space-y-2">
          {group.conditions.map((node) =>
            isGroup(node) ? (
              <GroupNode
                key={node.id}
                group={node}
                fields={fields}
                depth={depth + 1}
                maxDepth={maxDepth}
                root={false}
              />
            ) : (
              <FilterBuilder
                key={node.id}
                condition={node}
                fields={fields}
                onChange={filters.updateCondition}
                onRemove={filters.removeCondition}
              />
            ),
          )}
        </div>
      )}
    </div>
  );
}

export function FilterGroupEditorPanel<TRow = unknown>({
  fields,
  maxDepth = 2,
}: FilterGroupEditorProps<TRow>) {
  const filters = useFiltersContext<TRow>();
  const actualFields = fields ?? filters.fields;

  return (
    <GroupNode
      group={filters.state.root}
      fields={actualFields}
      depth={0}
      maxDepth={maxDepth}
      root
    />
  );
}

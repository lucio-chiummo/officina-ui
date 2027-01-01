export const STATUSES = ['stable', 'beta', 'experimental'] as const;

export type Status = (typeof STATUSES)[number];

/** What each label promises, in one line. The Support page has the details. */
export const STATUS_SUMMARY: Record<Status, string> = {
  stable: 'Part of the enterprise core: changes only as the support policy allows',
  beta: 'Works and is tested, but may change in a minor version',
  experimental: 'May change or be removed in a minor version',
};

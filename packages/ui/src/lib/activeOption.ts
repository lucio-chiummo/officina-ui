/**
 * How the option that the arrow keys point at looks, while focus stays in the field. The line is
 * what people see: the gray alone has a contrast of 1.1:1, and WCAG 1.4.11 asks for 3:1. It is an
 * outline, not a ring, because contrast themes drop shadows.
 */
export const activeOptionClass =
  'oui:bg-[var(--color-bg-muted)] oui:outline-1 oui:-outline-offset-1 oui:outline-[var(--color-accent)]';

# The enterprise core (plan item 2.1)

Proposed and approved on 1 January 2027. The label of each component is the `status`
line in its docs page; to change one, edit that line and run `pnpm agent:generate`.

The plan guarantees about 60 components at enterprise level and labels the rest.
The label decides what Phases 2 and 3 test: keyboard and visual tests in a real
browser (2.3), screen reader passes (2.4) and the conformance report (2.8) cover
the stable set only.

## How I chose

A component is in the core if most business applications need it (forms,
navigation, overlays, feedback, tables), its accessibility pattern is well known
(WAI-ARIA Authoring Practices has it), and it works in the library today without
known accessibility bugs (the axe scan in #39/#40 passes).

Charts stay beta for now. They draw on a canvas, which screen readers cannot read,
so each needs a data table or summary alternative before it can carry the
guarantee.

## Stable (60)

| Group          | Components                                                                                                                                                                                                                                          |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Forms (22)     | Form, Field, Fieldset, Input, InputGroup, Textarea, NumberInput, CurrencyInput, PasswordInput, SearchInput, Checkbox, CheckboxGroup, Switch, RadioGroup, Select, MultiSelect, Combobox, DatePicker, DateRangePicker, TimePicker, FileUpload, Slider |
| Actions (6)    | Button, ButtonGroup, IconButton, ToggleGroup, ActionMenu, CopyButton                                                                                                                                                                                |
| Navigation (8) | Accordion, Breadcrumb, Tabs, Menu, Dropdown, Pagination, Stepper, CommandPalette                                                                                                                                                                    |
| Overlays (5)   | Modal, Drawer, Popover, Tooltip, ConfirmDialog                                                                                                                                                                                                      |
| Feedback (10)  | Alert, Banner, InlineNotice, EmptyState, Skeleton, Spinner, Progress, Badge, Tag, StatusLabel                                                                                                                                                       |
| Data (6)       | Avatar, Card, DescriptionList, List, Table, DataTable                                                                                                                                                                                               |
| Layout (3)     | Stack, Grid, Separator                                                                                                                                                                                                                              |

`OfficinaProvider` and the `toast` function come with the core, as infrastructure.

## Experimental (16)

Decorative, or with interaction patterns that have no accessible standard yet:
AnimatedList, BorderBeam, Confetti, GradientText, Marquee, MotionPreset, Ripple,
SpotlightCard, Tilt, KanbanBoard, OrgChart, SignaturePad, SpeedDial, Window,
Megamenu, OnboardingTour.

## Beta (everything else, about 135)

Works and is tested, but without the guarantee: it may change in a minor version,
and it is not in the conformance report. Charts, the data grid and filters,
editors, media and the remaining inputs are here.

## How the labels show

- A `status` field in each docs page's front matter, shown as a badge under the
  title, and a filter on the components index.
- The same status in the agent data, so `@officina/mcp` ranks stable components
  first and warns when code uses an experimental one.
- The support page says what each label promises.

## Open questions

1. Is 60 the right size, and are these the right 60? The most likely additions
   are `Chart` (with a data-table fallback) and `DataGrid`.
2. Should experimental components move to a separate package later, as the heavy
   ones did in 0.4?

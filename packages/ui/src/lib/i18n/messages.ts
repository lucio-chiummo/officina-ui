/**
 * Every piece of text the components show or announce by themselves. Pass a
 * translation of any part of it to `OfficinaProvider`. A prop on a component,
 * such as `placeholder`, still wins over these.
 */
import { createElement, Fragment, type ReactNode } from 'react';

export const commonText = {
  cancel: 'Cancel',
  clear: 'Clear',
  clearAll: 'Clear all',
  close: 'Close',
  copied: 'Copied',
  copy: 'Copy',
  customColor: 'Custom color',
  collapse: 'Collapse',
  dismiss: 'Dismiss',
  expand: 'Expand',
  loading: 'Loading…',
  moreActions: 'More actions',
  next: 'Next',
  noResults: 'No results',
  options: 'Options',
  /** Position in a table with several pages. */
  pageOf: (page: number, total: number) => `Page ${page} of ${total}`,
  previous: 'Previous',
  remove: 'Remove',
  /** Label of a button that removes one named thing, such as a tag. */
  removeItem: (name: string) => `Remove ${name}`,
  retry: 'Retry',
  search: 'Search',
  searchPlaceholder: 'Search…',
  select: 'Select…',
};

export const actionMenuText = { label: 'Actions' };

export const aiPromptText = {
  label: 'AI prompt',
  placeholder: 'Ask anything…',
  generating: 'Generating…',
  hint: 'Cmd/Ctrl + Enter to send',
  send: 'Send prompt',
  stop: 'Stop generating',
};

export const barcodeText = { label: (value: string) => `Barcode ${value}` };

export const bottomNavigationText = { label: 'Bottom navigation' };

export const breadcrumbText = { label: 'Breadcrumb' };

/** Labels of `Calendar` and `Scheduler`, in react-big-calendar's `messages` shape. */
export const calendarText = {
  today: 'Today',
  previous: 'Back',
  next: 'Next',
  month: 'Month',
  week: 'Week',
  work_week: 'Work week',
  day: 'Day',
  agenda: 'Agenda',
  date: 'Date',
  time: 'Time',
  event: 'Event',
  allDay: 'All day',
  yesterday: 'Yesterday',
  tomorrow: 'Tomorrow',
  noEventsInRange: 'There are no events in this range.',
  showMore: (count: number) => `+${count} more`,
};

export const carouselText = {
  previous: 'Previous slide',
  next: 'Next slide',
  goTo: (slide: number) => `Go to slide ${slide}`,
};

export const chatText = {
  empty: 'No messages yet.',
  input: 'Message input',
  placeholder: 'Type a message…',
  send: 'Send message',
};

export const codeEditorText = { label: 'Code editor' };

export const colorPickerText = {
  current: (value: string) => `Color: ${value}`,
  hex: 'Hex value',
  pick: (color: string) => `Select ${color}`,
};

export const comboboxText = { toggle: 'Toggle', clearSelection: 'Clear selection' };

export const commandPaletteText = {
  label: 'Command palette',
  placeholder: 'Search commands',
  empty: 'No matching commands',
  /** Headings of the sections an action can be in. */
  actions: 'Actions',
  navigation: 'Navigation',
  recent: 'Recent',
};

export const confirmDialogText = {
  confirm: 'Confirm',
  /** Around the word to type, which comes formatted as code. */
  typeToConfirm: (word: ReactNode): ReactNode =>
    createElement(Fragment, null, 'Type ', word, ' to confirm'),
};

export const countdownText = { done: 'Done' };

export const dataTableText = {
  empty: 'No results',
  selectAll: 'Select all rows',
  selectRow: 'Select row',
};

export const datePickerText = { placeholder: 'Select a date', rangePlaceholder: 'Select dates' };

export const dateTimeRangeText = { start: 'Start time', end: 'End time' };

export const diffViewerText = { before: 'Before', after: 'After' };

export const editorText = {
  label: 'Rich text editor',
  linkPrompt: 'Link URL',
  bold: 'Bold',
  italic: 'Italic',
  bulletList: 'Bullet list',
  numberedList: 'Numbered list',
  quote: 'Quote',
  link: 'Link',
};

export const errorStateText = { title: 'Something went wrong' };

export const fileUploadText = {
  label: 'File upload area',
  prompt: 'Click or drag files to upload',
  drop: 'Drop files here...',
  uploaded: 'Uploaded',
  failed: 'Failed',
};

export const filtersText = {
  addFilter: 'Add filter',
  addFilterField: 'Add filter field',
  advanced: 'Advanced',
  andOperator: 'AND',
  orOperator: 'OR',
  rootCombinator: 'Root filter combinator',
  serverMode: 'Server query mode',
  clientMode: 'Client row mode',
  groupCombinator: 'Group filter combinator',
  addRule: 'Add rule',
  addGroup: 'Add group',
  addValues: 'Add values',
  any: 'Any',
  apply: 'Apply',
  chooseField: 'Choose a field to start',
  columns: 'Columns',
  field: 'Field',
  filters: 'Filters',
  no: 'No',
  noFields: 'No filter fields',
  noOptions: 'No options',
  noRules: 'No rules in this group',
  noValue: 'No value',
  operator: 'Operator',
  /** Filter operators, by their id. */
  operators: {
    eq: 'is',
    neq: 'is not',
    contains: 'contains',
    notContains: 'does not contain',
    startsWith: 'starts with',
    endsWith: 'ends with',
    in: 'is any of',
    notIn: 'is none of',
    gt: 'greater than',
    gte: 'greater or equal',
    lt: 'less than',
    lte: 'less or equal',
    between: 'between',
    before: 'before',
    after: 'after',
    relative: 'within',
    is: 'is',
    isEmpty: 'is empty',
    isNotEmpty: 'is not empty',
  } as Record<string, string>,
  /** Periods for "within" date filters, by their id. */
  relative: {
    today: 'Today',
    '7d': '7 days',
    '30d': '30 days',
    '90d': '90 days',
    '1y': '1 year',
  } as Record<string, string>,
  rangeFrom: (field: string) => `${field} from`,
  rangeTo: (field: string) => `${field} to`,
  removeFilter: (field: string) => `Remove filter: ${field}`,
  removeGroup: 'Remove group',
  value: 'Value',
  valueOf: (field: string) => `${field} value`,
  yes: 'Yes',
};

export const ganttText = { empty: 'No tasks' };

export const gaugeText = { label: 'Gauge' };

export const imageCropperText = { crop: 'Crop' };

export const imagePreviewText = { remove: 'Remove image' };

export const mapText = { label: 'Map' };

export const mentionInputText = { empty: 'No matches' };

export const modalText = { close: 'Close modal' };

export const multiSelectText = { selectAll: 'Select all' };

export const notificationCenterText = {
  title: 'Notifications',
  markAllRead: 'Mark all read',
  seeAll: 'See all notifications',
  seeAllCount: (count: number) => `See all ${count} notifications`,
};

export const numberInputText = { increment: 'Increment', decrement: 'Decrement' };

export const paginationText = { label: 'Pagination', previous: 'Previous page', next: 'Next page' };

export const passwordInputText = { show: 'Show password', hide: 'Hide password' };

export const pinInputText = { label: 'Security code' };

export const progressText = { label: 'Progress' };

export const progressBarText = { loading: 'Page loading' };

export const qrCodeText = { label: 'QR code' };

export const ratingText = { label: 'Rating' };

export const savedViewsText = {
  label: 'Saved views',
  pinned: 'Pinned filter views',
  save: 'Save',
  saveAs: 'Save as...',
  update: 'Update view',
  share: 'Share view',
  pin: 'Pin view',
  unpin: 'Unpin view',
  defaultName: (n: number) => `View ${n}`,
};

export const scrollSpyText = { label: 'Page sections' };

export const sliderText = {
  thumb: 'Slider thumb',
  thumbOf: (label: string, thumb: number) => `${label} thumb ${thumb}`,
  minimum: 'Range minimum',
  maximum: 'Range maximum',
  minimumOf: (label: string) => `${label} minimum`,
  maximumOf: (label: string) => `${label} maximum`,
};

export const sparklineText = { label: 'Trend' };

export const sortableListText = { handle: 'Drag to reorder' };

export const speedDialText = { open: 'Open actions' };

export const spotlightText = { close: 'Close search' };

export const swatchPickerText = { label: 'Color' };

export const timePickerText = {
  label: 'Time',
  hours: 'Hours',
  minutes: 'Minutes',
  seconds: 'Seconds',
};

export const transferListText = {
  available: 'Available',
  selected: 'Selected',
  moveRight: 'Move selected right',
  moveLeft: 'Move selected left',
};

export const treeListText = { empty: 'No data', expand: 'Expand row', collapse: 'Collapse row' };

export const windowText = {
  label: 'Window',
  close: 'Close window',
  maximize: 'Maximize window',
  restore: 'Restore window',
};

export const wizardText = { next: 'Next', back: 'Back', finish: 'Finish' };

/** All the English text, by group. */
export const en = {
  common: commonText,
  actionMenu: actionMenuText,
  aiPrompt: aiPromptText,
  barcode: barcodeText,
  bottomNavigation: bottomNavigationText,
  breadcrumb: breadcrumbText,
  calendar: calendarText,
  carousel: carouselText,
  chat: chatText,
  codeEditor: codeEditorText,
  colorPicker: colorPickerText,
  combobox: comboboxText,
  commandPalette: commandPaletteText,
  confirmDialog: confirmDialogText,
  countdown: countdownText,
  dataTable: dataTableText,
  datePicker: datePickerText,
  dateTimeRange: dateTimeRangeText,
  diffViewer: diffViewerText,
  editor: editorText,
  errorState: errorStateText,
  fileUpload: fileUploadText,
  filters: filtersText,
  gantt: ganttText,
  gauge: gaugeText,
  imageCropper: imageCropperText,
  imagePreview: imagePreviewText,
  map: mapText,
  mentionInput: mentionInputText,
  modal: modalText,
  multiSelect: multiSelectText,
  notificationCenter: notificationCenterText,
  numberInput: numberInputText,
  pagination: paginationText,
  passwordInput: passwordInputText,
  pinInput: pinInputText,
  progress: progressText,
  progressBar: progressBarText,
  qrCode: qrCodeText,
  rating: ratingText,
  savedViews: savedViewsText,
  scrollSpy: scrollSpyText,
  slider: sliderText,
  sortableList: sortableListText,
  sparkline: sparklineText,
  speedDial: speedDialText,
  spotlight: spotlightText,
  swatchPicker: swatchPickerText,
  timePicker: timePickerText,
  transferList: transferListText,
  treeList: treeListText,
  window: windowText,
  wizard: wizardText,
};

export type OfficinaMessages = typeof en;

/** Any part of the messages: what is left out stays in English. */
export type PartialMessages = {
  [Group in keyof OfficinaMessages]?: Partial<OfficinaMessages[Group]>;
};

/** One set of overrides from several, the later ones winning, group by group. */
export function mergeMessages(...layers: (PartialMessages | undefined)[]): PartialMessages {
  const merged: Record<string, object> = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [group, values] of Object.entries(layer)) {
      if (values) merged[group] = { ...merged[group], ...values };
    }
  }
  return merged;
}

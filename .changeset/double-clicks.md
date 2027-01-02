---
'@officina/ui': patch
'@officina/data-grid': patch
---

- A double click on the confirm button of `ConfirmDialog`, or on an item of `Dropdown`, `Menu`, `SplitButton` and `ActionMenu`, runs the action once. It ran twice, because both stay under the pointer while they fade out.
- `SavedViews` with a `storage` no longer replaces the stored views when someone saves before they are loaded: its button waits for them. It shows a toast when loading, saving or copying the link fails.
- `SavedViews` with a `storageKey` no longer crashes when the browser blocks storage.
- `ExportToolbar` says when an Excel or PDF file could not be made, such as when its code does not load.

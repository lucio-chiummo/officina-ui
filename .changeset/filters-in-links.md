---
'@officina/data-grid': patch
---

- A broken filter link no longer crashes the page: all rows show.
- Groups of filters keep their logic up to 10 levels deep. Before, the third level was flattened, so `FilterGroupEditor` with `maxDepth={3}` showed the wrong rows.
- Filters match cells that hold a list, such as tags: "is any of" finds rows with one of the values, and "is none of" those without.

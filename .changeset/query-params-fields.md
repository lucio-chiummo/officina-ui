---
'@officina/data-grid': patch
'@officina/mcp': patch
---

Security: `toQueryParams` leaves out conditions on fields that are not in `fields`,
or with an operator the field does not allow. It put any field name into the query,
so a crafted filter link could add conditions of its own. `DataTable`, `DataGrid`
and `useFilters` already checked this. The MCP server escapes backslashes in its
tables.

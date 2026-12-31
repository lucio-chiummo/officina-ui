---
'@officina/ui': patch
---

Stop installing `@hookform/resolvers`, which the library never used. If your app
imports it, add it to your own dependencies; version 5 or later works with Zod 4.

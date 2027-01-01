---
'@officina/ui': minor
'@officina/charts': minor
'@officina/data-grid': minor
'@officina/editor': minor
'@officina/media': minor
'@officina/scheduler': minor
---

New `OfficinaProvider` (`@officina/ui/officina-provider`) sets the language of
every component, in every package, in one place:

- `messages` translates the text components show or announce by themselves,
  about 200 pieces, such as "Next page" or "No results". What you leave out stays
  in English, and props such as `placeholder` still win.
- `locale` sets number, currency and time formats; `dateLocale` the date-fns
  locale of date pickers and calendars.
- `nonce` goes on the `<style>` tags `Editor` and `CodeEditor` insert, so they
  work under a strict content security policy.

`englishMessages` lists every piece of text, as a starting point for a
translation. The filter operators and date periods of the data grid filters are
translatable too.

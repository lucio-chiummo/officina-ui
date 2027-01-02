---
'@officina/charts': patch
'@officina/editor': patch
---

Charts drop a series, legend, volume or zoom slider that is taken away, where they kept drawing it.
`WaterfallChart` draws the steps after a `total` from that total, where they started again from zero,
and steps that cross zero in the right place; its tooltip shows the signed value,
and `decrease` goes down without a minus sign. `ScatterChart` shows the name of a point, keeps the
size of points in the same place, and no longer puts axis labels into the tooltip as HTML.
`HeatmapChart` tells negative values apart. Tooltips stay inside the chart, and charts do not animate
for people who ask for less motion.

The link button of `Editor` shows the address of the link at the cursor, and removes the link when
the address is emptied.

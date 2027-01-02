---
'@officina/ui': patch
'@officina/editor': patch
'@officina/media': patch
---

- `Editor`: a link to `example.com` leads there, not to a page of your own site, and an email address opens a new message. With nothing selected, the button adds the address as text.
- `ImageLightbox` stays on its slide when the page around it renders again.
- `FileUpload` with a `name`: the form gets dropped files too, so a `required` field accepts them, and no files that were rejected.
- `NotificationCenter` puts a notification with an unreadable date last, without a time. Before, it showed "NaN" and could mix up the order.

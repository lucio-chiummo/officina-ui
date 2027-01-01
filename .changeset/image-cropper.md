---
'@officina/media': minor
---

`ImageCropper` now crops. It used to pass the original image to `onCrop`, whatever
the user selected. The result has the image's full resolution, and the first
selection has the shape `aspect` asks for. New props: `outputType` for JPEG or WebP
instead of PNG, and `onError` for images that cannot be read, which used to fail
silently.

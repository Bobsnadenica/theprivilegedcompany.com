# Storyleaf

Storyleaf is a static, English and Bulgarian book maker. Run a static HTTP server from the repository root and visit `/dev/storyleaf/?lang=en` or `/dev/storyleaf/?lang=bg`. The app uses relative paths and existing site fonts in `assets/fonts/`. It requires no server application, accounts, API credentials or runtime build step.

- **The Lost Howl** is an original forest adventure inspired by Little Red Riding Hood.
- **Escape from Planet Monday** is an original workplace satire.
- Each book contains a front cover and twelve story pages. In the reader, use the buttons, left and right arrow keys, a horizontal swipe or the page selector.
- Drafts are separate for the two books. Changing languages keeps the current draft. Book and page links contain no name or image data. Save a copy before reloading the tab.

## How personalization works

The browser accepts JPEG, PNG and WebP files up to 20 MiB and 50 megapixels. The file stays local. A temporary object URL is revoked after decoding. The image is resized to at most 1500 pixels on its long side. A dedicated worker locates faces and estimates eye and jaw positions. It terminates after this step. It does not identify a person. With several faces the largest is selected first. A manual crop is available when detection fails.

The cover and every scene have their own calibrated position, scale and tilt. The same feathered photographic crop is tinted to match the art and applied to each guide. This leaves the original hair, costume and scenery in place and retains the expression in the uploaded photo. A well-lit, forward-facing portrait works best. The image and name stay in memory until cleared or the page is reloaded. No browser storage, remote photo service, tracking or public gallery is used.

The PDF is created in the browser on demand with embedded artwork and a subset of Lora for searchable body text. The downloaded PDF contains the chosen face and name. The original source image and its metadata are not attached.

## Artwork and software

All illustrations were generated specifically for these books. The cover sources were converted to 1024 × 1536 WebP. The four interior sheets are 1536 × 1024 WebP with six hand-mapped 512-pixel cells per sheet. The renderer trims six pixels at each cell edge. Source generation IDs are listed here for future edits.

| Art | Source |
| --- | --- |
| howl | b4f4e38e-8c47-4ab9-9f1d-f750938e34ab |
| howl-a | d33b1c9f-355b-455e-b76a-76b788e017b2 |
| howl-b | 2615f6de-eaea-4e88-bd8e-c846417c5c40 |
| monday | 3e9d1c43-7e73-4a63-b5f5-13665e1f1bbd |
| monday-a | 5be289b9-7665-480c-835e-84dd046d6073 |
| monday-b | 513d47a4-d7c2-4e41-ad9c-f0981de0ebbc |
| endpaper | 10c88931-7420-4260-bb7f-8a4b14360b2a |

The social preview is a 1200 × 630 JPEG of the unpersonalized shelf with navigation and actions hidden. Do not use a reader's photo when regenerating it.

- Lora and Lora Italic from Google Fonts, SIL OFL. The shared site fonts are Fraunces and Manrope.
- The local ES module from `@vladmandic/face-api@1.7.15` includes TensorFlow.js. Only the tiny detector and 68-point landmark weights are distributed. The detector loads only after the user selects a photo.
- `vendor/pdf.js` bundles `pdf-lib@1.17.1` and `@pdf-lib/fontkit@1.1.1` with esbuild 0.28.2, using `--bundle --platform=browser --minify --format=esm --legal-comments=linked`. The entry exports PDFDocument and rgb from pdf-lib and re-exports fontkit's default as fontkit. It is loaded only during export.
- Third-party notices are next to the corresponding files in `vendor/` and `assets/fonts/`.

## Release checks

Run from the repository root.

```sh
node --test dev/scripts/test-storyleaf.mjs dev/scripts/test-hub.mjs
node dev/scripts/check-local-references.mjs
node dev/scripts/check-repo-guardrails.mjs
git diff --check
```

Check both languages, mobile and desktop. Test one face, a group, an image with no face and a malformed file. Check adjustment, replacement, removal, keyboard navigation, swiping, reload and a PDF with the selected name and face. Inspect all 13 PDF pages. Ensure only static resources are requested and no personal data leaves the tab. Keep test portraits and personalized PDFs outside the repository.

# Scroll Save for Firefox

A small Firefox extension that remembers the scroll position for each page and restores it when you come back.

## PDF Viewing

The built-in PDF viewer uses PDF.js plus OPFS storage to make local PDFs openable and bookmarkable.

```mermaid
flowchart TD
	A[User opens extension: viewer.html] --> B{Does URL have ?id=... ?}
	B -- Yes --> C[Load from OPFS]
	B -- No --> D[Show File Picker Input]
	D --> E[User selects local PDF]
	E --> F[Write binary bytes to OPFS storage]
	F --> G[Rewrite URL to include ?id=filename.pdf]
	G --> H[Hide File Picker UI]
	C --> I[PDF.js renders the file]
	H --> I
	I --> J[Execute Scroll-Saver Logic]
	J --> K[On Load: fetch last saved scrollTop from browser.storage.local]
	J --> L[On Scroll: debounce and continuously save current position]
```

In practice:

- Opening `pdfjs/web/viewer.html` without an `?id=` parameter shows the file picker overlay.
- Selecting a local PDF writes the file into OPFS, updates the URL to `?id=<filename>.pdf`, and hides the picker.
- Opening the same viewer URL later loads the PDF back out of OPFS.
- Scroll position is saved separately in `browser.storage.local` and restored when the PDF loads again.

## What it does

- Disabled by default.
- Lets you enable scroll saving for individual pages from the extension popup.
- Saves scroll position automatically as you move around a page when that page is enabled.
- Restores the saved position when the page loads again.
- Stores positions by page URL path and query string.

## Load it in Firefox

1. Open Firefox and go to `about:debugging`.
2. Click `This Firefox`.
3. Click `Load Temporary Add-on...`.
4. Select `manifest.json` from this folder.

## Notes

- This is a minimal starter extension.
- It can be turned on and off per page with the popup checkbox.

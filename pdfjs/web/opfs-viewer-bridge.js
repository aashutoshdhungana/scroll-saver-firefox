// pdfjs/web/opfs-viewer-bridge.js

document.addEventListener("webviewerloaded", async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const pdfId = urlParams.get("id"); // e.g., ?id=my_book.pdf

  const overlay = document.getElementById("opfs-loader-overlay");
  const filePicker = document.getElementById("opfs-file-picker");
  const container = document.getElementById("viewerContainer");

  if (pdfId) {
    // SCENARIO A: User opened a bookmarked/redirected URL with an ID
    overlay.style.display = "none"; // Hide the picker
    await loadAndDisplayPdf(pdfId);
  } else {
    // SCENARIO B: Clean slate, wait for user to select a file
    overlay.style.display = "flex";

    filePicker.addEventListener("change", async (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const encodedFileName = encodeURIComponent(file.name);

      const reader = new FileReader();
      reader.onload = async (e) => {
        const arrayBuffer = e.target.result;

        // 1. Write file to OPFS
        await saveToOPFS(file.name, arrayBuffer);

        // 2. Secretly update the URL bar without a hard page reload
        // This makes the current page instantly bookmarkable!
        const newUrl = `${window.location.pathname}?id=${encodedFileName}`;
        window.history.replaceState({ path: newUrl }, "", newUrl);

        // 3. Hide the overlay and open the PDF
        overlay.style.display = "none";
        PDFViewerApplication.open({ data: new Uint8Array(arrayBuffer) });

        // 4. Initialize scroll listeners for this new file
        initScrollTracking(encodedFileName);
      };
      reader.readAsArrayBuffer(file);
    });
  }

  // --- OPFS Operations ---
  async function saveToOPFS(id, buffer) {
    const root = await navigator.storage.getDirectory();
    const fileHandle = await root.getFileHandle(id, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(buffer);
    await writable.close();
  }

  async function loadAndDisplayPdf(id) {
    try {
      const root = await navigator.storage.getDirectory();
      const fileHandle = await root.getFileHandle(id);
      const file = await fileHandle.getFile();
      const arrayBuffer = await file.arrayBuffer();

      // Load into PDF.js core engine
      PDFViewerApplication.open({ data: new Uint8Array(arrayBuffer) });

      // Setup scroll tracking & restore position
      initScrollTracking(id);
    } catch (err) {
      console.error("Error loading file from OPFS storage:", err);
      alert(
        "Could not load bookmarked PDF. The file may have been cleared by the system browser cache.",
      );
      overlay.style.display = "flex"; // Fallback to upload layout
    }
  }

  // --- Scroll Tracking Logic ---
  function initScrollTracking(id) {
    // Restore Position
    document.addEventListener(
      "pagesinit",
      () => {
        browser.storage.local.get(id).then((result) => {
          if (result[id]) {
            setTimeout(() => {
              container.scrollTop = result[id];
            }, 200); // Small delay to let pages draw
          }
        });
      },
      { once: true },
    );

    // Save Position (Debounced)
    let saveTimeout;
    container.addEventListener("scroll", () => {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        browser.storage.local.set({ [id]: container.scrollTop });
      }, 250);
    });
  }
});

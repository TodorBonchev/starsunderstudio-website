"use strict";

// Leave the posters as direct MP4 links on older browsers. Only the selected
// edit should load, and rotating a phone mid-film should preserve playback.
function initPlayer() {
  const dialog = document.querySelector("#player");
  if (!dialog.showModal) return;

  const video = dialog.querySelector("video");
  const fallback = dialog.querySelector("p");
  const title = dialog.querySelector("h2");

  for (const link of document.querySelectorAll("a.screen")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();

      const { portrait, mobile, captions } = link.dataset;
      const vertical = portrait && matchMedia("(orientation: portrait)").matches;
      const compact = mobile && matchMedia("(max-width: 760px)").matches;
      const source = vertical ? portrait : compact ? mobile : link.href;
      const poster = link.querySelector("img");
      const ratio = poster.getAttribute("width") + " / " + poster.getAttribute("height");
      dialog.style.setProperty("--ratio", vertical ? "9 / 16" : ratio);
      title.textContent = link.dataset.title;
      fallback.hidden = true;
      fallback.querySelector("a").href = source;
      video.replaceChildren();
      if (captions) {
        const track = document.createElement("track");
        track.kind = "captions";
        track.label = "English";
        track.srclang = "en";
        track.src = captions;
        video.append(track);
      }
      video.src = source;
      dialog.showModal();
      // Native controls still work if the browser requires a second tap.
      video.play().catch(() => {
        if (dialog.open && video.error) fallback.hidden = false;
      });
    });
  }

  video.addEventListener("error", () => {
    if (dialog.open) fallback.hidden = false;
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    video.pause();
    video.removeAttribute("src");
    video.replaceChildren();
    video.load();
  });
}

initPlayer();

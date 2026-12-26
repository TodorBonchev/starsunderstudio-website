// The studio and game sites publish independent copies of this small, native UI.
"use strict";
function mastNavigation() {
    const mast = document.querySelector(".mast");
    const toggle = mast.querySelector(".nav-switch");
    const nav = mast.querySelector("nav");
    const links = Array.from(nav.querySelectorAll("a"));
    const setOpen = open => {
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    };
    toggle.hidden = false;
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("click", event => {
        if (!toggle.contains(event.target)) setOpen(false);
    });
    document.addEventListener("focusin", event => {
        if (!nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
            setOpen(false);
            toggle.focus();
        }
    });
    const wide = matchMedia("(min-width:821px)");
    if (wide.addEventListener) wide.addEventListener("change", () => setOpen(false));
    const sections = links.map(link => document.querySelector(link.hash));
    let pending = false;
    let selected = -1;
    function mark() {
        pending = false;
        const line = Math.max(90, innerHeight * .3);
        const active = sections.findIndex(section => {
            const rect = section.getBoundingClientRect();
            return rect.top <= line && rect.bottom > line;
        });
        if (selected === active) return;
        if (selected >= 0) links[selected].removeAttribute("aria-current");
        if (active >= 0) links[active].setAttribute("aria-current", "location");
        selected = active;
    }
    function queue() {
        if (!pending) requestAnimationFrame(mark);
        pending = true;
    }
    window.addEventListener("scroll", queue, {passive:true});
    window.addEventListener("resize", queue);
    queue();
}

function storyChapters() {
    const story = document.querySelector(".prologue");
    const tabs = story.querySelector(".chapters-nav");
    const buttons = Array.from(tabs.querySelectorAll("button"));
    const images = story.querySelectorAll(".story-screen img");
    // Load the other two stills only once the first one approaches the page.
    // Switching passages then never waits on the hidden images' lazy loader.
    function prepareStills() {
        for (const image of images) image.loading = "eager";
    }
    if (images[0].complete) prepareStills();
    else images[0].addEventListener("load", prepareStills, {once:true});
    const forward = story.querySelector(".story-forward button");
    const destination = story.querySelector(".story-forward a");
    let active = 0;
    function select(index) {
        active = (index + buttons.length) % buttons.length;
        buttons.forEach((button, i) => {
            const selected = i === active;
            const passage = document.getElementById(button.getAttribute("aria-controls"));
            button.setAttribute("aria-selected", String(selected));
            button.tabIndex = selected ? 0 : -1;
            passage.setAttribute("role", "tabpanel");
            passage.setAttribute("aria-labelledby", button.id);
            passage.setAttribute("aria-hidden", String(!selected));
            passage.tabIndex = selected ? 0 : -1;
            images[i].hidden = !selected;
        });
        forward.hidden = active === buttons.length - 1;
        destination.hidden = !forward.hidden;
    }
    tabs.hidden = false;
    buttons.forEach((button, i) => {
        button.addEventListener("click", () => select(i));
        button.addEventListener("keydown", event => {
            const index = { ArrowRight:i+1, ArrowLeft:i-1, Home:0, End:buttons.length-1 }[event.key];
            if (index === undefined) return;
            event.preventDefault();
            select(index);
            buttons[active].focus();
        });
    });
    forward.addEventListener("click", () => {
        select(active + 1);
        buttons[active].focus({preventScroll:true});
    });
    select(0);
}

// Reveal the original art once, without hiding content if scripts are blocked.
function cueScenes() {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cue = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("entered");
            cue.unobserve(entry.target);
        }
    }, {threshold:.08});
    document.querySelectorAll(".arenas, .flight-gallery, .story-frame, .ship-panel, .campaign-visual, .channels").forEach(scene => cue.observe(scene));
}

function movieTheater() {
    const dialog = document.getElementById("film-player");
    if (!dialog || !dialog.showModal) return; // Real MP4 links remain usable.
    const video = dialog.querySelector("video");
    const title = dialog.querySelector("h2");
    const cut = dialog.querySelector(".change-cut");
    const encore = dialog.querySelector(".encore");
    const next = dialog.querySelector(".up-next");
    const fallback = dialog.querySelector(".film-error");
    const films = Array.from(document.querySelectorAll("a[data-title]"));
    const trailer = document.getElementById("trailer");
    const short = document.querySelector(".story-screen");
    let current, vertical, following, resumeAt = 0;

    // A cold source can have an empty seekable range until its metadata (or
    // the first buffered segment) arrives. Do not lose the old cut's time.
    function restoreTime() {
        if (!resumeAt || video.readyState < 1) return;
        const ranges = video.seekable;
        for (let i = 0; i < ranges.length; i++) {
            if (ranges.start(i) <= resumeAt && resumeAt <= ranges.end(i)) {
                video.currentTime = resumeAt;
                resumeAt = 0;
                break;
            }
        }
    }
    for (const event of ["loadedmetadata", "loadeddata", "progress", "canplay", "canplaythrough", "timeupdate"]) {
        video.addEventListener(event, restoreTime);
    }
    function failure() {
        if (!dialog.open || !video.error) return;
        fallback.hidden = false;
        encore.hidden = true;
    }
    function play() {
        const request = video.play();
        // Native controls stay available if playback requires another tap.
        if (request) request.catch(failure);
    }
    function show(link, switchEdit = false) {
        const { portrait, mobile, captions, poster } = link.dataset;
        resumeAt = switchEdit && !video.ended ? resumeAt || video.currentTime : 0;
        const paused = switchEdit && video.paused && !video.ended;
        current = link;
        // Hold the chosen cut through rotation. Only an explicit switch changes it.
        vertical = switchEdit ? !vertical : Boolean(portrait && matchMedia("(orientation:portrait)").matches);
        const compact = mobile && (matchMedia("(max-width:760px)").matches || navigator.connection?.saveData);
        const source = vertical ? portrait : compact ? mobile : link.href;
        dialog.style.setProperty("--ratio", vertical ? "9 / 16" : portrait ? "16 / 9" : captions ? "1440 / 604" : "13 / 6");
        title.textContent = link.dataset.title;
        cut.hidden = !portrait;
        cut.textContent = vertical ? "Wide cut" : "Vertical cut";
        fallback.hidden = encore.hidden = true;
        fallback.querySelector("a").href = source;
        video.poster = vertical ? "assets/films/launch-portrait.webp" : poster || link.querySelector("img").src;
        if (!switchEdit) {
            video.replaceChildren();
            if (captions) {
                const track = document.createElement("track");
                track.kind = "captions";
                track.label = "English";
                track.srclang = "en";
                track.src = captions;
                video.append(track);
            }
        }
        video.preload = paused ? "auto" : "metadata";
        video.src = source;
        if (!dialog.open) dialog.showModal();
        else if (!switchEdit) dialog.querySelector("form button").focus();
        if (!paused) play();
    }

    films.forEach(link => {
        link.setAttribute("aria-haspopup", "dialog");
        link.addEventListener("click", event => {
            if (event.button || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
            event.preventDefault();
            show(link);
        });
    });
    cut.addEventListener("click", () => show(current, true));
    video.addEventListener("error", failure);
    video.addEventListener("play", () => { encore.hidden = true; });
    video.addEventListener("ended", () => {
        if (!dialog.open || !video.ended) return;
        following = current === trailer ? short : trailer;
        next.textContent = "Watch " + following.dataset.title;
        encore.hidden = false;
    });
    next.addEventListener("click", () => show(following));
    encore.querySelector(".replay").addEventListener("click", () => {
        resumeAt = 0;
        video.currentTime = 0;
        video.focus();
        play();
    });
    dialog.addEventListener("click", event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
        if (dialog.open) return;
        resumeAt = 0;
        video.pause();
        video.removeAttribute("src");
        video.removeAttribute("poster");
        video.replaceChildren();
        video.preload = "none";
        video.load();
    });
}

mastNavigation();
storyChapters();
movieTheater();
cueScenes();

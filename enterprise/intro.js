// Loading intro for the enterprise homepage. Plays when the inline script in <head> has put
// .is-intro on <html> (first visit of a browser session, a refresh at the top, or any visit with
// ?intro; never with a #link or reduced motion). Text first, so it's readable straight away;
// the fractal comes last:
//      0 –  600 ms  stars fade in from charcoal
//    600 – 1200 ms  the ruled lines fade in
//   1200 – 4200 ms  the headline types in; then the caret morphs into the diamond full stop (0.7s)
//   4900 – 5500 ms  the intro paragraph fades in
//   5500 ms –       logo tiles come in one after another (glide from the left, 100 ms apart)
//   then            resume button, style menu line and scroll hint glide in; scrolling unlocks
//                   and the projects fade in
//   4900 ms –       meanwhile the fractal unfolds in place, with the paragraph (julia.js, window.heroIntro.fractal)
// A click, key press, wheel or touch skips straight to the end (the fractal shows at once).
(() => {
  const d = document.documentElement;
  if (!d.classList.contains("is-intro")) return;
  const hero = document.querySelector(".hero"), h1 = hero && hero.querySelector("h1");
  if (!h1) { d.classList.remove("is-intro"); return; }

  const LINES = 600, TYPE = 1200, TYPE_LEN = 3000, MORPH = 700, SUB = 600, STAGGER = 100, UI = 600, MAIN = 1000;
  const logos = [...hero.querySelectorAll(".logos li")];
  const SUB_AT = TYPE + TYPE_LEN + MORPH;
  const LOGOS = SUB_AT + SUB;
  const BUTTONS = LOGOS + STAGGER * Math.max(0, logos.length - 1) + 200;   // last tile mostly settled
  const DONE = BUTTONS + UI;

  scrollTo(0, 0);
  // fractal: when julia.js starts unfolding it (ms after t0); skipped: show it as it ends up
  window.heroIntro = { t0: performance.now(), done: false, skipped: false, fractal: SUB_AT };
  logos.forEach((li, i) => li.style.setProperty("--i", i));

  // Typewriter: every character of the headline in its own span, shown one by one, with a caret
  const original = h1.innerHTML, chars = [];
  let dot = null;   // the diamond full stop isn't typed: the caret turns into it
  const wrap = (node) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        for (const ch of n.textContent) {
          const s = document.createElement("span"); s.className = "tw"; s.textContent = ch;
          f.append(s); chars.push(s);
        }
        n.replaceWith(f);
      } else if (n.nodeType === 1 && n.tagName !== "BR") {
        if (n.classList.contains("dot")) { n.classList.add("tw"); dot = n; } else wrap(n);
      }
    }
  };
  wrap(h1);
  const caret = document.createElement("span");
  caret.className = "tw-caret"; caret.setAttribute("aria-hidden", "true");

  const timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  let typing = 0, shown = 0;
  const type = (now) => {
    const start = window.heroIntro.t0 + TYPE;
    const n = Math.min(chars.length, Math.floor((now - start) / (TYPE_LEN / chars.length)) + 1);
    while (shown < n) chars[shown++].classList.add("on");
    if (shown) chars[shown - 1].after(caret);
    if (shown < chars.length) typing = requestAnimationFrame(type);
    else toDot();
  };
  // The caret morphs into the full stop on the dot's place (CSS, Figma 444:6482), then the dot takes over
  const toDot = () => {
    if (!dot) { caret.remove(); return; }
    caret.style.setProperty("--dx", dot.offsetLeft - caret.offsetLeft + "px");
    caret.style.setProperty("--dy", dot.offsetTop - caret.offsetTop + "px");
    caret.classList.add("to-dot");
    at(MORPH, () => { dot.classList.add("on"); caret.remove(); });
  };

  // Stage classes on <html>; the CSS (index.html, "Loading intro") turns each part on
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("s-stars")));
  at(TYPE, () => { h1.prepend(caret); typing = requestAnimationFrame(type); });
  at(LINES, () => d.classList.add("s-lines"));
  at(SUB_AT, () => d.classList.add("s-sub"));
  at(LOGOS, () => d.classList.add("s-logos"));
  at(BUTTONS, () => d.classList.add("s-ui"));
  at(DONE, () => finish(false));

  let finished = false;
  function finish(skipped) {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout); cancelAnimationFrame(typing);
    removeEventListener("keydown", skip); removeEventListener("pointerdown", skip);
    removeEventListener("wheel", skip); removeEventListener("touchstart", skip);
    window.heroIntro.done = true;
    if (skipped) window.heroIntro.skipped = true;
    if (skipped) { chars.forEach((c) => c.classList.add("on")); if (dot) dot.classList.add("on"); caret.remove(); }
    d.classList.add("s-stars", "s-lines", "s-sub", "s-logos", "s-ui", "s-done");
    // Once the last fades have run, drop the intro classes and the per-character spans
    setTimeout(() => {
      d.classList.remove("is-intro", "s-stars", "s-lines", "s-sub", "s-logos", "s-ui", "s-done");
      h1.innerHTML = original;
      logos.forEach((li) => li.style.removeProperty("--i"));
      document.dispatchEvent(new Event("intro-done"));
    }, skipped ? 400 : MAIN + 100);
  }
  const skip = () => finish(true);
  addEventListener("keydown", skip); addEventListener("pointerdown", skip);
  addEventListener("wheel", skip, { passive: true }); addEventListener("touchstart", skip, { passive: true });
})();

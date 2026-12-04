// Loading intro for the enterprise homepage. Plays when the inline script in <head> has put
// .is-intro on <html> (first visit of a browser session, or any visit with ?intro; never with a
// #link or reduced motion). Timeline, from the Figma sequence (Resume file, 436:39 → 438:2102):
//      0 –  600 ms  stars (and the ruled lines) fade in from charcoal
//    600 – 2600 ms  the fractal appears in the centre and grows   } julia.js, which reads
//   2600 – 3600 ms  it zooms and morphs into its place, top right } window.heroIntro
//   3600 – 5600 ms  the headline types in; then the caret morphs into the diamond full stop
//   5600 – 6200 ms  the intro paragraph fades in
//   6200 ms –       logo tiles come in one after another ("Descend" motion, Figma 437:353, 1/3 of its length, 100 ms apart)
//   then            resume button, style menu line and scroll hint fade in; scrolling unlocks
//                   and the projects fade in
// A click, key press, wheel or touch skips straight to the end.
(() => {
  const d = document.documentElement;
  if (!d.classList.contains("is-intro")) return;
  const hero = document.querySelector(".hero"), h1 = hero && hero.querySelector("h1");
  if (!h1) { d.classList.remove("is-intro"); return; }

  // Without WebGL2 there is no fractal, so the headline starts right after the stars
  let gl = false;
  try { gl = !!document.createElement("canvas").getContext("webgl2"); } catch (e) {}
  const TYPE = gl ? 3600 : 600, TYPE_LEN = 2000, SUB = 600, STAGGER = 100, UI = 600, MAIN = 1000;
  const logos = [...hero.querySelectorAll(".logos li")];
  const LOGOS = TYPE + TYPE_LEN + SUB;
  const BUTTONS = LOGOS + STAGGER * Math.max(0, logos.length - 1) + 200;   // last tile mostly settled
  const DONE = BUTTONS + UI;

  scrollTo(0, 0);
  window.heroIntro = { t0: performance.now(), done: false };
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
  const MORPH = 900;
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
  at(TYPE + TYPE_LEN, () => d.classList.add("s-sub"));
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
    if (skipped) { chars.forEach((c) => c.classList.add("on")); if (dot) dot.classList.add("on"); caret.remove(); }
    d.classList.add("s-stars", "s-sub", "s-logos", "s-ui", "s-done");
    // Once the last fades have run, drop the intro classes and the per-character spans
    setTimeout(() => {
      d.classList.remove("is-intro", "s-stars", "s-sub", "s-logos", "s-ui", "s-done");
      h1.innerHTML = original;
      logos.forEach((li) => li.style.removeProperty("--i"));
      document.dispatchEvent(new Event("intro-done"));
    }, skipped ? 400 : MAIN + 100);
  }
  const skip = () => finish(true);
  addEventListener("keydown", skip); addEventListener("pointerdown", skip);
  addEventListener("wheel", skip, { passive: true }); addEventListener("touchstart", skip, { passive: true });
})();

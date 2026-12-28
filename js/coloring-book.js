/* The coloring book preview (coloring-book.html, 2026-12-19).
   The 12 pages turn as a real book with StPageFlip (js/page-flip.browser.js, MIT, kept here, no CDN).
   Two pages side by side on wide screens, one on phones. With Reduce Motion the pages change at once. */

/* THE AMAZON LINK: the one place it lives on the site. Empty = "Coming soon to Amazon", going nowhere.
   Paste the full https link between the quotes and the button becomes "Get the book on Amazon" (opens a new tab). */
const AMAZON_LINK = "https://www.amazon.com/dp/B0HXLNHYHV";

(function () {
  const button = document.getElementById("amazon");
  const link = AMAZON_LINK.trim();
  if (button && link.startsWith("https://")) {
    button.href = link;
    button.target = "_blank";
    button.rel = "noopener";
    button.removeAttribute("aria-disabled");
    button.classList.remove("cream", "waiting");
    button.querySelector("span").textContent = "Get the book on Amazon";
  } else if (button) {
    button.addEventListener("click", (e) => e.preventDefault());   // coming soon: goes nowhere
  }

  const book = document.getElementById("book");
  if (!book) return;
  const pages = Array.from(book.querySelectorAll(".bpage"));
  const count = pages.length;
  const counter = document.getElementById("book-count");
  const prev = document.getElementById("book-prev");
  const next = document.getElementById("book-next");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wideQuery = window.matchMedia("(min-width: 760px)");

  /* Which pages show when the book is open at `index`: the covers alone, the rest in pairs. */
  function shown(index, wide) {
    if (!wide || index === 0) return [index];
    const left = index % 2 === 1 ? index : index - 1;
    return left + 1 < count ? [left, left + 1] : [left];
  }

  function update(index, wide) {
    const on = shown(index, wide);
    counter.textContent = on.length === 2
      ? `Pages ${on[0] + 1}–${on[1] + 1} of ${count}`
      : `Page ${on[0] + 1} of ${count}`;
    prev.disabled = on[0] === 0;
    next.disabled = on[on.length - 1] === count - 1;
  }

  if (calm || !window.St || !window.St.PageFlip) {
    /* Reduce Motion (or no library): show the page or spread, nothing moves. */
    book.classList.add("still");
    const hint = document.querySelector(".book-hint");
    if (hint) hint.textContent = "Use the buttons or the arrow keys to turn the pages.";
    let index = 0;
    const render = () => {
      const on = shown(index, wideQuery.matches);
      const wide = wideQuery.matches;
      book.classList.toggle("wide", wide);
      book.classList.toggle("front", wide && on.length === 1 && on[0] === 0);
      book.classList.toggle("back", wide && on.length === 1 && on[0] === count - 1);
      pages.forEach((p, i) => { p.hidden = !on.includes(i); });
      update(index, wideQuery.matches);
    };
    const step = (dir) => {
      const on = shown(index, wideQuery.matches);
      const target = dir > 0 ? on[on.length - 1] + 1 : on[0] - 1;
      if (target < 0 || target >= count) return;
      index = shown(target, wideQuery.matches)[0];
      render();
    };
    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    book.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
    wideQuery.addEventListener("change", render);
    render();
    return;
  }

  /* StPageFlip shows one page when its space is under twice the smallest page width, so on a narrow screen
     the smallest page is just over half the space: one page at a time, spine on the left. */
  const room = book.parentElement.clientWidth;
  const flip = new St.PageFlip(book, {
    width: 425,            // one page, at the pictures' shape (850 x 1100, halved)
    height: 550,
    size: "stretch",
    minWidth: wideQuery.matches ? 150 : Math.floor(room / 2) + 1,
    maxWidth: 850,
    minHeight: 194,
    maxHeight: 1100,
    showCover: true,       // front cover alone on the right, back cover alone on the left
    usePortrait: true,     // one page on narrow screens
    mobileScrollSupport: true,
    maxShadowOpacity: 0.45,
    flippingTime: 800,
  });
  flip.loadFromHTML(pages);
  const wide = () => flip.getOrientation() === "landscape";
  flip.on("flip", (e) => update(e.data, wide()));
  flip.on("changeOrientation", () => update(flip.getCurrentPageIndex(), wide()));
  prev.addEventListener("click", () => flip.flipPrev());
  next.addEventListener("click", () => flip.flipNext());
  book.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") flip.flipPrev();
    if (e.key === "ArrowRight") flip.flipNext();
  });
  update(0, wide());
})();

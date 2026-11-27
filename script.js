const deck = document.getElementById("deck");
const sheets = Array.from(deck.querySelectorAll(".sheet"));
const pips = document.getElementById("pips");
const total = sheets.length;

let index = 0;
let busy = false;

// build the progress pips
sheets.forEach(() => {
  const pip = document.createElement("span");
  pip.className = "pip";
  pips.appendChild(pip);
});

const reduceMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function render() {
  sheets.forEach((sheet, i) => {
    const depth = (i - index + total) % total;
    const peeling = sheet.classList.contains("peeling");

    sheet.style.setProperty("--d", depth);
    sheet.style.setProperty(
      "--rot",
      depth === 0 ? 0 : (depth % 2 ? 1 : -1) * depth * 0.55
    );
    sheet.style.zIndex = peeling ? "80" : String(total - depth);
    sheet.classList.toggle("is-front", depth === 0);
    sheet.setAttribute("aria-hidden", depth === 0 ? "false" : "true");
  });

  Array.from(pips.children).forEach((pip, i) => {
    pip.classList.toggle("on", i === index);
  });

  deck.setAttribute("aria-label", `Birthday card, page ${index + 1} of ${total}`);
}

function next() {
  if (busy) return;
  const out = sheets[index];

  if (reduceMotion()) {
    index = (index + 1) % total;
    render();
    return;
  }

  busy = true;
  out.classList.add("peeling");
  index = (index + 1) % total;
  render();

  window.setTimeout(() => {
    out.classList.add("snap");
    out.style.opacity = "0";
    out.classList.remove("peeling");
    render();
    void out.offsetWidth;
    out.classList.remove("snap");
    out.style.opacity = "";
    busy = false;
  }, 520);
}

function prev() {
  if (busy) return;
  index = (index - 1 + total) % total;
  render();

  if (reduceMotion()) return;

  const incoming = sheets[index];
  busy = true;
  incoming.classList.add("dropping");
  window.setTimeout(() => {
    incoming.classList.remove("dropping");
    busy = false;
  }, 620);
}

function go(dir) {
  if (dir > 0) next();
  else prev();
}

// buttons
document.querySelectorAll("[data-dir]").forEach((button) => {
  button.addEventListener("click", () => go(Number(button.dataset.dir)));
});

// keyboard
window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === " ") {
    event.preventDefault();
    next();
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    event.preventDefault();
    prev();
  }
});

// tap / swipe
let startX = 0;
let startY = 0;
let swiped = false;

deck.addEventListener("pointerdown", (event) => {
  startX = event.clientX;
  startY = event.clientY;
  swiped = false;
});

deck.addEventListener("pointerup", (event) => {
  const dx = event.clientX - startX;
  const dy = event.clientY - startY;

  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
    swiped = true;
    go(dx < 0 ? 1 : -1);
  }
});

deck.addEventListener("click", () => {
  if (swiped) {
    swiped = false;
    return;
  }
  next();
});

render();

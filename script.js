// Tells the CSS that JavaScript is running
document.documentElement.classList.add("js");

// ---------- 1. Mobile menu ----------
const menuButton = document.querySelector(".menu-button");
const menu = document.querySelector("#menu");

function setMenu(open) {
  menu.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.textContent = open ? "CLOSE" : "MENU";
}

menuButton.addEventListener("click", () => {
  setMenu(!menu.classList.contains("open"));
});

// Close the menu after choosing a section, or with the Escape key
menu.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    menuButton.focus();
  }
});

// ---------- 2. Twinkling stars in the hero ----------
const sky = document.querySelector(".stars");

for (let i = 0; i < 90; i++) {
  const star = document.createElement("span");
  star.className = "star";
  star.style.left = Math.random() * 100 + "%";
  star.style.top = Math.random() * 70 + "%";
  star.style.opacity = 0.3 + Math.random() * 0.7;
  star.style.animationDelay = Math.random() * 4 + "s";
  sky.appendChild(star);
}

// ---------- 3. Highlight the section you are reading ----------
const links = document.querySelectorAll("#menu a");
const sections = document.querySelectorAll("main > section");

function highlightCurrentSection() {
  const line = window.innerHeight * 0.35;
  const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
  let current = sections[0];

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= line) current = section;
  });
  if (atBottom) current = sections[sections.length - 1];

  links.forEach((link) => {
    const active = link.getAttribute("href") === "#" + current.id;
    if (active) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
}

window.addEventListener("scroll", highlightCurrentSection, { passive: true });
highlightCurrentSection();

// ---------- 4. Certificate cards flip open into a pop-up ----------
const viewer = document.querySelector(".viewer");
const viewerCard = viewer.querySelector(".viewer-card");
const viewerImage = viewer.querySelector("img");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

let openCard = null;   // the card that is currently popped up
let busy = false;      // true while an animation is playing

// Plays one animation and waits for it to finish
async function play(element, frames, duration) {
  if (calm.matches || !element.animate) return;
  const animation = element.animate(frames, { duration, easing: "ease-in-out", fill: "forwards" });
  await animation.finished;
  animation.cancel();
}

// The transform that makes the big pop-up sit on top of the small card, edge-on
function atCard(card) {
  const small = card.getBoundingClientRect();
  const big = viewerCard.getBoundingClientRect();
  const x = small.left + small.width / 2 - (big.left + big.width / 2);
  const y = small.top + small.height / 2 - (big.top + big.height / 2);
  const scale = Math.min(small.width / big.width, 1);
  return `translate(${x}px, ${y}px) perspective(1200px) scale(${scale}) rotateY(-90deg)`;
}
const centred = "translate(0px, 0px) perspective(1200px) scale(1) rotateY(0deg)";
const flat = "perspective(1200px) rotateY(0deg)";
const edge = "perspective(1200px) rotateY(90deg)";

async function openCertificate(card) {
  if (busy || viewer.open) return;
  busy = true;
  const link = card.querySelector(".cert-link");

  viewer.querySelector("h2").textContent = link.dataset.title;
  viewer.querySelector(".viewer-full").href = link.href;
  viewerImage.alt = link.dataset.alt;
  viewerImage.src = link.href;
  try {
    await viewerImage.decode();
    viewer.style.setProperty("--ratio", viewerImage.naturalWidth / viewerImage.naturalHeight);
  } catch {
    // If the picture cannot be loaded, the alt text is shown instead
  }

  await play(card, [{ transform: flat }, { transform: edge }], 200); // first half of the flip
  openCard = card;
  card.style.visibility = "hidden";
  viewer.showModal();
  await play(viewerCard, [{ transform: atCard(card) }, { transform: centred }], 450); // pop up
  busy = false;
}

async function closeCertificate() {
  if (busy || !viewer.open) return;
  busy = true;
  const card = openCard;
  await play(viewerCard, [{ transform: centred }, { transform: atCard(card) }], 350);
  viewer.close();
  await play(card, [{ transform: edge }, { transform: flat }], 200);
  busy = false;
}

// Runs however the pop-up was closed: puts the card back and returns focus to it
viewer.addEventListener("close", () => {
  if (!openCard) return;
  openCard.style.visibility = "";
  openCard.querySelector(".cert-link").focus({ preventScroll: true });
  openCard = null;
});

// Clicking anywhere in the pop-up (except "Full size") flips it back
viewer.addEventListener("click", (event) => {
  if (!event.target.closest("a")) closeCertificate();
});

// Escape key
viewer.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeCertificate();
});

document.querySelectorAll(".cert").forEach((card) => {
  card.addEventListener("click", (event) => {
    // Without dialog support, or with Ctrl/Shift held, the link works normally
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    openCertificate(card);
  });
});

// ---------- 5. Sections slide in as you scroll ----------
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  });

  document.querySelectorAll(".section").forEach((section) => {
    section.classList.add("reveal");
    observer.observe(section);
  });
}

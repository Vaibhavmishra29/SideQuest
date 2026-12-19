const themeKey = "sidequest-theme";

// Restore the saved theme before the page is painted.
function getSavedTheme() {
  try {
    return localStorage.getItem(themeKey) === "light" ? "light" : "dark";
  } catch {
    return null;
  }
}

document.documentElement.dataset.theme = getSavedTheme() || "dark";

function setupThemeToggle() {
  const button = document.getElementById("theme-toggle");
  if (!button) return;

  function showTheme(theme) {
    document.documentElement.dataset.theme = theme;
    button.setAttribute("aria-pressed", theme === "light");
  }

  showTheme(document.documentElement.dataset.theme);
  button.hidden = false;

  button.addEventListener("click", function () {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    showTheme(theme);

    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      // The theme can still switch when browser storage is unavailable.
    }
  });

  // A page restored by Back or Forward may have an older theme in memory.
  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    const savedTheme = getSavedTheme();
    if (savedTheme) showTheme(savedTheme);
  });
}

function setupMobileNavigation() {
  const button = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  if (!button || !nav) return;

  // The seven public links need more room than the four preview links.
  const breakpoint = nav.classList.contains("portfolio-nav") ? 1023 : 767;
  const mobile = window.matchMedia(`(max-width: ${breakpoint}px)`);

  function setMenu(open) {
    nav.hidden = mobile.matches && !open;
    button.setAttribute("aria-expanded", open);
  }

  function updateLayout() {
    const previousFocus = document.activeElement;
    button.hidden = !mobile.matches;
    setMenu(false);

    if (mobile.matches && nav.contains(previousFocus)) button.focus();
    if (!mobile.matches && previousFocus === button) nav.querySelector("a")?.focus();
  }

  updateLayout();
  mobile.addEventListener("change", updateLayout);

  button.addEventListener("click", function () {
    setMenu(button.getAttribute("aria-expanded") === "false");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      button.focus();
    }
  });

  nav.addEventListener("click", function (event) {
    const link = event.target.closest("a[href]");
    if (!link || !mobile.matches || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    setMenu(false);
    const destination = link.getAttribute("href");

    if (destination.startsWith("#")) {
      const section = document.getElementById(destination.slice(1));
      if (section) section.focus({ preventScroll: true });
    }
  });
}

// The preview's links refer to sections. Public pages can set aria-current="page" in HTML.
function setupSectionNavigation() {
  const links = document.querySelectorAll('#site-nav a[href^="#"]');
  if (!links.length) return;

  function updateCurrentLink() {
    const currentSection = window.location.hash || links[0].hash;

    for (const link of links) {
      if (link.hash === currentSection) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }

  updateCurrentLink();
  window.addEventListener("hashchange", updateCurrentLink);
}

// The internal form demonstrates browser validation and an accessible status message.
function setupPreviewForm() {
  const form = document.getElementById("preview-form");
  if (!form) return;

  const status = form.querySelector(".form-status");
  const submit = form.querySelector('button[type="submit"]');
  const textFields = form.querySelectorAll('input[type="text"], textarea');

  function checkText(field) {
    const onlySpaces = field.value.length > 0 && field.value.trim() === "";
    field.setCustomValidity(onlySpaces ? "Please enter text as well as spaces." : "");
  }

  form.addEventListener("input", function (event) {
    status.textContent = "";
    if (event.target.matches('input[type="text"], textarea')) checkText(event.target);
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    for (const field of textFields) checkText(field);
    if (form.reportValidity()) status.textContent = "Sample message passed validation.";
  });

  submit.disabled = false;
  submit.hidden = false;
}

function setupProjectFilters() {
  const index = document.getElementById("project-index");
  if (!index) return;

  const controls = index.querySelector(".project-filters");
  const filters = controls.querySelectorAll("[data-filter]");
  const projects = index.querySelectorAll("[data-project-category]");
  const status = document.getElementById("filter-status");

  for (const filter of filters) {
    filter.addEventListener("click", function () {
      const category = filter.dataset.filter;
      let visibleProjects = 0;

      for (const button of filters) button.setAttribute("aria-pressed", button === filter);
      for (const project of projects) {
        project.hidden = category !== "all" && project.dataset.projectCategory !== category;
        if (!project.hidden) visibleProjects++;
      }

      status.textContent = visibleProjects === 1 ? "1 project shown." : `${visibleProjects} projects shown.`;
    });
  }

  controls.hidden = false;
}

function setupScreenshotGallery() {
  const gallery = document.getElementById("screenshot-gallery");
  const dialog = document.getElementById("image-dialog");
  if (!gallery || !dialog || typeof dialog.showModal !== "function") return;

  const image = document.createElement("img");
  const caption = document.getElementById("image-caption");
  const links = [...gallery.querySelectorAll(".gallery-image")];
  const previous = document.getElementById("image-previous");
  const next = document.getElementById("image-next");
  const position = document.getElementById("image-position");
  let current = 0;
  document.getElementById("expanded-figure").prepend(image);

  function showImage(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    image.alt = link.querySelector("img").alt;
    image.src = link.href;
    caption.textContent = link.parentElement.querySelector("figcaption").textContent;
    if (position) position.textContent = `${current + 1} / ${links.length}`;
  }

  for (const [index, link] of links.entries()) {
    link.addEventListener("click", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      showImage(index);
      dialog.showModal();
    });
  }

  if (previous && next) {
    previous.addEventListener("click", () => showImage(current - 1));
    next.addEventListener("click", () => showImage(current + 1));

    dialog.addEventListener("keydown", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

      event.preventDefault();
      showImage(current + (event.key === "ArrowLeft" ? -1 : 1));
    });
  }
}

function setupContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const fields = form.querySelectorAll("[required]");
  const status = document.getElementById("contact-status");
  const draftLink = document.getElementById("draft-link");
  const emailAddress = draftLink.href;

  function updateFieldError(field) {
    let error = "";

    if (!field.value.trim()) {
      error = field.dataset.requiredMessage;
    } else if (field.validity.typeMismatch) {
      error = "Enter an email address in the format name@example.com.";
    }

    field.setAttribute("aria-invalid", Boolean(error));
    document.getElementById(`${field.id}-error`).textContent = error;
    return error;
  }

  form.addEventListener("input", function (event) {
    if (event.target.matches('[aria-invalid="true"]')) updateFieldError(event.target);
    status.textContent = "";
    draftLink.hidden = true;
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    let firstInvalidField = null;

    for (const field of fields) {
      if (updateFieldError(field) && !firstInvalidField) firstInvalidField = field;
    }

    if (firstInvalidField) {
      status.textContent = "Check the marked fields.";
      firstInvalidField.focus();
      return;
    }

    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const subject = form.elements.subject.value.trim() || "Message from SideQuest";
    const message = form.elements.message.value.trim();
    const body = `${message}\r\n\r\n${name}\r\nReply to: ${email}`;
    draftLink.href = `${emailAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    draftLink.hidden = false;
    status.textContent = "Your email draft is ready. Send it from your email app.";
    draftLink.click();
  });

  // Use inline feedback for every field while keeping HTML validation attributes.
  form.noValidate = true;
  form.hidden = false;
}

document.addEventListener("DOMContentLoaded", function () {
  setupThemeToggle();
  setupMobileNavigation();
  setupSectionNavigation();
  setupPreviewForm();
  setupProjectFilters();
  setupScreenshotGallery();
  setupContactForm();
});

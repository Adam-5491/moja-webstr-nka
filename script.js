const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-nav");
const bookingForm = document.querySelector("#booking-form");
const arrivalInput = document.querySelector("#arrival");
const departureInput = document.querySelector("#departure");
const staySummary = document.querySelector("#stay-summary");
const formNotice = document.querySelector("#form-notice");
const occupiedRanges = [
  { start: "2026-12-03", end: "2026-12-06" },
  { start: "2026-12-10", end: "2026-12-13" },
  { start: "2026-12-17", end: "2026-12-20" },
  { start: "2026-12-31", end: "2027-01-03" },
  { start: "2026-12-22", end: "2026-12-27" },
  { start: "2027-01-28", end: "2027-01-31" },
];

document.documentElement.classList.add("js-ready");
document.querySelector("#current-year").textContent = String(new Date().getFullYear());

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.querySelector(".sr-only").textContent = isOpen ? "Otvoriť navigáciu" : "Zavrieť navigáciu";
    navigation.classList.toggle("is-open", !isOpen);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.querySelector(".sr-only").textContent = "Otvoriť navigáciu";
      navigation.classList.remove("is-open");
    }
  });
}

if (arrivalInput && departureInput && staySummary) {
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
  arrivalInput.min = localToday;
  departureInput.min = localToday;

  const updateStay = () => {
    departureInput.min = arrivalInput.value || localToday;
    if (departureInput.value && arrivalInput.value && departureInput.value <= arrivalInput.value) {
      departureInput.setCustomValidity("Odchod musí byť po dátume príchodu.");
      staySummary.textContent = "Dátum odchodu musí byť neskôr ako dátum príchodu.";
      return;
    }

    if (arrivalInput.value && departureInput.value) {
      const overlapsOccupiedTerm = occupiedRanges.some((range) =>
        arrivalInput.value < range.end && departureInput.value > range.start
      );
      if (overlapsOccupiedTerm) {
        departureInput.setCustomValidity("Vybraný pobyt zasahuje do obsadeného termínu.");
        staySummary.textContent = "Vybraný termín zasahuje do obsadenej časti kalendára.";
        return;
      }
    }
    departureInput.setCustomValidity("");

    if (!arrivalInput.value || !departureInput.value) {
      staySummary.textContent = "Vyberte dátum príchodu a odchodu.";
      return;
    }

    const arrival = new Date(`${arrivalInput.value}T12:00:00`);
    const departure = new Date(`${departureInput.value}T12:00:00`);
    const nights = Math.round((departure - arrival) / 86_400_000);
    staySummary.textContent = `Vybraný pobyt: ${nights} ${nights === 1 ? "noc" : nights > 1 && nights < 5 ? "noci" : "nocí"}.`;
  };

  arrivalInput.addEventListener("change", updateStay);
  departureInput.addEventListener("change", updateStay);
}

const calendarMonth = document.querySelector("#booking-calendar-month");
const calendarPrev = document.querySelector("#calendar-prev");
const calendarNext = document.querySelector("#calendar-next");

if (calendarMonth) {
  const weekdays = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];
  const monthNames = ["Január", "Február", "Marec", "Apríl", "Máj", "Jún", "Júl", "August", "September", "Október", "November", "December"];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const toDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const isOccupied = (date) => {
    const key = toDateKey(date);
    return occupiedRanges.some((range) => key >= range.start && key <= range.end);
  };

  const renderCalendar = () => {
    const year = displayedMonth.getFullYear();
    const month = displayedMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    let html = `<p class="booking-calendar__month-title">${monthNames[month]} ${year}</p>`;
    html += `<div class="booking-calendar__weekdays">${weekdays.map((day) => `<span>${day}</span>`).join("")}</div>`;
    html += `<div class="booking-calendar__days">`;

    for (let index = 0; index < mondayOffset; index += 1) {
      html += `<span></span>`;
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const occupied = isOccupied(date);
      const past = date < today;
      const classes = ["booking-calendar__day"];
      if (past) classes.push("booking-calendar__day--past");
      if (occupied) classes.push("booking-calendar__day--occupied");
      if (!past && !occupied) classes.push("booking-calendar__day--available");
      if (toDateKey(date) === toDateKey(today)) classes.push("booking-calendar__day--today");
      if (arrivalInput?.value === toDateKey(date)) classes.push("booking-calendar__day--selected");
      const label = `${day}. ${monthNames[month]} ${year}${occupied ? ", obsadené" : past ? ", minulý deň" : ", voľné"}`;
      const selectable = !past && !occupied;
      html += `<${selectable ? "button type=\"button\"" : "span"} class="${classes.join(" ")}" data-calendar-date="${toDateKey(date)}" aria-label="${label}"${occupied ? ' aria-current="date"' : ""}${selectable ? "" : ' aria-disabled="true"'}>${day}</${selectable ? "button" : "span"}>`;
    }

    html += `</div>`;
    calendarMonth.innerHTML = html;
  };

  calendarPrev?.addEventListener("click", () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
    renderCalendar();
  });

  calendarNext?.addEventListener("click", () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
    renderCalendar();
  });

  calendarMonth.addEventListener("click", (event) => {
    const dayButton = event.target instanceof Element
      ? event.target.closest("[data-calendar-date]")
      : null;
    if (!dayButton || !(dayButton instanceof HTMLButtonElement) || !arrivalInput || !departureInput) return;

    const selectedDate = dayButton.dataset.calendarDate;
    if (!selectedDate) return;

    if (!arrivalInput.value || (departureInput.value && selectedDate <= arrivalInput.value)) {
      arrivalInput.value = selectedDate;
      departureInput.value = "";
      departureInput.min = selectedDate;
      arrivalInput.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (selectedDate > arrivalInput.value) {
      departureInput.value = selectedDate;
      departureInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    renderCalendar();
    (departureInput.value ? departureInput : arrivalInput).focus();
  });

  renderCalendar();
}

if (bookingForm && formNotice) {
  const emailInput = bookingForm.querySelector("#email");
  const guestsInput = bookingForm.querySelector("#guests");

  if (emailInput) {
    emailInput.addEventListener("input", () => {
      emailInput.setCustomValidity("");
      if (emailInput.value.trim() && emailInput.validity.typeMismatch) {
        emailInput.setCustomValidity("Zadajte platný e-mail, napríklad meno@domena.sk.");
      }
      emailInput.classList.remove("is-invalid");
      formNotice.classList.remove("form-notice--error");
    });
  }

  if (guestsInput) {
    guestsInput.addEventListener("change", () => {
      guestsInput.setCustomValidity("");
      guestsInput.classList.remove("is-invalid");
      formNotice.classList.remove("form-notice--error");
    });
  }

  bookingForm.addEventListener("invalid", (event) => {
    if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) return;
    event.target.classList.add("is-invalid");
    if (event.target.id === "email") {
      formNotice.textContent = "Zadajte platný e-mail, na ktorý vám môžeme potvrdiť rezerváciu.";
    } else if (event.target.id === "guests") {
      formNotice.textContent = "Vyberte počet hostí.";
    }
    formNotice.classList.add("form-notice--error");
  }, true);

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (emailInput) {
      if (!emailInput.value.trim()) {
        emailInput.setCustomValidity("Zadajte svoj e-mail.");
      } else if (emailInput.validity.typeMismatch) {
        emailInput.setCustomValidity("Zadajte platný e-mail, napríklad meno@domena.sk.");
      } else {
        emailInput.setCustomValidity("");
      }
    }
    if (guestsInput) {
      guestsInput.setCustomValidity(guestsInput.value ? "" : "Vyberte počet hostí.");
    }
    if (!bookingForm.reportValidity()) return;

    const formData = new FormData(bookingForm);
    const arrival = String(formData.get("arrival"));
    const departure = String(formData.get("departure"));
    const guests = String(formData.get("guests"));
    const subject = `Dopyt na pobyt: ${arrival} – ${departure}`;
    const body = [
      `Meno: ${formData.get("name")}`,
      `E-mail: ${formData.get("email")}`,
      `Príchod: ${arrival}`,
      `Odchod: ${departure}`,
      `Počet hostí: ${guests}`,
      "",
      String(formData.get("message") || ""),
    ].join("\n");
    const mailto = `mailto:chata.Terchova@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    formNotice.textContent = "Otvárame e-mailový program s pripraveným dopytom. Rezervácia bude platná až po potvrdení.";
    window.location.href = mailto;
  });
}

const gallery = document.querySelector(".photo-gallery--home");
const lightbox = document.querySelector("#gallery-lightbox");
if (gallery && lightbox instanceof HTMLDialogElement) {
  const filters = document.querySelectorAll("[data-gallery-filter]");
  const image = lightbox.querySelector(".gallery-lightbox__image");
  const caption = lightbox.querySelector(".gallery-lightbox__caption");
  const closeButton = lightbox.querySelector(".gallery-lightbox__close");
  const previousButton = lightbox.querySelector(".gallery-lightbox__nav--previous");
  const nextButton = lightbox.querySelector(".gallery-lightbox__nav--next");
  let visibleItems = Array.from(gallery.querySelectorAll(".gallery-item"));
  let currentIndex = 0;
  let activeFilter = "all";

  const updateGallery = () => {
    visibleItems = Array.from(gallery.querySelectorAll(".gallery-item")).filter((item) => {
      const isVisible = activeFilter === "all" || item.dataset.category === activeFilter;
      item.hidden = !isVisible;
      return isVisible;
    });
  };

  const showImage = (index) => {
    currentIndex = (index + visibleItems.length) % visibleItems.length;
    const item = visibleItems[currentIndex];
    const thumbnail = item.querySelector("img");
    image.src = thumbnail.currentSrc || thumbnail.src;
    image.alt = thumbnail.alt;
    caption.textContent = item.querySelector("span").textContent;
  };

  filters.forEach((filter) => {
    filter.addEventListener("click", () => {
      activeFilter = filter.dataset.galleryFilter;
      filters.forEach((button) => {
        const isActive = button === filter;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });
      updateGallery();
    });
  });

  gallery.addEventListener("click", (event) => {
    const item = event.target instanceof Element ? event.target.closest(".gallery-item") : null;
    if (!item || !visibleItems.length) return;
    showImage(visibleItems.indexOf(item));
    lightbox.showModal();
    closeButton.focus();
  });

  closeButton.addEventListener("click", () => lightbox.close());
  previousButton.addEventListener("click", () => showImage(currentIndex - 1));
  nextButton.addEventListener("click", () => showImage(currentIndex + 1));
  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showImage(currentIndex - 1);
    if (event.key === "ArrowRight") showImage(currentIndex + 1);
  });
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  updateGallery();
}

const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

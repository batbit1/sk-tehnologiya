/* =========================================================================
   СК Технология — interactions
   Lenis smooth scroll · GSAP ScrollTrigger reveals · parallax · marquee
   ========================================================================= */

/* Отправка формы идёт на serverless-функцию /api/send-lead (см. api/send-lead.js).
   Токен Telegram хранится в переменных окружения Vercel, а не в этом файле. */

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("DOMContentLoaded", () => {
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------------------- Year ---------------------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------------------- Preloader ---------------------- */
  const preloader = $("#preloader");
  const fill = $(".preloader__fill");
  if (preloader) {
    let p = 0;
    const tick = setInterval(() => {
      p = Math.min(p + Math.random() * 18, 90);
      if (fill) fill.style.width = p + "%";
    }, 160);
    const finish = () => {
      clearInterval(tick);
      if (fill) fill.style.width = "100%";
      setTimeout(() => { preloader.classList.add("is-done"); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 350);
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish);
    // safety: never trap the user behind the preloader
    setTimeout(finish, 4000);
  }

  /* ---------------------- Lenis smooth scroll ---------------------- */
  let lenis = null;
  if (!prefersReduced && window.Lenis) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    window.lenis = lenis; // expose for debugging
  }

  /* ---------------------- GSAP setup ---------------------- */
  const hasGSAP = !!window.gsap;
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  /* ---------------------- Smooth anchor scroll ---------------------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id === "#" || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMobileMenu();
      if (lenis) lenis.scrollTo(target, { offset: -10, duration: 1.3 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ---------------------- Header behaviour ---------------------- */
  const header = $("#header");
  let lastY = 0, headerTicking = false, hidden = false;
  const updateHeader = () => {
    const y = window.scrollY;
    header.classList.toggle("is-solid", y > 40);
    // hysteresis: hide only after scrolling down a bit, reveal on any upward move
    const delta = y - lastY;
    if (delta > 6 && y > 480 && !hidden) { hidden = true; header.classList.add("is-hidden"); }
    else if (delta < -6 && hidden) { hidden = false; header.classList.remove("is-hidden"); }
    if (y <= 480 && hidden) { hidden = false; header.classList.remove("is-hidden"); }
    lastY = y;
    headerTicking = false;
  };
  const onScroll = () => { if (!headerTicking) { headerTicking = true; requestAnimationFrame(updateHeader); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  updateHeader();

  /* ---------------------- Mobile menu ---------------------- */
  const burger = $("#burger");
  const mobileMenu = $("#mobileMenu");
  function closeMobileMenu() {
    burger?.classList.remove("is-open");
    mobileMenu?.classList.remove("is-open");
    burger?.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }
  burger?.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("is-open");
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  });

  /* ---------------------- Reveal animations ---------------------- */
  const CARD_SEL = ".dir-card, .mat-card, .proj-item, .adv-card";
  if (hasGSAP && !prefersReduced) {
    // Reveals — cards get a subtle 3D tilt-in, everything else fades up
    $$("[data-reveal]").forEach((el) => {
      const is3d = el.matches(CARD_SEL);
      if (is3d) {
        gsap.fromTo(el,
          { y: 64, autoAlpha: 0, rotateX: -16, transformPerspective: 1100, transformOrigin: "center top" },
          {
            y: 0, autoAlpha: 1, rotateX: 0, duration: 1.1, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 90%" },
            clearProps: "transform", // hand control back to the hover-tilt afterwards
          }
        );
      } else {
        gsap.fromTo(el,
          { y: 40, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } }
        );
      }
    });

    // Split headings into lines and reveal with mask
    $$("[data-split]").forEach((el) => {
      const text = el.innerHTML;
      // Wrap into a measuring approach: split by spaces but keep &nbsp; / <em>
      // Use a line-based reveal via clip on the whole element for robustness.
      gsap.set(el, { autoAlpha: 1 });
      gsap.fromTo(el,
        { yPercent: 18, autoAlpha: 0, clipPath: "inset(0 0 100% 0)" },
        {
          yPercent: 0, autoAlpha: 1, clipPath: "inset(0 0 0% 0)",
          duration: 1.15, ease: "power4.out",
          scrollTrigger: { trigger: el, start: "top 90%" },
        }
      );
    });

    // Parallax on flagged images
    $$("[data-parallax]").forEach((el) => {
      const speed = parseFloat(el.dataset.speed || "0.1");
      gsap.fromTo(el,
        { yPercent: -speed * 100 },
        {
          yPercent: speed * 100, ease: "none",
          scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
        }
      );
    });
  } else {
    // No-motion fallback: make sure everything is visible
    $$("[data-reveal], [data-split]").forEach((el) => { el.style.opacity = 1; el.style.visibility = "visible"; });
  }

  /* ---------------------- Hero video: gentle parallax drift (no per-frame scaling) ---
     Scaling/transforming a playing <video> on every scroll frame causes jank, so we
     keep the video static and only drift the cheap, decoded scrim/poster layer. */
  // (intentionally left light for performance — the video stays crisp and steady)

  /* ---------------------- Marquee (infinite) ---------------------- */
  const track = $("#marquee");
  if (track) {
    // duplicate content for seamless loop
    track.innerHTML += track.innerHTML;
    if (hasGSAP && !prefersReduced) {
      const total = track.scrollWidth / 2;
      gsap.to(track, {
        x: -total, duration: total / 80, ease: "none", repeat: -1,
        modifiers: { x: (x) => `${parseFloat(x) % total}px` },
      });
    }
  }

  /* ---------------------- Counters ---------------------- */
  $$("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const unit = el.querySelector(".unit");
    // Rebuild content cleanly: [number node][optional unit]
    el.textContent = "";
    const numNode = document.createTextNode("0");
    el.appendChild(numNode);
    const setVal = (v) => { numNode.nodeValue = Math.round(v).toString(); };
    const run = () => {
      if (hasGSAP && !prefersReduced) {
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target, duration: 1.6, ease: "power2.out",
          onUpdate: () => setVal(obj.v),
          onComplete: () => setVal(target),
        });
      } else {
        setVal(target);
      }
    };
    if (hasGSAP) ScrollTrigger.create({ trigger: el, start: "top 92%", once: true, onEnter: run });
    else run();
    if (unit) el.appendChild(unit); // keep unit at the end
  });

  /* ---------------------- FAQ accordion ---------------------- */
  $$(".faq-item").forEach((item) => {
    const q = $(".faq-q", item);
    const a = $(".faq-a", item);
    const inner = $(".faq-a__inner", item);
    q.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      // close siblings
      $$(".faq-item.is-open").forEach((other) => {
        if (other !== item) {
          other.classList.remove("is-open");
          gsap ? gsap.to($(".faq-a", other), { height: 0, duration: 0.45, ease: "power2.inOut" })
               : ($(".faq-a", other).style.height = "0px");
        }
      });
      if (isOpen) {
        item.classList.remove("is-open");
        gsap ? gsap.to(a, { height: 0, duration: 0.45, ease: "power2.inOut" }) : (a.style.height = "0px");
      } else {
        item.classList.add("is-open");
        const h = inner.offsetHeight;
        gsap ? gsap.fromTo(a, { height: a.offsetHeight }, { height: h, duration: 0.5, ease: "power2.out", onComplete: () => { a.style.height = "auto"; ScrollTrigger && ScrollTrigger.refresh(); } })
             : (a.style.height = h + "px");
      }
    });
  });

  /* ---------------------- Lead form → Telegram ---------------------- */
  const form = $("#leadForm");
  const statusEl = $("#formStatus");

  const setError = (field, on) => field.closest(".field").classList.toggle("has-error", on);

  const validate = () => {
    let ok = true;
    const name = $("#name"), phone = $("#phone"), type = $("#type");
    if (!name.value.trim()) { setError(name, true); ok = false; } else setError(name, false);
    const digits = phone.value.replace(/\D/g, "");
    if (digits.length < 10) { setError(phone, true); ok = false; } else setError(phone, false);
    if (!type.value) { setError(type, true); ok = false; } else setError(type, false);
    return ok;
  };

  ["#name", "#phone", "#type"].forEach((sel) => {
    $(sel)?.addEventListener("input", () => $(sel).closest(".field").classList.remove("has-error"));
    $(sel)?.addEventListener("change", () => $(sel).closest(".field").classList.remove("has-error"));
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.textContent = "";
    statusEl.className = "form__status";
    if (!validate()) {
      statusEl.textContent = "Проверьте отмеченные поля.";
      statusEl.classList.add("err");
      return;
    }

    const data = {
      name: $("#name").value.trim(),
      phone: $("#phone").value.trim(),
      type: $("#type").value,
      comment: $("#comment").value.trim(),
    };

    form.classList.add("is-sending");
    statusEl.textContent = "Отправляем заявку…";

    try {
      // Заявка уходит на собственную serverless-функцию (/api/send-lead),
      // которая безопасно пересылает её в Telegram. Токен живёт на сервере.
      const res = await fetch("/api/send-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      form.classList.remove("is-sending");

      if (res.ok && json.ok && json.demo) {
        // Локально/без env-переменных — функция в демо-режиме
        statusEl.textContent = "✓ Заявка принята (демо-режим). Задайте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в переменных окружения Vercel.";
        statusEl.classList.add("ok");
        form.reset();
      } else if (res.ok && json.ok) {
        statusEl.textContent = "✓ Спасибо! Заявка отправлена. Мы свяжемся с вами в ближайшее время.";
        statusEl.classList.add("ok");
        form.reset();
      } else {
        throw new Error(json.error || "Ошибка отправки");
      }
    } catch (err) {
      console.error(err);
      form.classList.remove("is-sending");
      statusEl.textContent = "Не удалось отправить. Позвоните нам или напишите в Telegram.";
      statusEl.classList.add("err");
    }
  });

  /* ---------------------- 3D tilt on cards (pointer devices only) ---------------------- */
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (canHover && !prefersReduced) {
    const MAX = 7; // deg
    $$(".dir-card, .mat-card").forEach((card) => {
      let raf = 0;
      const onMove = (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform = `perspective(1000px) rotateY(${px * MAX}deg) rotateX(${-py * MAX}deg)`;
          card.style.setProperty("--mx", (px + 0.5) * 100 + "%");
          card.style.setProperty("--my", (py + 0.5) * 100 + "%");
        });
      };
      card.addEventListener("pointerenter", () => card.classList.add("is-tilting"));
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", () => {
        card.classList.remove("is-tilting");
        if (raf) cancelAnimationFrame(raf);
        card.style.transform = "";
      });
    });
  }

  /* ---------------------- Active nav highlight (skill: Active State) ---------------------- */
  const navLinks = $$(".nav a");
  const linkFor = (id) => navLinks.find((a) => a.getAttribute("href") === "#" + id);
  if (navLinks.length && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          navLinks.forEach((a) => a.classList.remove("is-active"));
          const link = linkFor(en.target.id);
          link && link.classList.add("is-active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["directions", "materials", "projects", "process", "faq"].forEach((id) => {
      const sec = document.getElementById(id);
      sec && obs.observe(sec);
    });
  }

  /* ---------------------- Refresh ScrollTrigger after load ---------------------- */
  window.addEventListener("load", () => { hasGSAP && ScrollTrigger.refresh(); });

  /* ---------------------- Failsafe: never leave content hidden -------------------
     If the page is loaded while the tab is in the background, requestAnimationFrame
     is throttled and GSAP tweens can't advance — content would stay invisible.
     Re-running refresh on focus/visibility (and once after a delay) fixes that. */
  if (hasGSAP) {
    setTimeout(() => ScrollTrigger.refresh(), 1500);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) ScrollTrigger.refresh(); });
    window.addEventListener("pageshow", () => ScrollTrigger.refresh());
  }
});

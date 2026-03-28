/* ============================================================
   A&M ROOFING & REMODELING — main.js
   Minimal JS: modal, mobile menu, form intercept
============================================================ */

(function () {
  'use strict';

  // ── Element refs ──────────────────────────────────────────
  const modalOverlay   = document.getElementById('modal-overlay');
  const modalClose     = document.getElementById('modal-close');
  const hamburger      = document.getElementById('hamburger');
  const mobileMenu     = document.getElementById('mobile-menu');
  const mobileOverlay  = document.getElementById('mobile-overlay');
  const mobileMenuClose = document.getElementById('mobile-menu-close');
  const modalForm      = document.getElementById('modal-form');
  const footerForm     = document.getElementById('footer-form');

  // ── Modal ─────────────────────────────────────────────────
  function openModal() {
    modalOverlay.classList.add('open');
    modalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalClose.focus();
  }

  function closeModal() {
    modalOverlay.classList.remove('open');
    modalOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // All CTA buttons that open the modal
  const ctaBtns = document.querySelectorAll(
    '#nav-cta, #hero-cta, #services-cta, #reviews-cta, #about-cta, #mobile-cta'
  );
  ctaBtns.forEach(btn => btn.addEventListener('click', openModal));

  if (modalClose) modalClose.addEventListener('click', closeModal);

  if (modalOverlay) {
    modalOverlay.addEventListener('click', function (e) {
      if (e.target === modalOverlay) closeModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modalOverlay.classList.contains('open')) closeModal();
  });

  // ── Mobile Menu ───────────────────────────────────────────
  function openMobileMenu() {
    mobileMenu.classList.add('open');
    mobileOverlay.classList.add('show');
    mobileMenu.setAttribute('aria-hidden', 'false');
    hamburger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    mobileMenu.classList.remove('open');
    mobileOverlay.classList.remove('show');
    mobileMenu.setAttribute('aria-hidden', 'true');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (hamburger) hamburger.addEventListener('click', openMobileMenu);
  if (mobileMenuClose) mobileMenuClose.addEventListener('click', closeMobileMenu);
  if (mobileOverlay) mobileOverlay.addEventListener('click', closeMobileMenu);

  // Close mobile menu when a nav link is clicked
  mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMobileMenu);
  });

  // ── Form Intercept (Netlify AJAX) ─────────────────────────
  function handleFormSubmit(form, successId) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const data = new FormData(form);
      try {
        await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(data).toString(),
        });
        form.reset();
        const successEl = document.getElementById(successId);
        if (successEl) {
          successEl.hidden = false;
          successEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } catch (err) {
        console.error('Form submission error:', err);
      }
    });
  }

  if (modalForm)  handleFormSubmit(modalForm, 'modal-form-success');
  if (footerForm) handleFormSubmit(footerForm, 'footer-form-success');

})();

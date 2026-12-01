const sliderCopy = {
  es: { prevSlideMessage: 'Diapositiva anterior', nextSlideMessage: 'Diapositiva siguiente' },
  en: { prevSlideMessage: 'Previous slide', nextSlideMessage: 'Next slide' },
  ca: { prevSlideMessage: 'Diapositiva anterior', nextSlideMessage: 'Diapositiva següent' },
  fr: { prevSlideMessage: 'Diapositive précédente', nextSlideMessage: 'Diapositive suivante' },
};
const language = document.documentElement.lang.split('-')[0];
const a11y = sliderCopy[language] ?? sliderCopy.es;
// Slides
function slides() {
  // Home Gallery
  new window.Swiper('.page.home .gallery .swiper', {
    a11y,
    effect: 'coverflow',
    //grabCursor: true,
    centeredSlides: true,
    slidesPerView: 1,
    loop: true,
    navigation: {
      nextEl: '.gallery .swiper-button-next',
      prevEl: '.gallery .swiper-button-prev',
    },

    coverflowEffect: {
      rotate: 50,
      stretch: 0,
      depth: 100,
      modifier: 1,
      slideShadows: true,
    },

    breakpoints: {
      992: {
        slidesPerView: 3,
      },
    },
  });

  // Testimonial
  new window.Swiper('.page.about .testimonial .swiper', {
    a11y,
    slidesPerView: 1,
    loop: true,
    pagination: {
      el: '.swiper-pagination',
      clickable: true,
    },
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev',
    },
  });

  // Gallery
  document.querySelectorAll('.property-item').forEach(function (galleryEl) {
    const swiperEl = galleryEl.querySelector('.swiper');
    const slidesCount = swiperEl.querySelectorAll('.swiper-slide').length;

    new window.Swiper(swiperEl, {
      a11y,
      slidesPerView: 1,
      //effect: 'fade',
      lazy: true,
      autoplay: slidesCount > 1 ? { delay: 5000 } : false,
      loop: slidesCount > 1,
      navigation: {
        nextEl: galleryEl.querySelector('.swiper-button-next'),
        prevEl: galleryEl.querySelector('.swiper-button-prev'),
      },
    });
  });
}

// Theme interactions; vendor constructors are loaded with defer before DOMContentLoaded.
function initNavigation() {
  // Keep navigation state synchronized for pointer and keyboard input.
  const header = document.querySelector('.header');
  const menu = header.querySelector('[data-open="menu"]');
  const navigation = header.querySelector('.navigation');
  const languageButton = header.querySelector('.language-toggle');
  const languageItem = languageButton.parentElement;

  function setMenu(open) {
    menu.classList.toggle('active', open);
    header.classList.toggle('active', open);
    navigation.classList.toggle('active', open);
    menu.setAttribute('aria-expanded', String(open));
  }

  function setLanguages(open) {
    languageItem.classList.toggle('open-submenu', open);
    languageButton.setAttribute('aria-expanded', String(open));
  }

  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  languageButton.addEventListener('click', () =>
    setLanguages(languageButton.getAttribute('aria-expanded') !== 'true'),
  );
  navigation.querySelectorAll('a').forEach((link) =>
    link.addEventListener('click', () => {
      setMenu(false);
      setLanguages(false);
    }),
  );
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (languageButton.getAttribute('aria-expanded') === 'true') {
      setLanguages(false);
      languageButton.focus();
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!languageItem.contains(event.target)) setLanguages(false);
    if (!header.contains(event.target)) setMenu(false);
  });
  window.matchMedia('(min-width: 1200px)').addEventListener('change', () => setMenu(false));
}
function syncHeader() {
  const fixed = window.scrollY > 300;
  document.body.classList.toggle('fixed', fixed);
  document.querySelector('.header').classList.toggle('fixed', fixed);
}
function initLenis() {
  if (window.lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  window.lenis = new window.Lenis();
  requestAnimationFrame(function raf(time) {
    window.lenis.raf(time);
    requestAnimationFrame(raf);
  });
}

function initWow() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.wow').forEach((parent) => {
    const animationClass = [...parent.classList].find((c) => c.startsWith('fade'));
    if (!animationClass) return;

    if (parent.dataset.wowChildren === '1') return;
    parent.dataset.wowChildren = '1';

    parent.classList.remove('wow', animationClass, 'animated');
    parent.removeAttribute('data-wow-delay');
    parent.removeAttribute('data-wow-duration');

    parent.style.visibility = '';
    parent.style.animationName = '';
    parent.style.animationDelay = '';
    parent.style.animationDuration = '';

    [...parent.children].forEach((child, i) => {
      child.classList.add('wow', animationClass);
      child.setAttribute('data-wow-delay', `${(i + 1) * 0.1}s`);
    });
  });

  new window.WOW().init();
}

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });
  initLenis();
  if (document.querySelector('.wow')) initWow();
  if (document.querySelector('.swiper')) slides();
  document.querySelectorAll('a[data-scroll="true"], .data-scroll a').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
    });
  });
});

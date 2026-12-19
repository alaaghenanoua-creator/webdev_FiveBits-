// Header behavior for the directory pages: sliding underline, scroll shadow, mobile menu.
(() => {
  const header = document.getElementById('siteHeader');
  const nav = document.getElementById('mainNav');
  const bar = document.getElementById('navIndicator');
  const toggle = document.getElementById('menuToggle');
  const menu = document.getElementById('mobileNav');
  const links = [...nav.querySelectorAll('.nav-link')];
  const active = nav.querySelector('.nav-link.active');

  const place = (link, animate) => {
    if (!link || !link.offsetWidth) return;
    bar.classList.toggle('no-anim', !animate);
    bar.style.width = link.offsetWidth + 'px';
    bar.style.transform = `translateX(${link.offsetLeft}px)`;
  };

  // Start under the previously visited link, then slide to the current one
  let previous = null;
  try {
    previous = links[sessionStorage.getItem('isharaNav')];
    sessionStorage.setItem('isharaNav', links.indexOf(active));
  } catch (e) { /* storage blocked: no slide */ }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    place(previous || active, false);
    bar.getBoundingClientRect();
    requestAnimationFrame(() => place(active, true));
  });
  window.addEventListener('resize', () => place(active, false));

  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setMenu = open => {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  window.matchMedia('(min-width: 821px)').addEventListener('change', () => setMenu(false));

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();

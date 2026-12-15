
/* ==========================================================================
   ISHARA — homepage interactions

   This file controls the homepage's interactive behavior:
   1. Mobile menu (open/close)
   2. Navigation highlighting while scrolling (scroll-spy)
   3. Smooth navigation when clicking section links
   4. Reveal animations when elements enter the screen
   5. Small details like the header shadow and current year
   6. Switching directory links depending on whether the user is logged in

   It uses no external libraries and respects reduced-motion preferences.
   ========================================================================== */

(function () {
  'use strict';

  // Add a class to the <html> element so CSS knows JavaScript is running.
  // This allows us to enable JS-dependent styles/animations.
  document.documentElement.classList.add('js');

  // Check whether the user prefers reduced animations in their browser settings.
  // We'll use this later to decide whether to animate or show things immediately.
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


  /* ---------- 1. Mobile menu ---------- */

  // Get the HTML elements that control and contain the mobile menu.
  var header = document.getElementById('siteHeader');
  var toggle = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');

  // A reusable function that closes the mobile menu and resets its state.
  function closeMenu() {
    // Stop if the required elements don't exist.
    if (!toggle || !mobileNav) return;

    // Tell the browser/accessibility tools that the menu is closed.
    toggle.setAttribute('aria-expanded', 'false');

    // Remove the class that makes the menu visible.
    mobileNav.classList.remove('open');
  }

  // Only activate the menu behavior if both elements exist.
  if (toggle && mobileNav) {

    // Clicking the menu button switches the menu between open and closed.
    toggle.addEventListener('click', function () {
      // Read the current state of the menu.
      var open = toggle.getAttribute('aria-expanded') === 'true';

      // Reverse the current state: closed becomes open, open becomes closed.
      toggle.setAttribute('aria-expanded', String(!open));

      // Add/remove the "open" class to make the menu appear or disappear.
      mobileNav.classList.toggle('open', !open);
    });

    // If the user clicks a link inside the mobile menu, close the menu.
    mobileNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });

    // Pressing Escape closes the menu.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });

    // Clicking anywhere outside the header closes the menu.
    document.addEventListener('click', function (e) {
      if (header && !header.contains(e.target)) closeMenu();
    });

    // If the screen becomes desktop-sized, close the mobile menu.
    window.addEventListener('resize', function () {
      if (window.innerWidth > 820) closeMenu();
    });
  }


  /* ---------- 2. Scroll-spy + orange underline indicator ---------- */

  // Get the desktop navigation and the orange underline that moves beneath links.
  var nav = document.getElementById('mainNav');
  var indicator = document.getElementById('navIndicator');

  // Collect all navigation links into an array.
  // If the navigation doesn't exist, use an empty array instead.
  var links = nav
    ? Array.prototype.slice.call(nav.querySelectorAll('.nav-link'))
    : [];

  // For each navigation link, find the section it points to.
  // Remove any invalid/missing section targets from the resulting array.
  var sections = links
    .map(function (l) {
      return document.querySelector(l.getAttribute('href'));
    })
    .filter(Boolean);

  // Stores the ID of the section currently marked as active.
  var currentId = null;

  // Temporarily prevents the scroll-spy from changing the active link
  // while the user is navigating to a section by clicking a link.
  var spyLockUntil = 0;


  // Move the orange underline underneath a specific navigation link.
  function moveIndicator(link, animate) {
    // Stop if the underline or target link doesn't exist.
    if (!indicator || !link) return;

    // Don't position the underline if the navigation is hidden.
    if (nav.offsetParent === null) return;

    // If animation isn't wanted, temporarily disable its CSS transition.
    if (!animate) indicator.classList.add('no-anim');

    // Make the underline match the link's width.
    indicator.style.width = link.offsetWidth + 'px';

    // Move the underline horizontally to the link's position.
    indicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';

    if (!animate) {
      // Force the browser to calculate the new position immediately.
      // This helps it register the position before animations are re-enabled.
      void indicator.offsetWidth;

      // On the next browser frame, allow the underline to animate again.
      requestAnimationFrame(function () {
        indicator.classList.remove('no-anim');
      });
    }
  }


  // Make a section's navigation link active and update the underline.
  function setActive(id, animate) {
    // If this section is already active, there's nothing to update.
    if (id === currentId) return;

    // Remember the new active section.
    currentId = id;

    // Update all desktop navigation links.
    links.forEach(function (link) {
      // Check whether this link points to the active section.
      var isActive = link.getAttribute('href') === '#' + id;

      // Add "active" to the correct link and remove it from the others.
      link.classList.toggle('active', isActive);

      if (isActive) {
        // Mark this as the current page section for accessibility.
        link.setAttribute('aria-current', 'true');

        // Move the orange underline beneath this active link.
        moveIndicator(link, animate !== false);
      } else {
        // Remove the current-section accessibility attribute from other links.
        link.removeAttribute('aria-current');
      }
    });

    // Keep the mobile navigation highlighting in sync with desktop navigation.
    if (mobileNav) {
      Array.prototype.forEach.call(mobileNav.querySelectorAll('a'), function (a) {
        a.classList.toggle('active', a.getAttribute('href') === '#' + id);
      });
    }
  }


  // Detect which homepage section the user is currently scrolling through.
  function spy() {
    // Stop if there are no sections to track.
    if (!sections.length) return;

    // If a link was clicked recently, don't override its active state yet.
    if (Date.now() < spyLockUntil) return;

    // Create an imaginary horizontal line below the header.
    // The line is used to decide which section should currently be active.
    var probe = window.scrollY + header.offsetHeight
      + Math.min(window.innerHeight * 0.28, 230);

    // Start by assuming the first section is active.
    var active = sections[0];

    // Check each section to find the last one whose top has passed the probe.
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) active = sections[i];
    }

    // Hide the orange underline once the user reaches the section after Courses.
    var valuesSection = document.getElementById('values');
    if (indicator && valuesSection) {
      var pastCourses = probe >= valuesSection.offsetTop;
      indicator.style.opacity = pastCourses ? '0' : '1';
    }

    // Update the navigation to match the section we detected.
    setActive(active.id, true);
  }


  // Prevent scroll events from triggering too many updates at once.
  var ticking = false;

  function onScroll() {
    // If an update is already waiting for the next frame, don't schedule another.
    if (ticking) return;
    ticking = true;

    // Run the scroll-related updates just before the browser repaints.
    requestAnimationFrame(function () {
      // Detect the active section and update the navigation.
      spy();

      // Add the "scrolled" class to the header after moving down the page.
      // CSS uses this class for effects like the header shadow.
      if (header) header.classList.toggle('scrolled', window.scrollY > 8);

      // Allow the next scroll update to be scheduled.
      ticking = false;
    });
  }

  // Listen for scrolling. "passive" tells the browser we won't block scrolling.
  window.addEventListener('scroll', onScroll, { passive: true });


  // Reposition the orange underline under whichever link is currently active.
  function reposition() {
    // Find the navigation link that currently has the "active" class.
    var link = links.filter(function (l) {
      return l.classList.contains('active');
    })[0];

    // If an active link exists, reposition the underline without animation.
    if (link) moveIndicator(link, false);
  }

  // Reposition the underline if the browser window changes size.
  window.addEventListener('resize', reposition);

  // Reposition after custom fonts finish loading because link widths may change.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(reposition);
  }

  // Reposition when the page has finished loading its resources.
  window.addEventListener('load', reposition);


  /* ---------- 3. Smooth anchor navigation ---------- */

  // Listen for clicks on links that point to sections within the same page.
  document.addEventListener('click', function (e) {
    // Find the link that was clicked (even if the click was on something inside it).
    var anchor = e.target.closest('a[href^="#"]');

    // If the click wasn't on an internal link, stop here.
    if (!anchor) return;

    // Find the section that the clicked link points to.
    var target = document.querySelector(anchor.getAttribute('href'));

    // Stop if the target section doesn't exist.
    if (!target) return;

    // Temporarily lock the scroll-spy so it doesn't activate every
    // intermediate section while the browser scrolls toward the destination.
    spyLockUntil = Date.now() + (reduceMotion ? 100 : 900);

    // Immediately mark the destination section as active.
    setActive(target.id, true);

    // If the browser supports "scrollend", unlock the scroll-spy
    // as soon as the scrolling finishes.
    if ('scrollend' in window) {
      var done = function () {
        spyLockUntil = 0;
        window.removeEventListener('scrollend', done);
      };

      window.addEventListener('scrollend', done);
    }

    // If the clicked link belongs to the mobile menu, close the menu.
    if (mobileNav && mobileNav.contains(anchor)) closeMenu();
  });


  /* ---------- 4. Scroll reveals ---------- */

  // Find all elements marked to appear when they enter the screen.
  var revealEls = document.querySelectorAll('[data-reveal]');

  // Use IntersectionObserver if supported and the user allows motion.
  if ('IntersectionObserver' in window && !reduceMotion) {

    // Create an observer that watches elements as they enter the viewport.
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {

        // When an element enters the observation area...
        if (entry.isIntersecting) {

          // Add a class that CSS uses to reveal/animate the element.
          entry.target.classList.add('in-view');

          // Stop watching this element after it has appeared once.
          io.unobserve(entry.target);
        }
      });
    }, {
      // Trigger around the point when 12% of the element is visible.
      threshold: 0.12,

      // Shrink the observer area slightly at its bottom edge.
      // This changes when elements are considered to have entered the area.
      rootMargin: '0px 0px -8% 0px'
    });

    // Tell the observer to watch every element marked with data-reveal.
    revealEls.forEach(function (el) {
      io.observe(el);
    });

  } else {
    // If animations aren't supported or should be reduced,
    // make everything visible immediately instead.
    revealEls.forEach(function (el) {
      el.classList.add('in-view');
    });
  }


  /* ---------- 5. Small niceties ---------- */

  // Automatically display the current year in the footer.
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());


  /* ---------- 6. Directory links for signed-in members ---------- */

  // Check whether the user currently has a login session.
  function isSignedIn() {
    try {
      // Prefer the project's authentication system if it is available.
      if (window.IsharaPublicAuth) {
        var s = window.IsharaPublicAuth.getSession();
        return !!(s && s.user_id);
      }

      // Otherwise, try reading the session from browser storage.
      // Check sessionStorage first, then localStorage.
      var raw = sessionStorage.getItem('ishara.session')
        || localStorage.getItem('ishara.session');

      // Stored data is text, so convert it from JSON into a JS object.
      var data = raw ? JSON.parse(raw) : null;

      // Return true if a user ID exists, otherwise false.
      return !!(data && data.user_id);

    } catch (e) {
      // If reading/parsing the session fails, safely treat the user as logged out.
      return false;
    }
  }


  // Update directory links to point to public or member-only versions.
  function updateMemberLinks() {
    // Check the login status once before processing the links.
    var signedIn = isSignedIn();

    // Find every link that has a member-specific destination.
    document.querySelectorAll('[data-user-href]').forEach(function (a) {

      // Save the original public destination the first time we encounter this link.
      // Don't overwrite it later when the href switches to the member destination.
      if (!a.hasAttribute('data-public-href')) {
        a.setAttribute('data-public-href', a.getAttribute('href'));
      }

      // Choose the destination based on whether the user is logged in.
      a.setAttribute(
        'href',
        signedIn
          ? a.getAttribute('data-user-href')       // Logged in → member page
          : a.getAttribute('data-public-href')    // Logged out → public page
      );
    });
  }

  // Update the links immediately when this script runs.
  updateMemberLinks();

  // Re-check the login state when the page is shown/restored.
  window.addEventListener('pageshow', updateMemberLinks);

  // Re-check if storage changes in another tab (for example, login/logout).
  window.addEventListener('storage', updateMemberLinks);


  // ---------- Initial state ----------

  // Detect the current section as soon as the script runs.
  spy();

  // Make sure the orange underline starts in the correct position.
  reposition();

})();

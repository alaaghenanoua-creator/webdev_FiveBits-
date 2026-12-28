/* ============================================================
   ISHARA — Shared dashboard shell
   Sidebar + header + routed main content. One implementation is
   reused by every role dashboard.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const SIDEBAR_KEY = "ishara.sidebar.collapsed";
  const DEMO_BANNER_KEY = "ishara.demo-banner.dismissed";

  let config = null;
  let user = null;
  let currentRoute = "";
  let pageRoot = null;
  let sidebarEl = null;
  let headerEl = null;
  let notifBtn = null;
  let notifPanel = null;
  let notifWrap = null;
  let dirty = false;
  let booted = false;
  let pageBound = false;

  function esc(value) { return U.escapeHtml(value); }

  function defaultRoute() {
    const nav = config.nav || [];
    for (let i = 0; i < nav.length; i++) {
      if (config.pages[nav[i].route]) return nav[i].route;
    }
    return Object.keys(config.pages)[0];
  }

  function readSidebarState() {
    try { return localStorage.getItem(SIDEBAR_KEY) === "1"; }
    catch (error) { return false; }
  }

  function writeSidebarState(collapsed) {
    try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0"); }
    catch (error) { /* noop */ }
  }

  function isDemoBannerDismissed() {
    try { return sessionStorage.getItem(DEMO_BANNER_KEY) === "1"; }
    catch (error) { return false; }
  }

  function dismissDemoBanner() {
    try { sessionStorage.setItem(DEMO_BANNER_KEY, "1"); }
    catch (error) { /* noop */ }
  }

  function navItem(item, active) {
    return '<a class="nav-item ' + (active ? "is-active" : "") + '" href="#' + esc(item.route) + '" ' +
      'data-route="' + esc(item.route) + '" data-tooltip="' + esc(item.label) + '" ' +
      'aria-label="' + esc(item.label) + '"' +
      (active ? ' aria-current="page"' : '') + '>' +
      '<span class="nav-icon">' + icon(item.icon || "circle", 19) + '</span>' +
      '<span class="nav-label">' + esc(item.label) + '</span>' +
      '<span class="nav-badge hidden" data-nav-badge="' + esc(item.route) + '"></span>' +
    '</a>';
  }

  function buildSidebar() {
    const active = currentRoute;
    return '<div class="sidebar-brand">' +
        '<a class="brand-link" href="../../index.html" aria-label="Ishara home">' +
          '<span class="brand-mark"><img src="../../assets/brand/logo.png" alt="" width="34" height="34"></span>' +
          '<span><span class="brand-wordmark">Ishara</span>' +
          '<span class="brand-tagline">Inclusive access</span></span>' +
        '</a>' +
        '<button type="button" class="sidebar-collapse" id="sidebar-collapse" aria-label="Collapse sidebar" ' +
          'aria-expanded="true">' + icon("chevrons-left", 15) + '</button>' +
      '</div>' +
      '<nav class="sidebar-nav" aria-label="' + esc(config.roleLabel) + ' navigation">' +
        '<div class="nav-section-label">Menu</div>' +
        '<ul class="nav-list">' +
          (config.nav || []).map(function (item) { return "<li>" + navItem(item, item.route === active) + "</li>"; }).join("") +
        '</ul>' +
      '</nav>' +
      '<div class="sidebar-footer">' +
        '<div class="nav-section-label">Support</div>' +
        '<ul class="nav-list">' +
          '<li><a class="nav-item ' + (active === "help" ? "is-active" : "") + '" href="#help" data-route="help" data-tooltip="Help &amp; Support" aria-label="Help &amp; Support"' +
            (active === "help" ? ' aria-current="page"' : '') + '>' +
            '<span class="nav-icon">' + icon("help", 19) + '</span><span class="nav-label">Help &amp; Support</span>' +
            '<span class="nav-badge hidden" data-nav-badge="help"></span></a></li>' +
          '<li><button type="button" class="nav-item" id="logout-btn" data-tooltip="Log out" aria-label="Log out">' +
            '<span class="nav-icon">' + icon("logout", 19) + '</span><span class="nav-label">Log out</span>' +
          '</button></li>' +
        '</ul>' +
        '<div class="sidebar-demo" data-tooltip="Seeded demo data"><span>Demo workspace</span></div>' +
      '</div>';
  }

  function buildHeader() {
    const nav = (config.headerNav || []).map(function (item) {
      const href = item.href || ("#" + item.route);
      return '<a href="' + esc(href) + '"' + (item.ariaLabel ? ' aria-label="' + esc(item.ariaLabel) + '"' : '') + '>' +
        (item.icon ? icon(item.icon, 17) : '') + '<span>' + esc(item.label) + '</span></a>';
    }).join("");
    const profileRoute = config.profileRoute || "profile";
    return '<button type="button" class="icon-btn menu-toggle" id="menu-toggle" aria-label="Open navigation" aria-expanded="false">' +
        icon("menu", 20) + '</button>' +
      '<nav class="header-nav" aria-label="Quick links">' + nav + '</nav>' +
      '<div class="header-actions">' +
        '<div class="notif-wrap" id="notif-wrap">' +
          '<button type="button" class="icon-btn" id="notif-btn" aria-label="Notifications" aria-expanded="false" aria-controls="notif-panel">' +
            icon("bell", 19) + '</button>' +
          '<div class="notif-panel" id="notif-panel" hidden></div>' +
        '</div>' +
        '<a class="header-user" id="header-user" href="#' + esc(profileRoute) + '" aria-label="Open your profile">' +
          '<span id="header-user-inner"></span>' +
          '<span class="chevron">' + icon("chevron-down", 15) + '</span>' +
        '</a>' +
      '</div>';
  }

  function renderHeaderUser() {
    if (!headerEl) return;
    const inner = headerEl.querySelector("#header-user-inner");
    if (!inner) return;
    inner.innerHTML = ui.avatar(user, 32) +
      '<span class="header-user-name">' + esc(user.full_name || "Account") + '</span>';
    const link = headerEl.querySelector("#header-user");
    if (link) link.setAttribute("aria-label", "Open " + (user.full_name || "your") + " profile");
  }

  function updateNavBadges() {
    if (!sidebarEl || !config.badges) return;
    (config.nav || []).forEach(function (item) {
      const badge = sidebarEl.querySelector('[data-nav-badge="' + item.route + '"]');
      if (!badge) return;
      let value = null;
      try { value = config.badges(item.route, user); } catch (error) { value = null; }
      const link = badge.closest(".nav-item");
      if (value == null || Number(value) === 0) {
        badge.classList.add("hidden");
        badge.classList.remove("is-alert");
        badge.textContent = "";
        if (link) link.setAttribute("aria-label", item.label);
      } else {
        badge.classList.remove("hidden");
        badge.classList.toggle("is-alert", Number(value) > 0);
        badge.textContent = String(value);
        badge.setAttribute("aria-label", String(value) + " pending");
        if (link) link.setAttribute("aria-label", item.label + ", " + value + " pending");
      }
    });
  }

  function updateBell() {
    if (!notifBtn) return;
    const count = ISHARA.services.notification.unreadCount(user.user_id);
    const existing = notifBtn.querySelector(".notif-dot");
    if (existing) existing.remove();
    notifBtn.setAttribute("aria-label", "Notifications" + (count ? " (" + count + " unread)" : ""));
    notifBtn.classList.toggle("is-active", count > 0);
    if (count > 0) {
      const dot = document.createElement("span");
      dot.className = "notif-dot";
      dot.setAttribute("aria-hidden", "true");
      notifBtn.appendChild(dot);
    }
    if (notifPanel && !notifPanel.hidden) renderNotifications();
  }

  function renderNotifications() {
    if (!notifPanel) return;
    const list = ISHARA.services.notification.getForUser(user.user_id, { limit: 8 });
    const unread = ISHARA.services.notification.unreadCount(user.user_id);
    let body;
    if (!list.length) {
      body = '<div class="notif-empty">' + icon("bell", 22) + '<div>You have no notifications yet.</div></div>';
    } else {
      body = '<ul class="notif-list">' + list.map(function (item) {
        return '<li><button type="button" class="notif-item ' + (item.read ? "" : "is-unread") + '" ' +
          'data-notif-id="' + esc(item.notification_id) + '" ' +
          'data-notif-link="' + esc(item.link || "") + '">' +
          '<span class="notif-icon">' + icon(ui.notificationIcon(item.type), 16) + '</span>' +
          '<span class="notif-content">' +
            '<span class="notif-title">' + esc(item.title) + '</span>' +
            '<span class="notif-msg">' + esc(item.message) + '</span>' +
            '<span class="notif-time">' + esc(U.relativeTime(item.created_at)) + '</span>' +
          '</span></button></li>';
      }).join("") + '</ul>';
    }
    notifPanel.innerHTML =
      '<div class="notif-head"><h2>Notifications</h2>' +
        (unread ? '<button type="button" class="btn btn-secondary btn-sm" data-mark-all-read>Mark all read</button>' : '') +
      '</div>' + body +
      (list.length ? '<div style="padding:8px 10px;border-top:1px solid var(--line-soft);background:var(--surface)">' +
        '<p class="xs faint" style="text-align:center">' + unread + ' unread</p></div>' : '');
  }

  function openNotifications() {
    if (!notifPanel) return;
    renderNotifications();
    notifPanel.hidden = false;
    notifBtn.setAttribute("aria-expanded", "true");
    setTimeout(function () {
      document.addEventListener("click", outsideNotifications);
    }, 0);
  }

  function closeNotifications() {
    if (!notifPanel) return;
    notifPanel.hidden = true;
    if (notifBtn) notifBtn.setAttribute("aria-expanded", "false");
    document.removeEventListener("click", outsideNotifications);
  }

  function outsideNotifications(event) {
    if (notifWrap && !notifWrap.contains(event.target)) closeNotifications();
  }

  function openMobileSidebar() {
    document.documentElement.classList.add("sidebar-open");
    const overlay = document.getElementById("sidebar-overlay");
    if (overlay) { overlay.hidden = false; requestAnimationFrame(function () { overlay.classList.add("is-visible"); }); }
    const toggle = document.getElementById("menu-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", "true");
  }

  function closeMobileSidebar() {
    document.documentElement.classList.remove("sidebar-open");
    const overlay = document.getElementById("sidebar-overlay");
    if (overlay) {
      overlay.classList.remove("is-visible");
      setTimeout(function () { overlay.hidden = true; }, 180);
    }
    const toggle = document.getElementById("menu-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  function isTypingInPage() {
    const active = document.activeElement;
    if (!active || !pageRoot || !pageRoot.contains(active)) return false;
    const tag = active.tagName.toLowerCase();
    if (tag === "textarea" || tag === "select") return true;
    if (tag === "input" && active.type !== "button" && active.type !== "submit") return true;
    return false;
  }

  function renderNotices() {
    let html = "";
    if (!isDemoBannerDismissed()) {
      html += ui.banner({
        id: "demo-banner",
        tone: "info",
        icon: "info",
        title: "Demo workspace",
        message: "These records are seeded sample data for the frontend prototype, not production data.",
        dismissible: true
      });
    }
    if (config.notices) {
      const notices = config.notices(user) || [];
      notices.forEach(function (notice) {
        html += ui.banner({
          tone: notice.tone || "info",
          icon: notice.icon,
          title: notice.title,
          message: notice.message,
          action: notice.action
        });
      });
    }
    return '<div class="notice-stack" id="notice-stack">' + html + '</div>';
  }

  function buildContext() {
    return {
      get user() { return user; },
      role: config.role,
      get route() { return currentRoute; },
      go: go,
      refresh: refreshPage
    };
  }

  function renderPage(options) {
    const opts = options || {};
    refreshUser();
    const page = config.pages[currentRoute];
    if (!page) {
      pageRoot.innerHTML = ui.emptyState({
        icon: "compass",
        title: "Page not found",
        message: "This section is not available.",
        action: { label: "Go to overview", route: defaultRoute() }
      });
      return;
    }
    const scrollY = window.scrollY;
    let content;
    try {
      content = page.render(buildContext());
    } catch (error) {
      console.error("[ISHARA] Page render failed", error);
      content = ui.emptyState({
        icon: "alert",
        title: "Something went wrong",
        message: "This section could not be displayed. Please try again.",
        action: { label: "Try again", attrs: 'data-action="retry"' }
      });
    }
    pageRoot.innerHTML = renderNotices() + '<div class="page-content">' + content + '</div>';
    document.title = (page.title || config.roleLabel) + " — Ishara";
    updateNavActive();
    renderHeaderUser();
    updateBell();
    updateNavBadges();
    if (page.mount) {
      try { page.mount(pageRoot, buildContext()); }
      catch (error) {
        console.error("[ISHARA] Page mount failed", error);
        ui.toast({ type: "error", title: "Something went wrong", message: "This section could not be fully initialised." });
      }
    }
    bindPageDelegation();
    dirty = false;
    if (opts.preserveScroll) window.scrollTo({ top: scrollY, behavior: "auto" });
    else window.scrollTo({ top: 0, behavior: "auto" });
  }

  function refreshPage() {
    renderPage({ preserveScroll: true });
  }

  function updateNavActive() {
    if (!sidebarEl) return;
    sidebarEl.querySelectorAll(".nav-item[data-route]").forEach(function (link) {
      const active = link.getAttribute("data-route") === currentRoute;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function bindPageDelegation() {
    if (pageBound) return;
    pageBound = true;
    pageRoot.addEventListener("click", function (event) {
      const dismiss = event.target.closest("[data-banner-dismiss]");
      if (dismiss) {
        const banner = dismiss.closest(".banner");
        if (banner) {
          if (banner.id === "demo-banner") dismissDemoBanner();
          banner.remove();
        }
        return;
      }
      const routeBtn = event.target.closest("[data-route]");
      if (routeBtn) {
        event.preventDefault();
        go(routeBtn.getAttribute("data-route"));
        return;
      }
      const retry = event.target.closest('[data-action="retry"]');
      if (retry) {
        event.preventDefault();
        renderPage();
      }
    });
  }

  function refreshUser() {
    const fresh = ISHARA.integration.getCurrentUser(config.role);
    if (fresh) user = fresh;
  }

  function go(route) {
    if (!config.pages[route]) return;
    closeMobileSidebar();
    closeNotifications();
    if (route === currentRoute) {
      renderPage();
      return;
    }
    if (location.hash === "#" + route) {
      currentRoute = route;
      renderPage();
    } else {
      location.hash = route;
    }
  }

  function routeChanged(track) {
    const raw = (location.hash || "").replace(/^#\/?/, "");
    const target = config.pages[raw] ? raw : defaultRoute();
    if (raw !== target) {
      try { history.replaceState(null, "", "#" + target); } catch (error) { location.hash = target; }
    }
    currentRoute = target;
    renderPage();
    if (track !== false) {
      const tracked = ISHARA.services.analytics.trackPageView(config.role, currentRoute);
      if (config.role === "admin" && currentRoute === "overview") {
        Promise.resolve(tracked).then(refreshAdminAnalytics).then(function () {
          if (config.role === "admin" && currentRoute === "overview") renderPage({ preserveScroll: true });
        });
      }
    }
  }

  function isAccessAllowed(currentUser) {
    if (!currentUser) return false;
    if (config.access) return config.access(currentUser);
    if (config.role === "interpreter-teacher") {
      return currentUser.roles.indexOf("interpreter") !== -1 && currentUser.roles.indexOf("teacher") !== -1;
    }
    if (config.role === "service-provider") return currentUser.roles.indexOf("service_provider") !== -1;
    return currentUser.roles.indexOf(config.role) !== -1;
  }

  function renderAccessDenied() {
    const roleLabel = config.roleLabel || "required";
    const defaultId = ISHARA.integration.DEV_ROLE_USERS[config.role];
    const defaultUser = defaultId ? ISHARA.services.user.getById(defaultId) : null;
    const roles = user ? user.roles : [];
    document.body.innerHTML =
      '<main class="access-denied">' +
        '<div class="access-card">' +
          '<div class="brand-mark">' + icon("hand", 24) + '</div>' +
          '<h1>' + (user ? "This is not your dashboard" : "No current user") + '</h1>' +
          '<p>' + (user
            ? 'This dashboard is for the <strong>' + esc(roleLabel) + '</strong> role. You are signed in as <strong>' + esc(user.full_name) + '</strong>.'
            : 'The dashboard did not receive a current user. The future authentication system should provide one before this page loads.') + '</p>' +
          (user ? '<div class="access-roles">' + roles.map(function (role) {
            return '<span class="badge badge-neutral badge-no-dot">' + esc(U.roleLabel(role)) + '</span>';
          }).join("") + '</div>' : '') +
          '<div class="mt-4">' +
            '<a class="btn btn-outline" href="../../launcher.html">Development launcher</a>' +
            (defaultUser && (!user || user.user_id !== defaultId)
              ? '<a class="btn btn-primary" href="?as=' + esc(defaultUser.user_id) + '">Open as ' + esc(defaultUser.full_name) + '</a>'
              : '') +
          '</div>' +
          '<p class="xs faint mt-4">Development note: use <code>?as=&lt;user_id&gt;</code> to preview another account, or connect the auth module.</p>' +
        '</div>' +
      '</main>';
    document.title = "Access restricted — Ishara";
  }

  function bindShell() {
    document.getElementById("sidebar-collapse").addEventListener("click", function () {
      const collapsed = document.documentElement.classList.toggle("sidebar-collapsed");
      writeSidebarState(collapsed);
      this.setAttribute("aria-expanded", collapsed ? "false" : "true");
      this.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    });
    const menuToggle = document.getElementById("menu-toggle");
    if (menuToggle) menuToggle.addEventListener("click", openMobileSidebar);
    const overlay = document.getElementById("sidebar-overlay");
    if (overlay) overlay.addEventListener("click", closeMobileSidebar);

    sidebarEl.addEventListener("click", function (event) {
      const link = event.target.closest('a[href^="#"]');
      if (link) closeMobileSidebar();
    });

    notifBtn = document.getElementById("notif-btn");
    notifPanel = document.getElementById("notif-panel");
    notifWrap = document.getElementById("notif-wrap");
    if (notifBtn) {
      notifBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        if (notifPanel.hidden) openNotifications();
        else closeNotifications();
      });
    }
    if (notifPanel) {
      notifPanel.addEventListener("click", async function (event) {
        const markAll = event.target.closest("[data-mark-all-read]");
        if (markAll) {
          try {
            await saveDashboardNotificationRead();
            renderNotifications();
            updateBell();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not update notifications", message: error.message });
          }
          return;
        }
        const item = event.target.closest("[data-notif-id]");
        if (item) {
          try {
            await saveDashboardNotificationRead(item.getAttribute("data-notif-id"));
          } catch (error) {
            ui.toast({ type: "error", title: "Could not update notification", message: error.message });
            return;
          }
          const link = item.getAttribute("data-notif-link");
          closeNotifications();
          updateBell();
          if (link) {
            const route = link.replace(/^#\/?/, "");
            if (config.pages[route]) go(route);
          }
        }
      });
    }

    const logout = document.getElementById("logout-btn");
    if (logout) {
      logout.addEventListener("click", function () {
        ui.confirm({
          title: "Sign out of ISHARA?",
          message: '<p>You will be returned to the sign-in page.</p>',
          kicker: "Sign out",
          confirmLabel: "Sign out",
          cancelLabel: "Stay signed in"
        }).then(function (ok) {
          if (ok) ISHARA.integration.logout();
        });
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeMobileSidebar();
        closeNotifications();
      }
    });

    document.addEventListener("focusout", function () {
      if (!dirty) return;
      setTimeout(function () {
        if (!dirty) return;
        if (ui.isModalOpen() || isTypingInPage()) return;
        dirty = false;
        renderPage({ preserveScroll: true });
      }, 160);
    });

    ISHARA.bus.on("db:changed", function (event) {
      refreshUser();
      renderHeaderUser();
      updateBell();
      updateNavBadges();
      if (event && event.source === "external") {
        if (ui.isModalOpen() || isTypingInPage()) dirty = true;
        else renderPage({ preserveScroll: true });
      }
    });

    ISHARA.bus.on("modal:closed", function () {
      if (dirty) {
        dirty = false;
        renderPage({ preserveScroll: true });
      }
    });

    window.addEventListener("hashchange", function () {
      routeChanged(true);
    });
  }

  async function init(options) {
    try {
      await loadDashboardUserData();
    } catch (error) {
      const root = document.getElementById("page-root");
      if (root) {
        root.replaceChildren();
        const message = document.createElement("p");
        message.textContent = "Could not load your account data. " + error.message;
        const retry = document.createElement("button");
        retry.textContent = "Retry";
        retry.addEventListener("click", function () { window.location.reload(); });
        root.append(message, retry);
      }
      return;
    }
    config = options || {};
    user = ISHARA.integration.getCurrentUser(config.role);
    if (!isAccessAllowed(user)) {
      renderAccessDenied();
      return;
    }
    if (config.pageFactories) {
      const ctx = buildContext();
      config.pages = {};
      Object.keys(config.pageFactories).forEach(function (route) {
        config.pages[route] = config.pageFactories[route](ctx);
      });
    }
    const collapsed = readSidebarState();
    document.documentElement.classList.toggle("sidebar-collapsed", collapsed);
    const app = document.getElementById("app");
    app.innerHTML =
      '<aside class="sidebar" id="sidebar" aria-label="' + esc(config.roleLabel) + ' sidebar">' +
        buildSidebar() +
      '</aside>' +
      '<div class="sidebar-overlay" id="sidebar-overlay" hidden></div>' +
      '<div class="app-body">' +
        '<header class="topbar" id="topbar">' + buildHeader() + '</header>' +
        '<main class="main" id="main-content" tabindex="-1">' +
          '<div class="page" id="page-root"></div>' +
        '</main>' +
      '</div>';
    sidebarEl = document.getElementById("sidebar");
    headerEl = document.getElementById("topbar");
    pageRoot = document.getElementById("page-root");
    const collapseBtn = document.getElementById("sidebar-collapse");
    if (collapseBtn) {
      collapseBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      collapseBtn.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    }
    bindShell();
    routeChanged(true);
    booted = true;
  }

  ISHARA.layout = {
    init: init,
    refreshPage: function () { renderPage({ preserveScroll: true }); },
    go: go,
    isBooted: function () { return booted; }
  };
})();

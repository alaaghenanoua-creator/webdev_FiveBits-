/* ============================================================
   ISHARA — Current user integration
   ------------------------------------------------------------
   Dashboards start after sign-in. This module is the single seam
   where the future authentication system supplies the current user.
   It must never contain passwords or session destruction.

   Development usage:
     ?as=<user_id>            open any dashboard as that sample user
     ISHARA.integration.provideCurrentUser(user)
                               replacement for the dev lookup
   ============================================================ */
(function () {
  "use strict";

  ISHARA.integration = ISHARA.integration || {};

  const DEV_ROLE_USERS = {
    customer: "cust-001",
    interpreter: "inter-001",
    teacher: "teach-001",
    service_provider: "serv-001",
    "service-provider": "serv-001",
    "interpreter-teacher": "inter-002",
    interpreter_teacher: "inter-002",
    admin: "admin-001"
  };

  let providedUser = null;
  let logoutHandler = null;
  let emailHandler = null;
  let passwordHandler = null;

  function hydrate(user) {
    if (!user) return null;
    const storedAccount = ISHARA.services.user.getById(user.user_id);
    const base = {
      user_id: user.user_id,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      created_at: user.created_at,
      account_status: user.account_status,
      roles: (user.roles || []).slice(),
      gender: user.gender || null,
      profile_picture: storedAccount && storedAccount.profile_picture || user.profile_picture || null
    };
    return Object.assign(base, ISHARA.services.profile.getProfileFor(base));
  }

  function fromQuery() {
    try {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("as");
      if (!id) return null;
      const user = ISHARA.services.user.getById(id);
      return user ? hydrate(user) : null;
    } catch (error) {
      return null;
    }
  }

  function fromBoot() {
    if (window.ISHARA_BOOT_USER && window.ISHARA_BOOT_USER.user_id) {
      const user = ISHARA.services.user.getById(window.ISHARA_BOOT_USER.user_id);
      return user ? hydrate(user) : null;
    }
    return null;
  }

  function getCurrentUser(fallbackRole) {
    if (providedUser) return hydrate(providedUser);
    const queryUser = fromQuery();
    if (queryUser) return queryUser;
    const bootUser = fromBoot();
    if (bootUser) return bootUser;
    const fallbackId = DEV_ROLE_USERS[fallbackRole];
    if (fallbackId) {
      const user = ISHARA.services.user.getById(fallbackId);
      if (user) return hydrate(user);
    }
    return null;
  }

  function provideCurrentUser(user) {
    providedUser = user || null;
    return providedUser;
  }

  function registerAuthHooks(hooks) {
    const h = hooks || {};
    if (h.logout) logoutHandler = h.logout;
    if (h.emailChange) emailHandler = h.emailChange;
    if (h.passwordChange) passwordHandler = h.passwordChange;
    if (h.currentUser) providedUser = h.currentUser;
  }

  function logout() {
    if (logoutHandler) return logoutHandler();
    if (ISHARA.ui && ISHARA.ui.toast) {
      ISHARA.ui.toast({
        type: "info",
        title: "Logout hook called",
        message: "Authentication is handled by the separate auth module. No session was destroyed in this prototype."
      });
    } else {
      console.info("[ISHARA] Logout hook called. Connect the authentication module here.");
    }
    return { status: "integration-required" };
  }

  function requestEmailChange(newEmail) {
    if (emailHandler) return emailHandler(newEmail);
    return {
      status: "integration-required",
      message: "Email changes require the authentication module. The request was not applied in this prototype."
    };
  }

  function requestPasswordChange() {
    if (passwordHandler) return passwordHandler();
    return {
      status: "integration-required",
      message: "Password changes require the authentication module. No password was stored or changed."
    };
  }

  function requestSecurityChange(action) {
    const labels = {
      two_factor: "Two-factor authentication",
      sign_out_all: "Signing out all sessions"
    };
    return {
      status: "integration-required",
      message: (labels[action] || "This security change") + " is managed by the authentication module. The request was not applied in this prototype."
    };
  }

  function getDevUserIds() { return Object.assign({}, DEV_ROLE_USERS); }

  ISHARA.integration = {
    DEV_ROLE_USERS: DEV_ROLE_USERS,
    getCurrentUser: getCurrentUser,
    provideCurrentUser: provideCurrentUser,
    registerAuthHooks: registerAuthHooks,
    logout: logout,
    requestEmailChange: requestEmailChange,
    requestPasswordChange: requestPasswordChange,
    requestSecurityChange: requestSecurityChange,
    getDevUserIds: getDevUserIds,
    _hydrate: hydrate
  };
})();

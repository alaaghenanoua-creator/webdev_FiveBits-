/* ============================================================
   ISHARA — Public data contracts
   ------------------------------------------------------------
   The public-site team imports these functions. They return safe,
   sanitized records only. Private document references are never
   exposed. Unapproved accounts and courses return null / are omitted.
   ============================================================ */
(function () {
  "use strict";

  /**
   * Safe public profile for any user.
   * @param {string} userId
   * @returns {{user: object, interpreter: object|null, teacher: object|null, provider: object|null}|null}
   */
  function getUserProfile(userId) {
    return ISHARA.services.profile.getUserProfile(userId);
  }

  /**
   * Approved interpreter profile.
   * @param {string} userId
   */
  function getInterpreterById(userId) {
    return ISHARA.services.profile.getPublicInterpreter(userId);
  }

  /** All approved interpreters. */
  function getAllApprovedInterpreters() {
    return ISHARA.services.profile.getApprovedInterpreters();
  }

  /** Approved teacher profile. */
  function getTeacherById(userId) {
    return ISHARA.services.profile.getPublicTeacher(userId);
  }

  /** All approved teachers. */
  function getAllApprovedTeachers() {
    return ISHARA.services.profile.getApprovedTeachers();
  }

  /** Approved service-provider profile (organization). */
  function getServiceProviderById(userId) {
    return ISHARA.services.profile.getPublicProvider(userId);
  }

  /** All approved service providers. */
  function getAllApprovedServiceProviders() {
    return ISHARA.services.profile.getApprovedProviders();
  }

  /**
   * Approved course by ID. Returns null for unapproved or rejected
   * courses so a public page can never list them accidentally.
   */
  function getCourseById(courseId) {
    const course = ISHARA.services.course.getCourseById(courseId);
    return ISHARA.services.course.getPublicCourse(course);
  }

  /** Approved, publicly listable courses. */
  function getApprovedCourses(options) {
    return ISHARA.services.course.getPublicCourses(options);
  }

  /** Working hours and methods for a provider. */
  function getProviderAvailability(providerId) {
    return ISHARA.services.availability.getWorkingSummary(providerId, "provider");
  }

  /** Verification status for an account ('approved'|'pending'|'rejected'|'not_required'). */
  function getVerificationStatus(userId) {
    return ISHARA.services.profile.getVerificationStatus(userId);
  }

  /**
   * Search approved interpreters.
   * @param {{query?:string, method?:string, location?:string, language?:string, gender?:string}} filters
   */
  function searchInterpreters(filters) {
    const f = filters || {};
    const q = (f.query || "").toLowerCase().trim();
    return getAllApprovedInterpreters().filter(function (interpreter) {
      if (f.method && interpreter.service_methods.indexOf(f.method) === -1) return false;
      if (f.gender && interpreter.gender !== f.gender) return false;
      if (f.language) {
        const lang = f.language.toLowerCase();
        if (!interpreter.languages.some(function (item) { return item.toLowerCase().indexOf(lang) !== -1; })) return false;
      }
      if (f.location) {
        const loc = f.location.toLowerCase();
        const city = (interpreter.location && interpreter.location.city || "").toLowerCase();
        const country = (interpreter.location && interpreter.location.country || "").toLowerCase();
        if (city.indexOf(loc) === -1 && country.indexOf(loc) === -1) return false;
      }
      if (q) {
        const haystack = [
          interpreter.full_name, interpreter.bio,
          interpreter.location && interpreter.location.city,
          interpreter.location && interpreter.location.country
        ].concat(interpreter.languages).join(" ").toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  /** Search approved courses. */
  function searchCourses(filters) {
    const f = filters || {};
    const q = (f.query || "").toLowerCase().trim();
    return getApprovedCourses().filter(function (course) {
      if (f.type && course.course_type !== f.type) return false;
      if (q) {
        const haystack = (course.title + " " + course.description + " " + course.creator_name).toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  /** Counts safe to show on public pages. */
  function getPublicStats() {
    return {
      interpreters: getAllApprovedInterpreters().length,
      teachers: getAllApprovedTeachers().length,
      providers: getAllApprovedServiceProviders().length,
      courses: getApprovedCourses().length
    };
  }

  ISHARA.publicData = {
    getUserProfile: getUserProfile,
    getInterpreterById: getInterpreterById,
    getAllApprovedInterpreters: getAllApprovedInterpreters,
    getTeacherById: getTeacherById,
    getAllApprovedTeachers: getAllApprovedTeachers,
    getServiceProviderById: getServiceProviderById,
    getAllApprovedServiceProviders: getAllApprovedServiceProviders,
    getCourseById: getCourseById,
    getApprovedCourses: getApprovedCourses,
    getProviderAvailability: getProviderAvailability,
    getVerificationStatus: getVerificationStatus,
    searchInterpreters: searchInterpreters,
    searchCourses: searchCourses,
    getPublicStats: getPublicStats
  };
})();

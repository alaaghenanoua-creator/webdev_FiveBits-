/* ============================================================
   ISHARA — Profile service
   Read/write role profiles and expose safe public data for the
   future public pages. Private document references never leave
   this module's public getters.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  function db() { return ISHARA.store.get(); }

  function pick(obj, keys) {
    const out = {};
    keys.forEach(function (key) {
      if (obj[key] !== undefined) out[key] = obj[key];
    });
    return out;
  }

  function getCustomer(userId) {
    const profile = db().customers.find(function (c) { return c.user_id === userId; }) || null;
    if (!profile || profile.communication != null || profile.comm_pref == null) return profile;
    return Object.assign({}, profile, { communication: profile.comm_pref });
  }
  function getInterpreter(userId) {
    return db().interpreters.find(function (c) { return c.user_id === userId; }) || null;
  }
  function getTeacher(userId) {
    return db().teachers.find(function (c) { return c.user_id === userId; }) || null;
  }
  function getProvider(userId) {
    return db().providers.find(function (c) { return c.user_id === userId; }) || null;
  }

  function updateIdentityIn(dbRef, userId, patch) {
    const user = dbRef.users.find(function (u) { return u.user_id === userId; });
    if (!user) return null;
    if (patch.full_name && String(patch.full_name).trim()) user.full_name = String(patch.full_name).trim();
    if (patch.phone !== undefined) user.phone = String(patch.phone).trim();
    return user;
  }

  function updateCustomerIn(dbRef, userId, patch) {
    const profile = dbRef.customers.find(function (c) { return c.user_id === userId; });
    if (!profile) return null;
    const allowed = pick(patch, ["profile_picture", "location", "address", "bio",
      "sign_language", "other_languages", "communication", "reading_writing",
      "accessibility_needs", "interpreter_needs", "emergency_contact"]);
    ["other_languages", "accessibility_needs", "interpreter_needs"].forEach(function (key) {
      if (allowed[key] === undefined) return;
      const values = Array.isArray(allowed[key]) ? allowed[key] : String(allowed[key] || "").split(",");
      allowed[key] = values.map(function (value) { return String(value).trim(); }).filter(Boolean);
    });
    if (allowed.communication !== undefined) delete profile.comm_pref;
    if (allowed.emergency_contact !== undefined && allowed.emergency_contact) {
      allowed.emergency_contact = {
        name: String(allowed.emergency_contact.name || "").trim(),
        relation: String(allowed.emergency_contact.relation || "").trim(),
        phone: String(allowed.emergency_contact.phone || "").trim()
      };
    }
    Object.assign(profile, allowed);
    updateIdentityIn(dbRef, userId, patch);
    return profile;
  }

  function updateInterpreterIn(dbRef, userId, patch) {
    const profile = dbRef.interpreters.find(function (c) { return c.user_id === userId; });
    if (!profile) return null;
    const allowed = pick(patch, ["profile_picture", "location", "languages", "service_methods",
      "hourly_rate", "years_experience", "bio"]);
    Object.assign(profile, allowed);
    updateIdentityIn(dbRef, userId, patch);
    return profile;
  }

  function updateTeacherIn(dbRef, userId, patch) {
    const profile = dbRef.teachers.find(function (c) { return c.user_id === userId; });
    if (!profile) return null;
    const allowed = pick(patch, ["profile_picture", "location", "specialties", "bio",
      "years_experience"]);
    Object.assign(profile, allowed);
    updateIdentityIn(dbRef, userId, patch);
    return profile;
  }

  function updateProviderIn(dbRef, userId, patch) {
    const profile = dbRef.providers.find(function (c) { return c.user_id === userId; });
    if (!profile) return null;
    const allowed = pick(patch, ["profile_picture", "organization_name", "service_type",
      "location", "operator_name", "description", "website", "team_size"]);
    Object.assign(profile, allowed);
    return profile;
  }

  function updateCustomer(userId, patch) {
    return ISHARA.store.update(function (dbRef) { return updateCustomerIn(dbRef, userId, patch); }, "profile-updated");
  }
  function updateInterpreter(userId, patch) {
    return ISHARA.store.update(function (dbRef) { return updateInterpreterIn(dbRef, userId, patch); }, "profile-updated");
  }
  function updateTeacher(userId, patch) {
    return ISHARA.store.update(function (dbRef) { return updateTeacherIn(dbRef, userId, patch); }, "profile-updated");
  }
  function updateProvider(userId, patch) {
    return ISHARA.store.update(function (dbRef) { return updateProviderIn(dbRef, userId, patch); }, "profile-updated");
  }

  function addCertificate(userId, cert) {
    return ISHARA.store.update(function (dbRef) {
      const profile = dbRef.interpreters.find(function (c) { return c.user_id === userId; });
      if (!profile) throw new Error("Interpreter profile not found.");
      if (!profile.certificates) profile.certificates = [];
      const id = ISHARA.store.nextId("cert", profile.certificates);
      const record = {
        certificate_id: id,
        title: String(cert.title || "").trim(),
        issuer: String(cert.issuer || "").trim(),
        year: Number(cert.year) || new Date().getFullYear(),
        document_reference: String(cert.document_reference || "").trim()
      };
      if (!record.title || !record.issuer || !record.document_reference) {
        throw new Error("Certificate title, issuer and document reference are required.");
      }
      profile.certificates.push(record);
      return record;
    }, "certificate-added");
  }

  function getPublicInterpreter(userId) {
    const user = ISHARA.services.user.getById(userId);
    const profile = getInterpreter(userId);
    if (!user || !profile) return null;
    if (user.account_status !== "active" || profile.verification_status !== "approved") return null;
    return {
      user_id: user.user_id,
      full_name: user.full_name,
      roles: user.roles.slice(),
      gender: user.gender || null,
      profile_picture: profile.profile_picture,
      location: profile.location,
      languages: profile.languages.slice(),
      service_methods: profile.service_methods.slice(),
      hourly_rate: profile.hourly_rate,
      currency: profile.currency,
      years_experience: profile.years_experience,
      rating: profile.rating,
      bio: profile.bio,
      verification_status: profile.verification_status,
      certificates: (profile.certificates || []).map(function (cert) {
        return { title: cert.title, issuer: cert.issuer, year: cert.year };
      })
    };
  }

  function getApprovedInterpreters() {
    return db().interpreters
      .filter(function (profile) { return profile.verification_status === "approved"; })
      .map(function (profile) { return getPublicInterpreter(profile.user_id); })
      .filter(Boolean);
  }

  function getPublicTeacher(userId) {
    const user = ISHARA.services.user.getById(userId);
    const profile = getTeacher(userId);
    if (!user || !profile) return null;
    if (user.account_status !== "active" || profile.verification_status !== "approved") return null;
    return {
      user_id: user.user_id,
      full_name: user.full_name,
      roles: user.roles.slice(),
      profile_picture: profile.profile_picture,
      location: profile.location || null,
      specialties: (profile.specialties || []).slice(),
      bio: profile.bio,
      years_experience: profile.years_experience,
      verification_status: profile.verification_status
    };
  }

  function getApprovedTeachers() {
    return db().teachers
      .filter(function (profile) { return profile.verification_status === "approved"; })
      .map(function (profile) { return getPublicTeacher(profile.user_id); })
      .filter(Boolean);
  }

  function getPublicProvider(userId) {
    const user = ISHARA.services.user.getById(userId);
    const profile = getProvider(userId);
    if (!user || !profile) return null;
    if (user.account_status !== "active" || profile.verification_status !== "approved") return null;
    return {
      user_id: user.user_id,
      organization_name: profile.organization_name,
      full_name: user.full_name,
      roles: user.roles.slice(),
      profile_picture: profile.profile_picture || null,
      service_type: profile.service_type,
      location: profile.location,
      operator_name: profile.operator_name,
      supported_methods: (profile.supported_methods || []).slice(),
      description: profile.description,
      website: profile.website,
      team_size: profile.team_size,
      verification_status: profile.verification_status,
      services: (profile.services || []).map(function (service) {
        return {
          service_id: service.service_id,
          name: service.name,
          description: service.description,
          methods: (service.methods || []).slice(),
          duration_minutes: service.duration_minutes,
          price: service.price,
          currency: service.currency
        };
      })
    };
  }

  function getApprovedProviders() {
    return db().providers
      .filter(function (profile) { return profile.verification_status === "approved"; })
      .map(function (profile) { return getPublicProvider(profile.user_id); })
      .filter(Boolean);
  }

  function getUserProfile(userId) {
    const user = ISHARA.services.user.getPublicUser(userId);
    if (!user) return null;
    return {
      user: user,
      interpreter: getPublicInterpreter(userId),
      teacher: getPublicTeacher(userId),
      provider: getPublicProvider(userId)
    };
  }

  function getProfileFor(user) {
    if (!user) return null;
    return {
      customer: getCustomer(user.user_id),
      interpreter: getInterpreter(user.user_id),
      teacher: getTeacher(user.user_id),
      provider: getProvider(user.user_id)
    };
  }

  function getProviderServices(providerId) {
    const provider = getProvider(providerId);
    return provider ? (provider.services || []).slice() : [];
  }

  function updateProviderService(providerId, serviceId, patch) {
    return ISHARA.store.update(function (dbRef) {
      const provider = dbRef.providers.find(function (p) { return p.user_id === providerId; });
      if (!provider) throw new Error("Service provider profile not found.");
      if (!Array.isArray(provider.services)) provider.services = [];
      let service = provider.services.find(function (s) { return s.service_id === serviceId; });
      if (!service) {
        service = {
          service_id: ISHARA.store.nextId("psvc", provider.services),
          name: "", description: "", methods: [], duration_minutes: 60, price: null, currency: "TND"
        };
        provider.services.push(service);
      }
      Object.assign(service, pick(patch, ["name", "description", "methods", "duration_minutes", "price", "currency"]));
      if (!service.name) throw new Error("Service name is required.");
      if (!service.methods || !service.methods.length) throw new Error("Choose at least one service method.");
      return service;
    }, "provider-service-updated");
  }

  function getVerificationStatus(userId) {
    return ISHARA.services.user.getVerificationStatus(userId);
  }

  ISHARA.services.profile = {
    getCustomer: getCustomer,
    getInterpreter: getInterpreter,
    getTeacher: getTeacher,
    getProvider: getProvider,
    updateCustomer: updateCustomer,
    updateCustomerIn: updateCustomerIn,
    updateInterpreter: updateInterpreter,
    updateInterpreterIn: updateInterpreterIn,
    updateTeacher: updateTeacher,
    updateTeacherIn: updateTeacherIn,
    updateProvider: updateProvider,
    updateProviderIn: updateProviderIn,
    updateIdentityIn: updateIdentityIn,
    addCertificate: addCertificate,
    getPublicInterpreter: getPublicInterpreter,
    getApprovedInterpreters: getApprovedInterpreters,
    getPublicTeacher: getPublicTeacher,
    getApprovedTeachers: getApprovedTeachers,
    getPublicProvider: getPublicProvider,
    getApprovedProviders: getApprovedProviders,
    getUserProfile: getUserProfile,
    getProfileFor: getProfileFor,
    getProviderServices: getProviderServices,
    updateProviderService: updateProviderService,
    getVerificationStatus: getVerificationStatus
  };
})();

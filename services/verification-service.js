/* ============================================================
   ISHARA — Verification service
   Account verification, role upgrades and the audit history.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  function db() { return ISHARA.store.get(); }
  function nowISO() { return new Date().toISOString(); }
  function today() { return nowISO().slice(0, 10); }
  function fail(message, code) {
    const error = new Error(message);
    error.code = code || "VALIDATION";
    throw error;
  }

  function pushHistory(dbRef, entry) {
    const record = Object.assign({ history_id: ISHARA.store.nextId("vh", dbRef.verifications.history) }, entry);
    dbRef.verifications.history.unshift(record);
    return record;
  }

  function addHistory(entry) {
    return ISHARA.store.update(function (dbRef) { return pushHistory(dbRef, entry); }, "history-added");
  }

  function getHistory(options) {
    const opts = options || {};
    return db().verifications.history
      .filter(function (h) {
        if (opts.type && opts.type !== "all" && h.verification_type !== opts.type) return false;
        if (opts.decision && opts.decision !== "all" && h.decision !== opts.decision) return false;
        if (opts.search) {
          const haystack = (h.title + " " + (h.reason || "") + " " + (h.target_user_id || "")).toLowerCase();
          if (haystack.indexOf(opts.search.toLowerCase()) === -1) return false;
        }
        return true;
      })
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
  }

  function getAccountVerifications(options) {
    const opts = options || {};
    return db().verifications.account
      .filter(function (v) {
        if (opts.status && opts.status !== "all" && v.status !== opts.status) return false;
        if (opts.userId && v.user_id !== opts.userId) return false;
        if (opts.submissionType && v.submission_type !== opts.submissionType) return false;
        return true;
      })
      .sort(function (a, b) { return new Date(b.submission_date) - new Date(a.submission_date); });
  }

  function getAccountVerificationById(id) {
    return db().verifications.account.find(function (v) { return v.verification_id === id; }) || null;
  }

  function getPendingCounts() {
    return {
      account: db().verifications.account.filter(function (v) { return v.status === "pending"; }).length,
      course: db().verifications.course.filter(function (v) { return v.status === "pending"; }).length,
      roleUpgrades: db().verifications.roleUpgrades.filter(function (v) { return v.status === "pending"; }).length
    };
  }

  function getQueueSummary() {
    const pending = getPendingCounts();
    const approved = db().verifications.history.filter(function (h) { return h.decision === "approved"; }).length;
    const rejected = db().verifications.history.filter(function (h) { return h.decision === "rejected"; }).length;
    return { pending: pending, approved: approved, rejected: rejected };
  }

  function reviewAccountVerification(verificationId, decision, reason, adminId) {
    if (decision !== "approved" && decision !== "rejected") fail("Invalid decision.");
    if (decision === "rejected" && !String(reason || "").trim()) {
      fail("A rejection reason is required when rejecting a verification.");
    }
    return ISHARA.store.update(function (dbRef) {
      const verification = dbRef.verifications.account.find(function (v) {
        return v.verification_id === verificationId;
      });
      if (!verification) fail("Account verification not found.");
      if (verification.status !== "pending") fail("This verification has already been reviewed.");

      const user = dbRef.users.find(function (u) { return u.user_id === verification.user_id; });
      if (!user) fail("User not found.");

      verification.status = decision;
      verification.admin_decision = decision;
      verification.decision_date = today();
      verification.rejection_reason = decision === "rejected" ? String(reason).trim() : null;
      verification.reviewed_by = adminId;

      if (user.account_status !== "suspended") user.account_status = "active";

      if (verification.submission_type === "interpreter") {
        const profile = dbRef.interpreters.find(function (p) { return p.user_id === user.user_id; });
        if (profile) profile.verification_status = decision;
      } else if (verification.submission_type === "teacher") {
        const profile = dbRef.teachers.find(function (p) { return p.user_id === user.user_id; });
        if (profile) profile.verification_status = decision;
      } else if (verification.submission_type === "service_provider") {
        const profile = dbRef.providers.find(function (p) { return p.user_id === user.user_id; });
        if (profile) profile.verification_status = decision;
      }

      pushHistory(dbRef, {
        verification_type: "account",
        reference_id: verification.verification_id,
        target_user_id: user.user_id,
        admin_id: adminId,
        decision: decision,
        reason: verification.rejection_reason,
        created_at: nowISO(),
        title: "Account " + (decision === "approved" ? "approved" : "rejected") + " — " + user.full_name
      });

      ISHARA.services.notification.push(dbRef, user.user_id, {
        type: "verification",
        title: decision === "approved" ? "Account verified" : "Verification rejected",
        message: decision === "approved"
          ? "Your " + verification.submission_type.replace("_", " ") + " account is now verified."
          : "Your account verification was rejected." + (reason ? " Reason: " + reason : ""),
        link: "#profile",
        related_id: verification.verification_id
      });

      return verification;
    }, "account-verification-reviewed");
  }

  function getRoleUpgrades(options) {
    const opts = options || {};
    return db().verifications.roleUpgrades
      .filter(function (r) {
        if (opts.status && opts.status !== "all" && r.status !== opts.status) return false;
        if (opts.userId && r.user_id !== opts.userId) return false;
        return true;
      })
      .sort(function (a, b) { return new Date(b.submission_date) - new Date(a.submission_date); });
  }

  function getRoleUpgradeById(id) {
    return db().verifications.roleUpgrades.find(function (r) { return r.request_id === id; }) || null;
  }

  function getPendingRoleUpgradeForUser(userId) {
    return getRoleUpgrades({ userId: userId, status: "pending" })[0] || null;
  }

  function submitRoleUpgrade(userId, input) {
    const user = ISHARA.services.user.getById(userId);
    if (!user) fail("Account not found.");
    if (user.roles.indexOf("interpreter") === -1) {
      fail("Only existing interpreters can request an additional teaching role.");
    }
    if (user.roles.indexOf("teacher") !== -1) {
      fail("This account already has the teacher role.");
    }
    const pending = getPendingRoleUpgradeForUser(userId);
    if (pending) fail("You already have a teaching role request waiting for review.");
    const docs = Array.isArray(input.qualification_documents) && input.qualification_documents.length
      ? input.qualification_documents
      : (input.qualification_document_reference
        ? [{ type: "qualification", name: "Teaching qualification", reference: String(input.qualification_document_reference).trim() }]
        : []);
    if (!docs.length || !String(docs[0].reference || "").trim()) {
      fail("Add the reference of your teaching qualification document.");
    }

    return ISHARA.store.update(function (dbRef) {
      const record = {
        request_id: ISHARA.store.nextId("ru", dbRef.verifications.roleUpgrades),
        user_id: userId,
        requested_role: "teacher",
        qualification_documents: docs,
        specialty: String(input.specialty || "").trim(),
        submission_date: today(),
        status: "pending",
        admin_decision: "pending",
        decision_date: null,
        rejection_reason: null,
        reviewed_by: null
      };
      dbRef.verifications.roleUpgrades.push(record);
      ISHARA.services.notification.pushAdmins(dbRef, {
        type: "role",
        title: "Teaching role request pending",
        message: user.full_name + " requested an additional teaching role.",
        link: "#role-upgrades",
        related_id: record.request_id
      });
      return record;
    }, "role-upgrade-submitted");
  }

  function reviewRoleUpgrade(requestId, decision, reason, adminId) {
    if (decision !== "approved" && decision !== "rejected") fail("Invalid decision.");
    if (decision === "rejected" && !String(reason || "").trim()) {
      fail("A rejection reason is required when rejecting a role upgrade.");
    }
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.verifications.roleUpgrades.find(function (r) {
        return r.request_id === requestId;
      });
      if (!request) fail("Role upgrade request not found.");
      if (request.status !== "pending") fail("This request has already been reviewed.");

      const user = dbRef.users.find(function (u) { return u.user_id === request.user_id; });
      if (!user) fail("User not found.");

      request.status = decision;
      request.admin_decision = decision;
      request.decision_date = today();
      request.rejection_reason = decision === "rejected" ? String(reason).trim() : null;
      request.reviewed_by = adminId;

      if (decision === "approved") {
        ISHARA.services.user.addRoleIn(dbRef, user.user_id, "teacher");
        const interpreter = dbRef.interpreters.find(function (p) { return p.user_id === user.user_id; });
        let teacher = dbRef.teachers.find(function (p) { return p.user_id === user.user_id; });
        if (!teacher) {
          teacher = {
            user_id: user.user_id,
            profile_picture: interpreter ? interpreter.profile_picture : null,
            id_document_reference: interpreter ? interpreter.id_document_reference : null,
            qualification_document_reference: (request.qualification_documents[0] || {}).reference || null,
            specialties: request.specialty ? [request.specialty] : [],
            bio: interpreter ? interpreter.bio : "",
            verification_status: "approved",
            years_experience: 0
          };
          dbRef.teachers.push(teacher);
        } else {
          teacher.verification_status = "approved";
          if (request.qualification_documents[0]) {
            teacher.qualification_document_reference = request.qualification_documents[0].reference;
          }
          if (request.specialty) {
            teacher.specialties = Array.isArray(teacher.specialties) ? teacher.specialties.slice() : [];
            if (teacher.specialties.indexOf(request.specialty) === -1) teacher.specialties.push(request.specialty);
          }
        }
      }

      pushHistory(dbRef, {
        verification_type: "role_upgrade",
        reference_id: request.request_id,
        target_user_id: user.user_id,
        admin_id: adminId,
        decision: decision,
        reason: request.rejection_reason,
        created_at: nowISO(),
        title: "Teaching role " + (decision === "approved" ? "granted" : "rejected") + " — " + user.full_name
      });

      ISHARA.services.notification.push(dbRef, user.user_id, {
        type: "role",
        title: decision === "approved" ? "Teaching role approved" : "Teaching role request rejected",
        message: decision === "approved"
          ? "The teacher role was added to your existing account. You can now create courses."
          : "Your teaching role request was rejected." + (reason ? " Reason: " + reason : ""),
        link: "#profile",
        related_id: request.request_id
      });

      return request;
    }, "role-upgrade-reviewed");
  }

  function reviewCourseVerification(verificationId, decision, reason, adminId) {
    return ISHARA.services.course.reviewCourse(verificationId, decision, reason, adminId);
  }

  ISHARA.services.verification = {
    pushHistory: pushHistory,
    addHistory: addHistory,
    getHistory: getHistory,
    getAccountVerifications: getAccountVerifications,
    getAccountVerificationById: getAccountVerificationById,
    getPendingCounts: getPendingCounts,
    getQueueSummary: getQueueSummary,
    reviewAccountVerification: reviewAccountVerification,
    getRoleUpgrades: getRoleUpgrades,
    getRoleUpgradeById: getRoleUpgradeById,
    getPendingRoleUpgradeForUser: getPendingRoleUpgradeForUser,
    submitRoleUpgrade: submitRoleUpgrade,
    reviewRoleUpgrade: reviewRoleUpgrade,
    reviewCourseVerification: reviewCourseVerification
  };
})();

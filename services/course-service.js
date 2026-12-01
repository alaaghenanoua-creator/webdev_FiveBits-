/* ============================================================
   ISHARA — Course service
   Course creation, admin verification, resubmission and public
   course discovery data.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  function db() { return ISHARA.store.get(); }
  function nowISO() { return new Date().toISOString(); }
  function fail(message, code) {
    const error = new Error(message);
    error.code = code || "VALIDATION";
    throw error;
  }

  function getCourseById(id) {
    return db().courses.find(function (c) { return c.course_id === id; }) || null;
  }

  function getCoursesByCreator(creatorId) {
    return db().courses
      .filter(function (c) { return c.creator_user_id === creatorId; })
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
  }

  function getAllCourses() { return db().courses.slice(); }

  function getApprovedCourses(options) {
    const opts = options || {};
    return db().courses.filter(function (course) {
      if (course.verification_status !== "approved") return false;
      if (opts.futureOnly !== false && new Date(course.start_datetime).getTime() <= Date.now()) return false;
      return true;
    }).sort(function (a, b) { return new Date(a.start_datetime) - new Date(b.start_datetime); });
  }

  function getPublicCourse(course) {
    if (!course || course.verification_status !== "approved") return null;
    const creator = ISHARA.services.user.getById(course.creator_user_id);
    return {
      course_id: course.course_id,
      creator_user_id: course.creator_user_id,
      creator_name: creator ? creator.full_name : "Instructor",
      title: course.title,
      description: course.description,
      start_datetime: course.start_datetime,
      duration: course.duration,
      course_type: course.course_type,
      price: course.course_type === "paid" ? course.price : 0,
      currency: course.currency,
      verification_status: course.verification_status
    };
  }

  function getPublicCourses(options) {
    return getApprovedCourses(options).map(getPublicCourse).filter(Boolean);
  }

  function canCreateCourse(userId) {
    const user = ISHARA.services.user.getById(userId);
    if (!user) return { allowed: false, reason: "Account not found." };
    if (user.roles.indexOf("teacher") === -1) {
      return { allowed: false, reason: "Only verified teachers and interpreter-teachers can create courses." };
    }
    const profile = ISHARA.services.profile.getTeacher(userId);
    if (!profile || profile.verification_status !== "approved") {
      return { allowed: false, reason: "Your teaching account must be verified before you can create courses." };
    }
    if (user.account_status !== "active") {
      return { allowed: false, reason: "Your account is not active." };
    }
    return { allowed: true, reason: "" };
  }

  function validateCourseInput(input) {
    const title = String(input.title || "").trim();
    const description = String(input.description || "").trim();
    if (title.length < 4) fail("Use a course title of at least 4 characters.");
    if (description.length < 20) fail("Write a short description of at least 20 characters.");
    const start = new Date(input.start_datetime);
    if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) {
      fail("Choose a course start date and time in the future.");
    }
    const duration = Number(input.duration);
    if (!duration || duration < 15 || duration > 480) {
      fail("Course duration must be between 15 minutes and 8 hours.");
    }
    if (input.course_type !== "free" && input.course_type !== "paid") {
      fail("Choose whether the course is free or paid.");
    }
    if (input.course_type === "paid" && (!Number(input.price) || Number(input.price) <= 0)) {
      fail("A paid course needs a price greater than zero.");
    }
    if (!String(input.qualification_document_reference || "").trim()) {
      fail("Add the reference of the teaching qualification that proves you can teach this course.");
    }
    return {
      title: title,
      description: description,
      start_datetime: start.toISOString(),
      duration: duration,
      course_type: input.course_type,
      price: input.course_type === "paid" ? Number(input.price) : null,
      currency: input.currency || "TND",
      qualification_document_reference: String(input.qualification_document_reference).trim()
    };
  }

  function createCourse(input, creatorId) {
    const gate = canCreateCourse(creatorId);
    if (!gate.allowed) fail(gate.reason, "FORBIDDEN");
    const clean = validateCourseInput(input);
    return ISHARA.store.update(function (dbRef) {
      const course = {
        course_id: ISHARA.store.nextId("c", dbRef.courses),
        creator_user_id: creatorId,
        title: clean.title,
        description: clean.description,
        start_datetime: clean.start_datetime,
        duration: clean.duration,
        course_type: clean.course_type,
        price: clean.price,
        currency: clean.currency,
        qualification_document_reference: clean.qualification_document_reference,
        verification_status: "pending",
        created_at: nowISO(),
        admin_decision: {
          decision: "pending",
          decision_date: null,
          rejection_reason: null,
          reviewed_by: null
        }
      };
      dbRef.courses.push(course);
      dbRef.verifications.course.push({
        verification_id: ISHARA.store.nextId("cv", dbRef.verifications.course),
        course_id: course.course_id,
        creator_user_id: creatorId,
        submission_date: nowISO().slice(0, 10),
        status: "pending",
        admin_decision: "pending",
        decision_date: null,
        rejection_reason: null,
        reviewed_by: null
      });
      ISHARA.services.notification.pushAdmins(dbRef, {
        type: "verification",
        title: "Course verification pending",
        message: "A new course, " + course.title + ", was submitted for review.",
        link: "#course-verification",
        related_id: course.course_id
      });
      return course;
    }, "course-created");
  }

  function updateCourse(courseId, patch, options) {
    const opts = options || {};
    return ISHARA.store.update(function (dbRef) {
      const course = dbRef.courses.find(function (c) { return c.course_id === courseId; });
      if (!course) fail("Course not found.");
      if (course.verification_status === "approved") {
        fail("Approved courses cannot be edited directly. Contact support to request a review.");
      }
      const clean = validateCourseInput(Object.assign({}, course, patch));
      Object.assign(course, clean);
      if (opts.resubmit || course.verification_status === "rejected") {
        course.verification_status = "pending";
        course.admin_decision = { decision: "pending", decision_date: null, rejection_reason: null, reviewed_by: null };
        dbRef.verifications.course.push({
          verification_id: ISHARA.store.nextId("cv", dbRef.verifications.course),
          course_id: course.course_id,
          creator_user_id: course.creator_user_id,
          submission_date: nowISO().slice(0, 10),
          status: "pending",
          admin_decision: "pending",
          decision_date: null,
          rejection_reason: null,
          reviewed_by: null
        });
        ISHARA.services.notification.pushAdmins(dbRef, {
          type: "verification",
          title: "Course resubmitted for verification",
          message: course.title + " was updated and resubmitted for review.",
          link: "#course-verification",
          related_id: course.course_id
        });
      } else {
        const verification = dbRef.verifications.course
          .filter(function (v) { return v.course_id === course.course_id && v.status === "pending"; })
          .sort(function (a, b) { return new Date(b.submission_date) - new Date(a.submission_date); })[0];
        if (verification) verification.submission_date = nowISO().slice(0, 10);
      }
      return course;
    }, opts.resubmit ? "course-resubmitted" : "course-updated");
  }

  function reviewCourse(verificationId, decision, reason, adminId) {
    if (decision !== "approved" && decision !== "rejected") fail("Invalid decision.");
    if (decision === "rejected" && !String(reason || "").trim()) {
      fail("A rejection reason is required when rejecting a course.");
    }
    return ISHARA.store.update(function (dbRef) {
      const verification = dbRef.verifications.course.find(function (v) {
        return v.verification_id === verificationId;
      });
      if (!verification) fail("Course verification not found.");
      if (verification.status !== "pending") fail("This course has already been reviewed.");
      const course = dbRef.courses.find(function (c) { return c.course_id === verification.course_id; });
      if (!course) fail("Course not found.");

      verification.status = decision;
      verification.admin_decision = decision;
      verification.decision_date = nowISO().slice(0, 10);
      verification.rejection_reason = decision === "rejected" ? String(reason).trim() : null;
      verification.reviewed_by = adminId;

      course.verification_status = decision;
      course.admin_decision = {
        decision: decision,
        decision_date: verification.decision_date,
        rejection_reason: verification.rejection_reason,
        reviewed_by: adminId
      };

      const history = {
        history_id: ISHARA.store.nextId("vh", dbRef.verifications.history),
        verification_type: "course",
        reference_id: verification.verification_id,
        target_user_id: course.creator_user_id,
        admin_id: adminId,
        decision: decision,
        reason: verification.rejection_reason,
        created_at: nowISO(),
        title: "Course " + (decision === "approved" ? "approved" : "rejected") + " — " + course.title
      };
      dbRef.verifications.history.unshift(history);

      ISHARA.services.notification.push(dbRef, course.creator_user_id, {
        type: "course",
        title: decision === "approved" ? "Course approved" : "Course rejected",
        message: decision === "approved"
          ? "Your course " + course.title + " is approved and visible in course discovery."
          : "Your course " + course.title + " was rejected." + (reason ? " Reason: " + reason : ""),
        link: "#courses",
        related_id: course.course_id
      });
      return course;
    }, "course-reviewed");
  }

  function getCourseVerification(courseId) {
    return db().verifications.course
      .filter(function (v) { return v.course_id === courseId; })
      .sort(function (a, b) { return new Date(b.submission_date) - new Date(a.submission_date); })[0] || null;
  }

  function getCourseVerifications(options) {
    const opts = options || {};
    return db().verifications.course
      .filter(function (v) {
        if (opts.status && opts.status !== "all" && v.status !== opts.status) return false;
        if (opts.creatorUserId && v.creator_user_id !== opts.creatorUserId) return false;
        return true;
      })
      .sort(function (a, b) { return new Date(b.submission_date) - new Date(a.submission_date); });
  }

  function getEnrollments(courseId) {
    return db().courseRequests
      .filter(function (r) { return r.course_id === courseId; })
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
  }

  function getCourseStats(creatorId) {
    const courses = getCoursesByCreator(creatorId);
    const enrollments = db().courseRequests.filter(function (r) { return r.creator_user_id === creatorId; });
    const now = Date.now();
    return {
      total: courses.length,
      pending: courses.filter(function (c) { return c.verification_status === "pending"; }).length,
      approved: courses.filter(function (c) { return c.verification_status === "approved"; }).length,
      rejected: courses.filter(function (c) { return c.verification_status === "rejected"; }).length,
      enrollments_pending: enrollments.filter(function (r) { return r.status === "pending"; }).length,
      students: enrollments.filter(function (r) { return r.status === "accepted"; }).length,
      upcoming: courses.filter(function (c) {
        return c.verification_status === "approved" && new Date(c.start_datetime).getTime() > now;
      }).length
    };
  }

  function getUpcomingCourse(creatorId) {
    const now = Date.now();
    return getCoursesByCreator(creatorId).filter(function (c) {
      return c.verification_status === "approved" && new Date(c.start_datetime).getTime() > now;
    }).sort(function (a, b) { return new Date(a.start_datetime) - new Date(b.start_datetime); })[0] || null;
  }

  ISHARA.services.course = {
    getCourseById: getCourseById,
    getCoursesByCreator: getCoursesByCreator,
    getAllCourses: getAllCourses,
    getApprovedCourses: getApprovedCourses,
    getPublicCourse: getPublicCourse,
    getPublicCourses: getPublicCourses,
    canCreateCourse: canCreateCourse,
    validateCourseInput: validateCourseInput,
    createCourse: createCourse,
    updateCourse: updateCourse,
    reviewCourse: reviewCourse,
    getCourseVerification: getCourseVerification,
    getCourseVerifications: getCourseVerifications,
    getEnrollments: getEnrollments,
    getCourseStats: getCourseStats,
    getUpcomingCourse: getUpcomingCourse
  };
})();

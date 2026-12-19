/* ============================================================
   ISHARA — Request service
   Three separate request workflows sharing one data store.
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
  function getUser(id) { return ISHARA.services.user.getById(id); }

  function getInterpreterRequest(id) {
    return db().interpreterRequests.find(function (r) { return r.request_id === id; }) || null;
  }
  function getServiceRequest(id) {
    return db().serviceRequests.find(function (r) { return r.request_id === id; }) || null;
  }
  function getCourseRequest(id) {
    return db().courseRequests.find(function (r) { return r.request_id === id; }) || null;
  }

  function getInterpreterRequests(options) {
    const opts = options || {};
    return db().interpreterRequests
      .filter(function (r) {
        if (opts.custId && r.cust_id !== opts.custId) return false;
        if (opts.interId && r.inter_id !== opts.interId) return false;
        if (opts.status && opts.status !== "all" && r.status !== opts.status) return false;
        return true;
      })
      .sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
  }

  function getServiceRequests(options) {
    const opts = options || {};
    return db().serviceRequests
      .filter(function (r) {
        if (opts.custId && r.cust_id !== opts.custId) return false;
        if (opts.servId && r.serv_id !== opts.servId) return false;
        if (opts.status && opts.status !== "all" && r.status !== opts.status) return false;
        return true;
      })
      .sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
  }

  function getCourseRequests(options) {
    const opts = options || {};
    return db().courseRequests
      .filter(function (r) {
        if (opts.custId && r.cust_id !== opts.custId) return false;
        if (opts.creatorUserId && r.creator_user_id !== opts.creatorUserId) return false;
        if (opts.courseId && r.course_id !== opts.courseId) return false;
        if (opts.status && opts.status !== "all" && r.status !== opts.status) return false;
        return true;
      })
      .sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
  }

  function expireOverduePendingRequests(customerId) {
    const current = db();
    const now = Date.now();
    const isOverdue = function (record, datetime) {
      return record.status === "pending" && (!customerId || record.cust_id === customerId) &&
        datetime && !Number.isNaN(new Date(datetime).getTime()) && new Date(datetime).getTime() <= now;
    };
    const overdue = [];
    current.interpreterRequests.forEach(function (record) {
      if (isOverdue(record, record.appointment_datetime)) overdue.push({ type: "interpreter", id: record.request_id });
    });
    current.serviceRequests.forEach(function (record) {
      if (isOverdue(record, record.requested_datetime)) overdue.push({ type: "service", id: record.request_id });
    });
    current.courseRequests.forEach(function (record) {
      const course = current.courses.find(function (item) { return item.course_id === record.course_id; });
      if (course && isOverdue(record, course.start_datetime)) overdue.push({ type: "course", id: record.request_id });
    });
    if (!overdue.length) return 0;

    return ISHARA.store.update(function (dbRef) {
      let expiredCount = 0;
      overdue.forEach(function (item) {
        const collection = item.type === "interpreter" ? dbRef.interpreterRequests :
          item.type === "service" ? dbRef.serviceRequests : dbRef.courseRequests;
        const record = collection.find(function (entry) { return entry.request_id === item.id; });
        if (!record || record.status !== "pending" || (customerId && record.cust_id !== customerId)) return;
        let scheduledDate;
        let recipientId;
        let link;
        if (item.type === "interpreter") {
          scheduledDate = record.appointment_datetime;
          recipientId = record.inter_id;
          link = "#incoming";
        } else if (item.type === "service") {
          scheduledDate = record.requested_datetime;
          recipientId = record.serv_id;
          link = "#service-requests";
        } else {
          const course = dbRef.courses.find(function (entry) { return entry.course_id === record.course_id; });
          scheduledDate = course && course.start_datetime;
          recipientId = record.creator_user_id;
          link = "#course-requests";
        }
        if (!scheduledDate || new Date(scheduledDate).getTime() > Date.now()) return;
        record.status = "cancelled";
        record.cancelled_at = nowISO();
        record.cancellation_reason = "Date passed";
        const message = "This request was automatically cancelled because its scheduled date has passed. Reason: Date passed.";
        ISHARA.services.notification.push(dbRef, record.cust_id, {
          type: item.type === "course" ? "course" : "request",
          title: "Request automatically cancelled",
          message: message,
          link: "#requests",
          related_id: record.request_id
        });
        if (recipientId) {
          ISHARA.services.notification.push(dbRef, recipientId, {
            type: item.type === "course" ? "course" : "request",
            title: "Request automatically cancelled",
            message: message,
            link: link,
            related_id: record.request_id
          });
        }
        expiredCount += 1;
      });
      return expiredCount;
    }, "overdue-requests-cancelled");
  }

  function createInterpreterRequest(input) {
    const customer = getUser(input.cust_id);
    if (!customer) fail("Customer account not found.");
    const interpreter = ISHARA.services.profile.getInterpreter(input.inter_id);
    if (!interpreter) fail("Interpreter not found.");
    if (interpreter.verification_status !== "approved") {
      fail("This interpreter is not verified yet and cannot receive requests.");
    }
    const appointment = new Date(input.appointment_datetime);
    if (Number.isNaN(appointment.getTime()) || appointment.getTime() <= Date.now()) {
      fail("Choose an appointment date and time in the future.");
    }
    const duration = Number(input.expected_duration);
    if (!duration || duration < 15 || duration > 480) {
      fail("Expected duration must be between 15 minutes and 8 hours.");
    }
    const method = input.service_method;
    if (interpreter.service_methods.indexOf(method) === -1) {
      fail("This interpreter does not offer that service method.");
    }
    if (method === "on-site" && !String(input.location || "").trim()) {
      fail("An on-site request needs a location.");
    }
    if (method === "remote" && !String(input.online_platform || "").trim()) {
      fail("A remote request needs an online platform.");
    }
    if (!String(input.purpose || "").trim()) fail("Please describe the purpose of the appointment.");

    return ISHARA.store.update(function (dbRef) {
      const record = {
        request_id: ISHARA.store.nextId("ir", dbRef.interpreterRequests),
        cust_id: input.cust_id,
        inter_id: input.inter_id,
        created_at: nowISO(),
        appointment_datetime: new Date(input.appointment_datetime).toISOString(),
        expected_duration: duration,
        service_method: method,
        location: method === "on-site" ? String(input.location).trim() : null,
        online_platform: method === "remote" ? String(input.online_platform).trim() : null,
        purpose: String(input.purpose).trim(),
        preferences: {
          gender_preference: (input.preferences && input.preferences.gender_preference) || "no_preference"
        },
        additional_info: String(input.additional_info || "").trim(),
        status: "pending",
        decision: null,
        cancelled_at: null,
        completed_at: null
      };
      dbRef.interpreterRequests.push(record);
      ISHARA.services.notification.push(dbRef, input.inter_id, {
        type: "request",
        title: "New interpretation request",
        message: customer.full_name + " requested interpretation for " + record.purpose + ".",
        link: "#incoming",
        related_id: record.request_id
      });
      return record;
    }, "interpreter-request-created");
  }

  function respondInterpreterRequest(id, decision, reason, actorId) {
    if (decision !== "accepted" && decision !== "rejected") fail("Invalid decision.");
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.interpreterRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Request not found.");
      if (request.status !== "pending") fail("This request has already been answered.");
      request.status = decision;
      request.decision = {
        decision: decision,
        date: nowISO(),
        reason: reason ? String(reason).trim() : null,
        by: actorId || request.inter_id
      };
      ISHARA.services.notification.push(dbRef, request.cust_id, {
        type: "request",
        title: decision === "accepted" ? "Interpreter request accepted" : "Interpreter request declined",
        message: decision === "accepted"
          ? "Your interpretation request for " + request.purpose + " was accepted."
          : "Your interpretation request for " + request.purpose + " was declined." + (reason ? " Reason: " + reason : ""),
        link: "#requests",
        related_id: request.request_id
      });
      return request;
    }, "interpreter-request-answered");
  }

  function canCancelInterpreterRequest(request) {
    if (!request) return { allowed: false, reason: "Request not found." };
    if (request.status !== "pending" && request.status !== "accepted") {
      return { allowed: false, reason: "Only pending or accepted requests can be cancelled." };
    }
    if (new Date(request.appointment_datetime).getTime() <= Date.now()) {
      return { allowed: false, reason: "The appointment has already started, so it can no longer be cancelled." };
    }
    return { allowed: true, reason: "" };
  }

  function cancelInterpreterRequest(id, customerId) {
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.interpreterRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Request not found.");
      if (customerId && request.cust_id !== customerId) fail("You can only cancel your own requests.");
      const eligibility = canCancelInterpreterRequest(request);
      if (!eligibility.allowed) fail(eligibility.reason);
      request.status = "cancelled";
      request.cancelled_at = nowISO();
      ISHARA.services.notification.push(dbRef, request.inter_id, {
        type: "request",
        title: "Interpretation request cancelled",
        message: "The customer cancelled the request for " + request.purpose + " before the appointment.",
        link: "#incoming",
        related_id: request.request_id
      });
      return request;
    }, "interpreter-request-cancelled");
  }

  function markInterpreterRequestCompleted(id, actorId) {
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.interpreterRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Request not found.");
      if (request.status !== "accepted") fail("Only accepted appointments can be completed.");
      if (new Date(request.appointment_datetime).getTime() > Date.now()) {
        fail("This appointment has not started yet.");
      }
      request.status = "completed";
      request.completed_at = nowISO();
      ISHARA.services.notification.push(dbRef, request.cust_id, {
        type: "request",
        title: "Appointment completed",
        message: "Your interpretation appointment for " + request.purpose + " was marked as completed.",
        link: "#requests",
        related_id: request.request_id
      });
      return request;
    }, "interpreter-request-completed");
  }

  function createServiceRequest(input) {
    const customer = getUser(input.cust_id);
    if (!customer) fail("Customer account not found.");
    const provider = ISHARA.services.profile.getProvider(input.serv_id);
    if (!provider) fail("Service provider not found.");
    if (provider.verification_status !== "approved") {
      fail("This organization is not verified yet and cannot receive requests.");
    }
    const method = input.service_method;
    if (provider.supported_methods.indexOf(method) === -1) {
      fail("This organization does not support that service method.");
    }
    const providerAvailability = ISHARA.services.availability.getAvailability(input.serv_id, "provider");
    if (providerAvailability && providerAvailability.service_methods.indexOf(method) === -1) {
      fail("This organization does not currently offer that service method.");
    }
    const requested = new Date(input.requested_datetime);
    if (Number.isNaN(requested.getTime()) || requested.getTime() <= Date.now()) {
      fail("Choose a requested date and time in the future.");
    }
    ISHARA.services.availability.validateProviderSlot(input.serv_id, input.requested_datetime);

    return ISHARA.store.update(function (dbRef) {
      const record = {
        request_id: ISHARA.store.nextId("sr", dbRef.serviceRequests),
        cust_id: input.cust_id,
        serv_id: input.serv_id,
        created_at: nowISO(),
        requested_datetime: new Date(input.requested_datetime).toISOString(),
        service_method: method,
        additional_info: String(input.additional_info || "").trim(),
        status: "pending",
        decision: null,
        cancelled_at: null,
        completed_at: null
      };
      dbRef.serviceRequests.push(record);
      ISHARA.services.notification.push(dbRef, input.serv_id, {
        type: "request",
        title: "New service request",
        message: customer.full_name + " requested " + method + " service" + (record.additional_info ? ": " + record.additional_info : "."),
        link: "#service-requests",
        related_id: record.request_id
      });
      return record;
    }, "service-request-created");
  }

  function respondServiceRequest(id, decision, reason, actorId) {
    if (decision !== "accepted" && decision !== "rejected") fail("Invalid decision.");
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.serviceRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Request not found.");
      if (request.status !== "pending") fail("This request has already been answered.");
      if (decision === "accepted") {
        ISHARA.services.availability.validateProviderSlot(request.serv_id, request.requested_datetime);
        const providerAvailability = ISHARA.services.availability.getAvailability(request.serv_id, "provider");
        if (providerAvailability && providerAvailability.service_methods.indexOf(request.service_method) === -1) {
          fail("This organization no longer offers the requested service method.");
        }
      }
      request.status = decision;
      request.decision = {
        decision: decision,
        date: nowISO(),
        reason: reason ? String(reason).trim() : null,
        by: actorId || request.serv_id
      };
      ISHARA.services.notification.push(dbRef, request.cust_id, {
        type: "request",
        title: decision === "accepted" ? "Service request accepted" : "Service request declined",
        message: decision === "accepted"
          ? "Your service request was accepted."
          : "Your service request was declined." + (reason ? " Reason: " + reason : ""),
        link: "#requests",
        related_id: request.request_id
      });
      return request;
    }, "service-request-answered");
  }

  function canCancelServiceRequest(request) {
    if (!request) return { allowed: false, reason: "Request not found." };
    if (request.status !== "pending" && request.status !== "accepted") {
      return { allowed: false, reason: "Only pending or accepted requests can be cancelled." };
    }
    if (new Date(request.requested_datetime).getTime() <= Date.now()) {
      return { allowed: false, reason: "The requested time has already passed, so it can no longer be cancelled." };
    }
    return { allowed: true, reason: "" };
  }

  function cancelServiceRequest(id, customerId) {
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.serviceRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Request not found.");
      if (customerId && request.cust_id !== customerId) fail("You can only cancel your own requests.");
      const eligibility = canCancelServiceRequest(request);
      if (!eligibility.allowed) fail(eligibility.reason);
      request.status = "cancelled";
      request.cancelled_at = nowISO();
      ISHARA.services.notification.push(dbRef, request.serv_id, {
        type: "request",
        title: "Service request cancelled",
        message: "The customer cancelled a service request before the appointment.",
        link: "#service-requests",
        related_id: request.request_id
      });
      return request;
    }, "service-request-cancelled");
  }

  function markServiceRequestCompleted(id, actorId) {
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.serviceRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Request not found.");
      if (request.status !== "accepted") fail("Only accepted requests can be completed.");
      if (new Date(request.requested_datetime).getTime() > Date.now()) {
        fail("This appointment has not started yet.");
      }
      request.status = "completed";
      request.completed_at = nowISO();
      ISHARA.services.notification.push(dbRef, request.cust_id, {
        type: "request",
        title: "Service appointment completed",
        message: "Your service appointment was marked as completed.",
        link: "#requests",
        related_id: request.request_id
      });
      return request;
    }, "service-request-completed");
  }

  function createCourseRequest(input) {
    const customer = getUser(input.cust_id);
    if (!customer) fail("Customer account not found.");
    const course = ISHARA.services.course.getCourseById(input.course_id);
    if (!course) fail("Course not found.");
    if (course.verification_status !== "approved") {
      fail("This course is not approved for enrollment yet.");
    }
    if (new Date(course.start_datetime).getTime() <= Date.now()) {
      fail("This course has already started.");
    }
    if (course.creator_user_id === input.cust_id) {
      fail("You cannot enroll in your own course.");
    }
    const duplicate = db().courseRequests.find(function (r) {
      return r.course_id === input.course_id && r.cust_id === input.cust_id &&
        (r.status === "pending" || r.status === "accepted");
    });
    if (duplicate) fail("You already have an active enrollment request for this course.");

    return ISHARA.store.update(function (dbRef) {
      const record = {
        request_id: ISHARA.store.nextId("cr", dbRef.courseRequests),
        course_id: input.course_id,
        cust_id: input.cust_id,
        creator_user_id: course.creator_user_id,
        created_at: nowISO(),
        status: "pending",
        additional_info: String(input.additional_info || "").trim(),
        decision_reason: null,
        decision_date: null,
        decided_by: null
      };
      dbRef.courseRequests.push(record);
      ISHARA.services.notification.push(dbRef, course.creator_user_id, {
        type: "course",
        title: "New enrollment request",
        message: customer.full_name + " requested a place in " + course.title + ".",
        link: "#course-requests",
        related_id: record.request_id
      });
      return record;
    }, "course-request-created");
  }

  function respondCourseRequest(id, decision, reason, actorId) {
    if (decision !== "accepted" && decision !== "rejected") fail("Invalid decision.");
    if (decision === "rejected" && !String(reason || "").trim()) {
      fail("A rejection reason is required when declining an enrollment request.");
    }
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.courseRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Enrollment request not found.");
      if (request.status !== "pending") fail("This enrollment request has already been answered.");
      const course = dbRef.courses.find(function (c) { return c.course_id === request.course_id; });
      if (decision === "accepted") {
        if (!course || course.verification_status !== "approved") {
          fail("The course is not approved, so this request cannot be accepted.");
        }
        if (new Date(course.start_datetime).getTime() <= Date.now()) {
          fail("The course has already started, so this request cannot be accepted.");
        }
      }
      request.status = decision;
      request.decision_reason = reason ? String(reason).trim() : null;
      request.decision_date = nowISO();
      request.decided_by = actorId || request.creator_user_id;
      ISHARA.services.notification.push(dbRef, request.cust_id, {
        type: "course",
        title: decision === "accepted" ? "Enrollment confirmed" : "Enrollment request rejected",
        message: decision === "accepted"
          ? "Your place in " + (course ? course.title : "the course") + " is confirmed."
          : "Your enrollment request for " + (course ? course.title : "the course") + " was rejected." + (reason ? " Reason: " + reason : ""),
        link: "#requests",
        related_id: request.request_id
      });
      return request;
    }, "course-request-answered");
  }

  function canCancelCourseRequest(request) {
    if (!request) return { allowed: false, reason: "Request not found." };
    if (request.status !== "pending" && request.status !== "accepted") {
      return { allowed: false, reason: "Only pending or accepted enrollment requests can be cancelled." };
    }
    const course = ISHARA.services.course.getCourseById(request.course_id);
    if (course && new Date(course.start_datetime).getTime() <= Date.now()) {
      return { allowed: false, reason: "The course has already started, so it can no longer be cancelled." };
    }
    return { allowed: true, reason: "" };
  }

  function cancelCourseRequest(id, customerId) {
    return ISHARA.store.update(function (dbRef) {
      const request = dbRef.courseRequests.find(function (r) { return r.request_id === id; });
      if (!request) fail("Enrollment request not found.");
      if (customerId && request.cust_id !== customerId) fail("You can only cancel your own requests.");
      const eligibility = canCancelCourseRequest(request);
      if (!eligibility.allowed) fail(eligibility.reason);
      request.status = "cancelled";
      request.decision_date = null;
      request.decided_by = null;
      ISHARA.services.notification.push(dbRef, request.creator_user_id, {
        type: "course",
        title: "Enrollment request cancelled",
        message: "A student cancelled their enrollment request before the course start.",
        link: "#course-requests",
        related_id: request.request_id
      });
      return request;
    }, "course-request-cancelled");
  }

  function canCancelUnified(type, record) {
    if (type === "interpreter") return canCancelInterpreterRequest(record);
    if (type === "service") return canCancelServiceRequest(record);
    if (type === "course") return canCancelCourseRequest(record);
    return { allowed: false, reason: "Unknown request type." };
  }

  function unifiedInterpreter(record) {
    const customer = getUser(record.cust_id);
    const interpreter = getUser(record.inter_id);
    return {
      type: "interpreter",
      id: record.request_id,
      record: record,
      status: record.status,
      created_at: record.created_at,
      datetime: record.appointment_datetime,
      title: "Interpretation with " + (interpreter ? interpreter.full_name : "an interpreter"),
      subtitle: record.service_method === "remote"
        ? "Remote · " + (record.online_platform || "online")
        : "On-site · " + (record.location || "location"),
      customer_name: customer ? customer.full_name : "Customer",
      other_name: interpreter ? interpreter.full_name : "Interpreter"
    };
  }

  function unifiedService(record) {
    const customer = getUser(record.cust_id);
    const provider = ISHARA.services.profile.getProvider(record.serv_id);
    return {
      type: "service",
      id: record.request_id,
      record: record,
      status: record.status,
      created_at: record.created_at,
      datetime: record.requested_datetime,
      title: "Service request — " + (provider ? provider.organization_name : "organization"),
      subtitle: (record.service_method === "remote" ? "Remote" : "On-site") + " service",
      customer_name: customer ? customer.full_name : "Customer",
      other_name: provider ? provider.organization_name : "Organization"
    };
  }

  function unifiedCourse(record) {
    const customer = getUser(record.cust_id);
    const course = ISHARA.services.course.getCourseById(record.course_id);
    const teacher = course ? getUser(course.creator_user_id) : null;
    return {
      type: "course",
      id: record.request_id,
      record: record,
      status: record.status,
      created_at: record.created_at,
      datetime: course ? course.start_datetime : record.created_at,
      title: "Enrollment — " + (course ? course.title : "course"),
      subtitle: course ? ("Course with " + (teacher ? teacher.full_name : "instructor")) : "Course enrollment",
      customer_name: customer ? customer.full_name : "Student",
      other_name: teacher ? teacher.full_name : "Instructor",
      course: course || null
    };
  }

  function getAllForCustomer(customerId) {
    const items = [];
    getInterpreterRequests({ custId: customerId }).forEach(function (r) { items.push(unifiedInterpreter(r)); });
    getServiceRequests({ custId: customerId }).forEach(function (r) { items.push(unifiedService(r)); });
    getCourseRequests({ custId: customerId }).forEach(function (r) { items.push(unifiedCourse(r)); });
    items.sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
    return items;
  }
 
async function getAllForCustomerFromAPI(customerId) {
    // Retrieve both request types from PHP
    const results = await Promise.all([
        window.getInterpreterRequests(),
        window.getServiceRequests()
    ]);

    const interpreterRecords = results[0];
    const serviceRecords = results[1];

    // Keep only this customer's requests
    const items = [];

    interpreterRecords
        .filter(function (r) {
            return String(r.cust_id) === String(customerId);
        })
        .forEach(function (r) {
            items.push(unifiedInterpreter(r));
        });

    serviceRecords
        .filter(function (r) {
            return String(r.cust_id) === String(customerId);
        })
        .forEach(function (r) {
            items.push(unifiedService(r));
        });

    // Preserve existing course requests
    getCourseRequests({ custId: customerId })
        .forEach(function (r) {
            items.push(unifiedCourse(r));
        });

    // Sort newest requests first
    items.sort(function (a, b) {
        return new Date(b.created_at) - new Date(a.created_at);
    });

    return items;
}

  function getUpcomingForCustomer(customerId) {
    const now = Date.now();
    const items = getAllForCustomer(customerId).filter(function (item) {
      return item.status === "accepted" && new Date(item.datetime).getTime() > now;
    });
    items.sort(function (a, b) { return new Date(a.datetime) - new Date(b.datetime); });
    return items[0] || null;
  }

  function getRecentForCustomer(customerId, limit) {
    return getAllForCustomer(customerId).slice(0, limit || 5);
  }

  function getCustomerStats(customerId) {
    const all = getAllForCustomer(customerId);
    const now = Date.now();
    return {
      total: all.length,
      pending: all.filter(function (i) { return i.status === "pending"; }).length,
      accepted: all.filter(function (i) { return i.status === "accepted"; }).length,
      upcoming: all.filter(function (i) {
        return i.status === "accepted" && new Date(i.datetime).getTime() > now;
      }).length,
      completed: all.filter(function (i) { return i.status === "completed"; }).length,
      rejected: all.filter(function (i) { return i.status === "rejected"; }).length,
      cancelled: all.filter(function (i) { return i.status === "cancelled"; }).length
    };
  }

  function getInterpreterStats(interpreterId) {
    const list = getInterpreterRequests({ interId: interpreterId });
    const now = Date.now();
    return {
      pending: list.filter(function (r) { return r.status === "pending"; }).length,
      accepted: list.filter(function (r) { return r.status === "accepted"; }).length,
      upcoming: list.filter(function (r) {
        return r.status === "accepted" && new Date(r.appointment_datetime).getTime() > now;
      }).length,
      completed: list.filter(function (r) { return r.status === "completed"; }).length,
      total: list.length
    };
  }

  function getProviderStats(providerId) {
    const list = getServiceRequests({ servId: providerId });
    const now = Date.now();
    return {
      pending: list.filter(function (r) { return r.status === "pending"; }).length,
      accepted: list.filter(function (r) { return r.status === "accepted"; }).length,
      upcoming: list.filter(function (r) {
        return r.status === "accepted" && new Date(r.requested_datetime).getTime() > now;
      }).length,
      completed: list.filter(function (r) { return r.status === "completed"; }).length,
      total: list.length
    };
  }

  function getCourseRequestStats(creatorUserId) {
    const list = getCourseRequests({ creatorUserId: creatorUserId });
    return {
      pending: list.filter(function (r) { return r.status === "pending"; }).length,
      accepted: list.filter(function (r) { return r.status === "accepted"; }).length,
      rejected: list.filter(function (r) { return r.status === "rejected"; }).length,
      total: list.length
    };
  }

  function getPlatformStats() {
    const all = []
      .concat(db().interpreterRequests.map(function (r) { return { type: "interpreter", status: r.status }; }))
      .concat(db().serviceRequests.map(function (r) { return { type: "service", status: r.status }; }))
      .concat(db().courseRequests.map(function (r) { return { type: "course", status: r.status }; }));
    return {
      total: all.length,
      by_status: {
        pending: all.filter(function (r) { return r.status === "pending"; }).length,
        accepted: all.filter(function (r) { return r.status === "accepted"; }).length,
        completed: all.filter(function (r) { return r.status === "completed"; }).length,
        rejected: all.filter(function (r) { return r.status === "rejected"; }).length,
        cancelled: all.filter(function (r) { return r.status === "cancelled"; }).length
      },
      by_type: {
        interpreter: db().interpreterRequests.length,
        service: db().serviceRequests.length,
        course: db().courseRequests.length
      }
    };
  }

  ISHARA.services.request = {
    getInterpreterRequest: getInterpreterRequest,
    getServiceRequest: getServiceRequest,
    getCourseRequest: getCourseRequest,
    getInterpreterRequests: getInterpreterRequests,
    getServiceRequests: getServiceRequests,
    getCourseRequests: getCourseRequests,
    createInterpreterRequest: createInterpreterRequest,
    respondInterpreterRequest: respondInterpreterRequest,
    cancelInterpreterRequest: cancelInterpreterRequest,
    canCancelInterpreterRequest: canCancelInterpreterRequest,
    markInterpreterRequestCompleted: markInterpreterRequestCompleted,
    createServiceRequest: createServiceRequest,
    respondServiceRequest: respondServiceRequest,
    cancelServiceRequest: cancelServiceRequest,
    canCancelServiceRequest: canCancelServiceRequest,
    markServiceRequestCompleted: markServiceRequestCompleted,
    createCourseRequest: createCourseRequest,
    respondCourseRequest: respondCourseRequest,
    cancelCourseRequest: cancelCourseRequest,
    canCancelCourseRequest: canCancelCourseRequest,
    canCancelUnified: canCancelUnified,
    expireOverduePendingRequests: expireOverduePendingRequests,
    getAllForCustomer: getAllForCustomer,
    getAllForCustomerFromAPI: getAllForCustomerFromAPI,
    getUpcomingForCustomer: getUpcomingForCustomer,
    getRecentForCustomer: getRecentForCustomer,
    getCustomerStats: getCustomerStats,
    getInterpreterStats: getInterpreterStats,
    getProviderStats: getProviderStats,
    getCourseRequestStats: getCourseRequestStats,
    getPlatformStats: getPlatformStats,
    unifiedInterpreter: unifiedInterpreter,
    unifiedService: unifiedService,
    unifiedCourse: unifiedCourse
  };
})();

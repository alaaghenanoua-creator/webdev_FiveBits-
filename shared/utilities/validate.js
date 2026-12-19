/* ============================================================
   ISHARA — Validation helpers
   ============================================================ */
(function () {
  "use strict";

  function required(message) {
    return function (value) {
      const empty = value == null || String(value).trim() === "";
      return empty ? (message || "This field is required.") : true;
    };
  }

  function email(message) {
    return function (value) {
      if (!value) return true;
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim())
        ? true
        : (message || "Enter a valid email address.");
    };
  }

  function phone(message) {
    return function (value) {
      if (!value) return true;
      return /^\+?[0-9\s().-]{6,24}$/.test(String(value).trim())
        ? true
        : (message || "Enter a valid phone number.");
    };
  }

  function future(message) {
    return function (value) {
      if (!value) return true;
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return message || "Enter a valid date and time.";
      return d.getTime() > Date.now() ? true : (message || "Choose a date and time in the future.");
    };
  }

  function minLength(length, message) {
    return function (value) {
      if (!value) return true;
      return String(value).trim().length >= length
        ? true
        : (message || "Use at least " + length + " characters.");
    };
  }

  function min(value, message) {
    return function (n) {
      if (n === "" || n == null) return true;
      return Number(n) >= value ? true : (message || "Must be at least " + value + ".");
    };
  }

  function oneOf(options, message) {
    return function (value) {
      if (!value) return true;
      return options.indexOf(value) !== -1
        ? true
        : (message || "Choose one of the available options.");
    };
  }

  function match(otherField, message) {
    return function (value, values) {
      if (!value) return true;
      return String(value) === String(values[otherField] || "")
        ? true
        : (message || "The two values do not match.");
    };
  }

  function url(message) {
    return function (value) {
      if (!value) return true;
      return /^https?:\/\/[^\s]+\.[^\s]+/.test(String(value).trim())
        ? true
        : (message || "Enter a valid URL beginning with http(s).");
    };
  }

  function validate(values, rules) {
    const errors = {};
    Object.keys(rules || {}).forEach(function (field) {
      const value = values[field];
      const list = Array.isArray(rules[field]) ? rules[field] : [rules[field]];
      for (let i = 0; i < list.length; i++) {
        const result = list[i](value, values);
        if (result !== true) {
          errors[field] = result;
          break;
        }
      }
    });
    return { values: values, errors: errors, valid: Object.keys(errors).length === 0 };
  }

  function serialize(form) {
    const data = new FormData(form);
    const values = {};
    data.forEach(function (value, key) {
      if (values[key] !== undefined) {
        values[key] = Array.isArray(values[key]) ? values[key] : [values[key]];
        values[key].push(value);
      } else {
        values[key] = value;
      }
    });
    form.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
      values[input.name] = input.checked;
      if (input.checked && input.value && input.value !== "on") values[input.name] = input.value;
    });
    form.querySelectorAll('input[type="radio"]').forEach(function (input) {
      if (input.checked) values[input.name] = input.value;
    });
    return values;
  }

  ISHARA.validators = {
    required: required,
    email: email,
    phone: phone,
    future: future,
    minLength: minLength,
    min: min,
    oneOf: oneOf,
    match: match,
    url: url
  };
  ISHARA.validate = validate;
  ISHARA.serialize = serialize;
})();

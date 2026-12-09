/* First-party UTM capture. No cookies. sessionStorage for this tab only.
   Reads utm_* from the query string and document.referrer, then copies them
   into hidden fields named utm and source on every form. */
(function () {
  "use strict";

  var STORAGE_KEY = "aivis_visit";
  var stored = { utm: {}, referrer: "" };

  try {
    var parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "");
    if (parsed && typeof parsed === "object") {
      stored.utm = parsed.utm && typeof parsed.utm === "object" ? parsed.utm : {};
      stored.referrer = typeof parsed.referrer === "string" ? parsed.referrer : "";
    }
  } catch (err) {
    stored = { utm: {}, referrer: "" };
  }
  if (!stored.utm || typeof stored.utm !== "object") stored.utm = {};

  var params;
  try {
    params = new URLSearchParams(window.location.search);
  } catch (err) {
    params = new URLSearchParams();
  }

  params.forEach(function (value, key) {
    if (key.indexOf("utm_") !== 0) return;
    var clean = String(value || "").trim().slice(0, 200);
    if (!clean) return;
    stored.utm[key] = clean;
  });

  if (!stored.referrer && document.referrer) {
    stored.referrer = String(document.referrer).slice(0, 500);
  }

  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      utm: stored.utm,
      referrer: stored.referrer || ""
    }));
  } catch (err) {
    /* Private mode can block storage. Fields still get this page's values. */
  }

  var pairs = [];
  Object.keys(stored.utm).sort().forEach(function (key) {
    pairs.push(key + "=" + stored.utm[key]);
  });
  var utmValue = pairs.join("&");
  var sourceValue = stored.referrer || "";

  function ensure(form, name, value) {
    var field = form.querySelector('input[type="hidden"][name="' + name + '"]');
    if (!field) {
      field = document.createElement("input");
      field.type = "hidden";
      field.name = name;
      form.appendChild(field);
    }
    field.value = value;
  }

  document.querySelectorAll("form").forEach(function (form) {
    ensure(form, "utm", utmValue);
    ensure(form, "source", sourceValue);
  });
})();

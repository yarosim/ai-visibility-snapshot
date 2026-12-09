(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var pay = typeof cfg.PAYMENT_LINK === "string" ? cfg.PAYMENT_LINK.trim() : "";
  if (!/^https?:\/\//i.test(pay) || pay.indexOf("{{") !== -1) pay = "";

  var ENDPOINT = "https://formsubmit.co/ajax/pnsgloballlc@gmail.com";

  document.querySelectorAll("[data-pay]").forEach(function (el) {
    if (!pay) {
      var fallback = el.getAttribute("data-fallback");
      if (fallback && !/^\s*(javascript|data|vbscript):/i.test(fallback)) el.setAttribute("href", fallback);
      return;
    }
    el.setAttribute("href", pay);
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer");
    if (!el.querySelector(".newtab")) {
      var note = document.createElement("span");
      note.className = "visually-hidden newtab";
      note.textContent = " (opens in a new tab)";
      el.appendChild(note);
    }
  });

  var payStepLink = document.getElementById("pay-step-link");
  var payStepFallback = document.getElementById("pay-step-fallback");
  if (payStepLink) payStepLink.hidden = !pay;
  if (payStepFallback) payStepFallback.hidden = !!pay;

  if (pay) {
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (node) {
      try {
        var data = JSON.parse(node.textContent);
        if (data && data["@type"] === "Service" && data.offers && typeof data.offers === "object") {
          data.offers.url = pay;
          node.textContent = JSON.stringify(data);
        }
      } catch (err) {
        /* Keep the original block. */
      }
    });
  }

  var params;
  try {
    params = new URLSearchParams(window.location.search);
  } catch (err) {
    params = new URLSearchParams();
  }
  var thanksPaid = document.getElementById("thanks-paid");
  var thanksForm = document.getElementById("thanks-form");
  if (params.get("paid") === "1" && thanksPaid && thanksForm) {
    thanksForm.hidden = true;
    thanksPaid.hidden = false;
    document.title = "Payment received | Federal AI Visibility Snapshot";
  } else {
    var thanks = document.getElementById("thanks-detail");
    if (thanks) {
      var kind = params.get("form") || "";
      var thanksCopy = {
        ask: "Your question is on its way to pnsgloballlc@gmail.com. We’ll reply to the email you entered.",
        order: "Your Snapshot intake is on its way to pnsgloballlc@gmail.com. We’ll reply to the email you entered. The report is delivered within 48 hours of a completed intake and payment. Pay through the secure checkout link if you have not yet.",
        mini: "Your free mini-check request is on its way to pnsgloballlc@gmail.com. We’ll reply to the email you entered with a short note from public pages, not the full Snapshot.",
        prompts: "Your email is on its way to pnsgloballlc@gmail.com. The AI visibility self-check prompt list is below. It is not the full Snapshot, and it is not a promise that any AI engine will name your firm."
      };
      if (thanksCopy[kind]) thanks.textContent = thanksCopy[kind];
      var promptsBlock = document.getElementById("thanks-prompts");
      if (promptsBlock) promptsBlock.hidden = kind !== "prompts";
    }
  }

  function showStatus(status, kind, message) {
    if (!status) return;
    status.className = "form-status " + kind;
    status.textContent = message;
    status.focus();
  }

  document.querySelectorAll("form.lead-form").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = form.querySelector(".form-status");
      var button = form.querySelector('[type="submit"]');
      var honey = form.querySelector('[name="_honey"]');

      if (honey && honey.value) {
        showStatus(status, "ok", "Thanks. It’s on its way to pnsgloballlc@gmail.com.");
        form.reset();
        return;
      }

      var competitor = form.elements.namedItem("competitor");
      if (competitor && competitor.form === form) {
        var parts = String(competitor.value || "").split(",").map(function (item) {
          return item.trim();
        }).filter(Boolean);
        competitor.setCustomValidity(parts.length > 3 ? "Enter up to 3 competitors, separated by commas." : "");
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      function fieldValue(name) {
        var el = form.elements.namedItem(name);
        if (!el || el.form !== form) return "";
        if (el.type === "checkbox") return el.checked ? String(el.value || "yes") : "";
        return String(el.value || "").trim();
      }

      function oneLine(value) {
        return String(value || "").replace(/\s+/g, " ").trim();
      }

      function setHidden(name, value) {
        var el = form.elements.namedItem(name);
        if (!el || el.form !== form) {
          el = document.createElement("input");
          el.type = "hidden";
          el.name = name;
          form.appendChild(el);
        }
        el.value = value;
      }

      var formType = fieldValue("form_type");
      var schemas = {
        snapshot_order: ["company", "legal_name", "website", "uei", "city_state", "service", "service_2", "naics", "cert", "region", "agency", "vehicle", "competitor", "problem", "contact_name", "email", "phone", "consent"],
        mini_check: ["name", "email", "website", "company"],
        question: ["name", "email", "company", "message"],
        prompt_list: ["email", "consent"]
      };
      var keys = schemas[formType];
      if (keys) {
        var payload = {};
        keys.forEach(function (key) {
          payload[key] = fieldValue(key);
        });
        setHidden("intake_json", JSON.stringify(payload));
      }
      if (formType === "snapshot_order") {
        setHidden("intake_date", new Date().toISOString());
        setHidden("_subject", "[SNAPSHOT-ORDER] " + oneLine(fieldValue("company")));
      } else if (formType === "mini_check") {
        setHidden("_subject", "[MINI-CHECK] " + oneLine(fieldValue("website")));
      } else if (formType === "prompt_list") {
        setHidden("_subject", "[PROMPT-LIST]");
      } else if (formType === "question") {
        setHidden("_subject", "[QUESTION] " + oneLine(fieldValue("name")));
      }
      if (fieldValue("email")) setHidden("_replyto", fieldValue("email"));

      var data = {};
      new FormData(form).forEach(function (value, key) {
        if (key === "_honey" || typeof value !== "string") return;
        data[key] = value.trim();
      });

      if (button) button.disabled = true;
      form.setAttribute("aria-busy", "true");

      var fetchOptions = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(data)
      };
      if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
        fetchOptions.signal = AbortSignal.timeout(20000);
      }

      fetch(ENDPOINT, fetchOptions)
        .then(function (res) {
          return res.text().then(function (text) {
            var body = null;
            try {
              body = JSON.parse(text);
            } catch (e) {
              body = null;
            }
            return { ok: res.ok, body: body };
          });
        })
        .then(function (result) {
          var success = result.body && (result.body.success === true || result.body.success === "true");
          if (!result.body) throw new Error("The form service didn’t return a confirmation.");
          if (!result.ok || !success) {
            throw new Error(result.body.message || "Something went wrong.");
          }
          var formKey = form.getAttribute("data-form");
          if (formKey === "prompts") {
            window.location.href = "thank-you.html?form=prompts";
            return;
          }
          var okCopy = {
            ask: "Thanks. Your question is on its way to pnsgloballlc@gmail.com. We’ll reply to the email you entered.",
            order: "Thanks. Your Snapshot intake is on its way to pnsgloballlc@gmail.com. We’ll reply to the email you entered. The report is delivered within 48 hours of a completed intake and payment.",
            mini: "Thanks. Your mini-check request is on its way to pnsgloballlc@gmail.com. We’ll reply to the email you entered."
          };
          showStatus(status, "ok", okCopy[formKey] || okCopy.ask);
          form.reset();
        })
        .catch(function (err) {
          var detail = err && err.message ? err.message : "";
          if (!detail || detail === "Failed to fetch" || detail === "The user aborted a request.") {
            detail = "";
          }
          var message = "That didn’t send.";
          if (detail) message += " " + detail;
          message += " Email pnsgloballlc@gmail.com and it will still reach us.";
          showStatus(status, "err", message);
        })
        .then(function () {
          if (button) button.disabled = false;
          form.removeAttribute("aria-busy");
        });
    });
  });

  var sticky = document.getElementById("sticky-cta");
  if (sticky) {
    var coverIds = ["prompts", "order", "ask", "mini"];
    var coverEls = coverIds.map(function (id) {
      return document.getElementById(id);
    }).filter(Boolean);
    var covering = false;

    function updateSticky() {
      var doc = document.documentElement;
      var scrollable = doc.scrollHeight - doc.clientHeight;
      var ratio = scrollable > 0 ? (window.scrollY || doc.scrollTop || 0) / scrollable : 0;
      var show = ratio >= 0.4 && !covering;
      sticky.hidden = !show;
      document.body.classList.toggle("has-sticky-cta", show);
    }

    if (coverEls.length && "IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          entry.target.setAttribute("data-sticky-cover", entry.isIntersecting ? "1" : "0");
        });
        covering = coverEls.some(function (el) {
          return el.getAttribute("data-sticky-cover") === "1";
        });
        updateSticky();
      }, { threshold: 0.12 });
      coverEls.forEach(function (el) {
        observer.observe(el);
      });
    }

    window.addEventListener("scroll", updateSticky, { passive: true });
    window.addEventListener("resize", updateSticky);
    updateSticky();
  }
})();

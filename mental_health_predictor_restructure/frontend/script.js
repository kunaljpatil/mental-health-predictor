/* =========================================================
   Mental Health Score Predictor — script.js
   Handles validation, API communication and UI behaviour.
   All predictions come from the FastAPI backend — no
   client-side scoring logic exists in this file.
   ========================================================= */

const API_URL = "https://mental-health-predictor-ovtt.onrender.com/predict";

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- Mobile nav toggle ---------- */
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.querySelector(".nav-links");

  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  /* ---------- Start Prediction button ---------- */
  const startBtn = document.getElementById("startPredictionBtn");
  startBtn.addEventListener("click", () => {
    document.getElementById("predict").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------- Country "Other" reveal ---------- */
  const countrySelect = document.getElementById("country");
  const countryOtherInput = document.getElementById("countryOther");

  countrySelect.addEventListener("change", () => {
    if (countrySelect.value === "Other") {
      countryOtherInput.classList.add("visible");
      countryOtherInput.setAttribute("required", "true");
    } else {
      countryOtherInput.classList.remove("visible");
      countryOtherInput.removeAttribute("required");
      countryOtherInput.value = "";
    }
  });

  /* ---------- Form elements ---------- */
  const form = document.getElementById("predictionForm");
  const predictBtn = document.getElementById("predictBtn");
  const formErrorBanner = document.getElementById("formErrorBanner");
  const apiErrorBanner = document.getElementById("apiErrorBanner");
  const resultSection = document.getElementById("resultSection");

  const fields = {
    age: { el: document.getElementById("age"), min: 10, max: 100 },
    gender: { el: document.getElementById("gender") },
    country: { el: countrySelect },
    academicLevel: { el: document.getElementById("academicLevel") },
    platform: { el: document.getElementById("platform") },
    purpose: { el: document.getElementById("purpose") },
    usageHours: { el: document.getElementById("usageHours"), min: 0, max: 24 },
    dailyUnlocks: { el: document.getElementById("dailyUnlocks"), min: 0, max: Infinity },
    studyHours: { el: document.getElementById("studyHours"), min: 0, max: 24 },
    activityHours: { el: document.getElementById("activityHours"), min: 0, max: 24 },
    sleepHours: { el: document.getElementById("sleepHours"), min: 0, max: 24 },
    stressLevel: { el: document.getElementById("stressLevel") },
  };

  function setFieldError(name, message) {
    const errorEl = document.getElementById(`${fields[name].el.id}-error`);
    const fieldWrap = fields[name].el.closest(".field");
    if (errorEl) errorEl.textContent = message || "";
    if (fieldWrap) fieldWrap.classList.toggle("has-error", Boolean(message));
  }

  function clearAllErrors() {
    Object.keys(fields).forEach((name) => setFieldError(name, ""));
    hideBanner(formErrorBanner);
    hideBanner(apiErrorBanner);
  }

  function showBanner(banner, message) {
    banner.textContent = message;
    banner.hidden = false;
  }

  function hideBanner(banner) {
    banner.hidden = true;
    banner.textContent = "";
  }

  /* ---------- Validation ---------- */
  function validateNumberField(name, { required = true } = {}) {
    const { el, min, max } = fields[name];
    const raw = el.value.trim();

    if (required && raw === "") {
      setFieldError(name, "This field is required.");
      return null;
    }

    const value = Number(raw);

    if (Number.isNaN(value)) {
      setFieldError(name, "Please enter a valid number.");
      return null;
    }

    if (min !== undefined && value < min) {
      setFieldError(name, `Value must be at least ${min}.`);
      return null;
    }

    if (max !== undefined && max !== Infinity && value > max) {
      setFieldError(name, `Value must be at most ${max}.`);
      return null;
    }

    setFieldError(name, "");
    return value;
  }

  function validateSelectField(name) {
    const { el } = fields[name];
    if (!el.value) {
      setFieldError(name, "Please make a selection.");
      return null;
    }
    setFieldError(name, "");
    return el.value;
  }

  function validateCountry() {
    const base = validateSelectField("country");
    if (!base) return null;

    if (base === "Other") {
      const otherValue = countryOtherInput.value.trim();
      if (!otherValue) {
        setFieldError("country", "Please specify your country.");
        return null;
      }
      return otherValue;
    }
    return base;
  }

  function validateForm() {
    clearAllErrors();

    const age = validateNumberField("age");
    const gender = validateSelectField("gender");
    const country = validateCountry();
    const academicLevel = validateSelectField("academicLevel");
    const platform = validateSelectField("platform");
    const purpose = validateSelectField("purpose");
    const usageHours = validateNumberField("usageHours");
    const dailyUnlocks = validateNumberField("dailyUnlocks");
    const studyHours = validateNumberField("studyHours");
    const activityHours = validateNumberField("activityHours");
    const sleepHours = validateNumberField("sleepHours");
    const stressLevel = validateSelectField("stressLevel");

    const values = {
      age, gender, country, academicLevel, platform, purpose,
      usageHours, dailyUnlocks, studyHours, activityHours, sleepHours, stressLevel,
    };

    const isValid = Object.values(values).every(
      (v) => v !== null && v !== undefined && v !== ""
    );

    if (!isValid) {
      showBanner(formErrorBanner, "Please check your inputs and try again.");
      return null;
    }

    return values;
  }

  /* ---------- Score visualisation ---------- */
  const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // r = 88

  function getScoreCategory(score) {
    if (score <= 3) {
      return {
        state: "state-attention",
        label: "Needs Attention",
        message:
          "Your result suggests that some lifestyle factors may deserve attention. Consider maintaining healthy sleep, study and activity habits.",
      };
    }
    if (score <= 6) {
      return {
        state: "state-moderate",
        label: "Moderate",
        message:
          "Your result indicates a moderate range. Maintaining a balanced routine may be helpful.",
      };
    }
    if (score <= 8) {
      return {
        state: "state-good",
        label: "Good",
        message:
          "Your result indicates a positive range based on the model's prediction. Continue maintaining balanced lifestyle habits.",
      };
    }
    return {
      state: "state-excellent",
      label: "Excellent",
      message:
        "Your result indicates a positive range based on the model's prediction. Continue maintaining balanced lifestyle habits.",
    };
  }

  function renderResult(score) {
    const ringProgress = document.getElementById("ringProgress");
    const ringScore = document.getElementById("ringScore");
    const resultCategory = document.getElementById("resultCategory");
    const resultMessage = document.getElementById("resultMessage");

    const clamped = Math.max(0, Math.min(10, Number(score)));
    const category = getScoreCategory(clamped);

    resultSection.classList.remove(
      "state-attention", "state-moderate", "state-good", "state-excellent"
    );
    resultSection.classList.add(category.state);

    ringScore.textContent = Number.isInteger(clamped) ? clamped : clamped.toFixed(2);
    resultCategory.textContent = category.label;
    resultMessage.textContent = category.message;

    // reset then animate the ring fill
    ringProgress.style.transition = "none";
    ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE;
    // force reflow so the transition re-triggers
    void ringProgress.getBoundingClientRect();
    ringProgress.style.transition = "";

    const offset = RING_CIRCUMFERENCE * (1 - clamped / 10);
    requestAnimationFrame(() => {
      ringProgress.style.strokeDashoffset = offset;
    });

    resultSection.hidden = false;
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- Loading state ---------- */
  function setLoading(isLoading) {
    predictBtn.disabled = isLoading;
    predictBtn.classList.toggle("is-loading", isLoading);
    predictBtn.querySelector(".btn-label").textContent = isLoading
      ? "Analyzing Your Data..."
      : "Predict Mental Health Score";
  }

  /* ---------- Submit handler ---------- */
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideBanner(apiErrorBanner);
    resultSection.hidden = true;

    const values = validateForm();
    if (!values) return;

    const data = {
      age: Number(values.age),
      gender: values.gender,
      country: values.country,
      academic_level: values.academicLevel,
      most_used_platform: values.platform,
      purpose_of_use: values.purpose,
      avg_daily_usage_hours: Number(values.usageHours),
      daily_unlocks: Number(values.dailyUnlocks),
      study_hours: Number(values.studyHours),
      physical_activity_hours: Number(values.activityHours),
      sleep_hours_per_night: Number(values.sleepHours),
      stress_level: values.stressLevel,
    };

    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.status === 422 || response.status === 400) {
        console.error("Validation error from API:", response.status, await response.text());
        showBanner(apiErrorBanner, "Please check your inputs and try again.");
        return;
      }

      if (!response.ok) {
        const text = await response.text();
        console.error("Unexpected API error:", response.status, text);
        showBanner(apiErrorBanner, "Something went wrong while generating the prediction.");
        return;
      }

      const result = await response.json();
      const score = result.prediction_mental_health_score;

      if (score === undefined || score === null || Number.isNaN(Number(score))) {
        console.error("Malformed API response:", result);
        showBanner(apiErrorBanner, "Something went wrong while generating the prediction.");
        return;
      }

      renderResult(score);

    } catch (error) {
      console.error("Network / connection error:", error);
      showBanner(
        apiErrorBanner,
        "Unable to connect to the AI server. Please make sure the FastAPI backend is running on port 2200."
      );
    } finally {
      setLoading(false);
    }
  });

  /* ---------- Reset / Predict again ---------- */
  const resetBtn = document.getElementById("resetBtn");
  resetBtn.addEventListener("click", () => {
    form.reset();
    countryOtherInput.classList.remove("visible");
    countryOtherInput.removeAttribute("required");
    clearAllErrors();
    resultSection.hidden = true;
    document.getElementById("predict").scrollIntoView({ behavior: "smooth" });
    fields.age.el.focus();
  });

});

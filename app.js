
// ============================================
// PAINFUL ARTHROPLASTY NAVIGATOR
// PAN MVP v1
// AI-assisted design by Dr. Soheil Mehdipoor
// ============================================

"use strict";

// --------------------------------------------
// 1. JOINT-SPECIFIC DIFFERENTIAL DIAGNOSES
// --------------------------------------------

const PAN_DIAGNOSES = {
  TKA: [
    "Periprosthetic joint infection (PJI)",
    "Aseptic loosening",
    "Instability",
    "Malalignment / malrotation",
    "Patellofemoral disorder",
    "Stiffness / arthrofibrosis",
    "Extensor mechanism failure",
    "Polyethylene wear / implant failure",
    "Periprosthetic fracture",
    "Soft tissue pain",
    "Neuropathic / referred pain",
    "Complex regional pain syndrome"
  ],

  THA: [
    "Periprosthetic joint infection (PJI)",
    "Aseptic loosening",
    "Instability / dislocation",
    "Polyethylene or bearing wear",
    "Trunnionosis / adverse local tissue reaction",
    "Iliopsoas impingement",
    "Greater trochanteric pain syndrome",
    "Abductor insufficiency",
    "Periprosthetic fracture",
    "Leg length / offset problem",
    "Heterotopic ossification",
    "Neuropathic / referred spinal pain"
  ],

  TSA: [
    "Periprosthetic joint infection (PJI)",
    "Glenoid component loosening",
    "Humeral component loosening",
    "Rotator cuff failure",
    "Subscapularis failure",
    "Instability",
    "Component malposition",
    "Bearing wear",
    "Periprosthetic fracture",
    "Stiffness",
    "Neurological / referred pain"
  ],

  RSA: [
    "Periprosthetic joint infection (PJI)",
    "Instability",
    "Acromial fracture",
    "Scapular spine fracture",
    "Baseplate loosening",
    "Humeral component loosening",
    "Scapular notching",
    "Deltoid dysfunction",
    "Axillary nerve dysfunction",
    "Impingement",
    "Periprosthetic fracture",
    "Polyethylene wear",
    "Neuropathic / referred pain"
  ]
};

// --------------------------------------------
// 2. APPLICATION STATE
// --------------------------------------------

const PAN_STATE = {
  joint: null,
  selectedDiagnoses: [],
  lastAnalysis: null,
  reportLanguage: "en"
};

// --------------------------------------------
// 3. DOM HELPERS
// --------------------------------------------

function panGet(id) {
  return document.getElementById(id);
}

function panValue(id) {
  const element = panGet(id);
  return element ? element.value.trim() : "";
}

function panShow(id) {
  const element = panGet(id);
  if (element) element.classList.remove("hidden");
}

function panHide(id) {
  const element = panGet(id);
  if (element) element.classList.add("hidden");
}

function panSetText(id, value) {
  const element = panGet(id);
  if (element) element.textContent = value;
}

function panEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// --------------------------------------------
// 4. JOINT SELECTION
// --------------------------------------------

function panSelectJoint(joint) {
  if (!PAN_DIAGNOSES[joint]) return;

  PAN_STATE.joint = joint;
  PAN_STATE.selectedDiagnoses = [];
  PAN_STATE.lastAnalysis = null;

  document.querySelectorAll(".joint-card").forEach(card => {
    card.classList.toggle(
      "active",
      card.dataset.joint === joint
    );
  });

  panSetText(
    "selectedJointTitle",
    joint + " Assessment"
  );

  panRenderDiagnoses(joint);
  panShow("assessmentPanel");
  panHide("resultsPanel");

  panGet("assessmentPanel").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// --------------------------------------------
// 5. RENDER DIFFERENTIAL DIAGNOSES
// --------------------------------------------

function panRenderDiagnoses(joint) {
  const container = panGet("diagnosisOptions");
  if (!container) return;

  container.innerHTML = "";

  PAN_DIAGNOSES[joint].forEach((diagnosis, index) => {
    const label = document.createElement("label");
    label.className = "diagnosis-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = diagnosis;
    checkbox.id = "diagnosis_" + index;

    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        PAN_STATE.selectedDiagnoses.push(diagnosis);
      } else {
        PAN_STATE.selectedDiagnoses =
          PAN_STATE.selectedDiagnoses.filter(
            item => item !== diagnosis
          );
      }
    });

    const text = document.createElement("span");
    text.textContent = diagnosis;

    label.appendChild(checkbox);
    label.appendChild(text);
    container.appendChild(label);
  });
}

// --------------------------------------------
// 6. COLLECT CURRENT ASSESSMENT DATA
// --------------------------------------------

function panCollectData() {
  const fields = [
    "patientAge",
    "patientSex",
    "surgeryDate",
    "revisionCount",
    "implantModel",
    "fixation",
    "painOnset",
    "painDuration",
    "painScore",
    "painLocation",
    "painPattern",
    "physicalExam",
    "medicalHistory",
    "redFlags",
    "fever",
    "drainage",
    "esr",
    "crp",
    "synovialWbc",
    "synovialPmn",
    "culture",
    "alphaDefensin",
    "infectionNotes",
    "imaging",
    "additionalTests",
    "clinicalComments",
    "surgeonAssessment"
  ];

  const data = {};

  fields.forEach(id => {
    data[id] = panValue(id);
  });

  data.joint = PAN_STATE.joint;
  data.selectedDiagnoses = [
    ...PAN_STATE.selectedDiagnoses
  ];

  return data;
}
// --------------------------------------------
// 7. DATA QUALITY & MISSING INFORMATION
// --------------------------------------------

function panMissingData(data) {
  const missing = [];

  const requiredFields = [
    ["painOnset", "Pain onset / timeline"],
    ["painDuration", "Pain duration"],
    ["painLocation", "Pain location"],
    ["physicalExam", "Physical examination"],
    ["imaging", "Radiographic assessment"],
    ["medicalHistory", "Relevant medical history"]
  ];

  requiredFields.forEach(([key, label]) => {
    if (!data[key]) missing.push(label);
  });

  if (!data.esr) missing.push("ESR result");
  if (!data.crp) missing.push("CRP result");

  if (!data.surgeryDate) {
    missing.push("Index arthroplasty date");
  }

  if (!data.selectedDiagnoses.length) {
    missing.push("Differential diagnoses not selected");
  }

  return missing;
}

// --------------------------------------------
// 8. RED FLAG SCREENING
// --------------------------------------------

function panRedFlags(data) {
  const flags = [];

  if (data.fever === "Yes") {
    flags.push(
      "Reported fever: assess for systemic infection and clinical instability."
    );
  }

  if (data.drainage === "Yes") {
    flags.push(
      "Wound drainage or sinus tract reported: urgent PJI assessment is required."
    );
  }

  if (data.redFlags) {
    flags.push(
      "Additional clinician-entered red flags: " + data.redFlags
    );
  }

  const history = (
    data.medicalHistory + " " + data.physicalExam
  ).toLowerCase();

  if (
    history.includes("sepsis") ||
    history.includes("hemodynamic instability") ||
    history.includes("haemodynamic instability")
  ) {
    flags.push(
      "Possible systemic instability documented: urgent clinical assessment."
    );
  }

  if (
    history.includes("dislocation") ||
    history.includes("fracture")
  ) {
    flags.push(
      "Possible mechanical emergency documented: evaluate urgently."
    );
  }

  return flags;
}

// --------------------------------------------
// 9. NUMERIC VALUE VALIDATION
// --------------------------------------------

function panNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

// --------------------------------------------
// 10. PRELIMINARY PJI SCREENING
// --------------------------------------------

function panPjiAssessment(data) {
  const result = {
    level: "Insufficient Data",
    findings: [],
    limitations: [],
    nextSteps: []
  };

  const esr = panNumber(data.esr);
  const crp = panNumber(data.crp);
  const wbc = panNumber(data.synovialWbc);
  const pmn = panNumber(data.synovialPmn);

  const isShoulder =
    data.joint === "TSA" || data.joint === "RSA";

  const positiveCulture = data.culture === "Positive";
  const positiveAlpha = data.alphaDefensin === "Positive";

  const abnormalESR = esr !== null && esr > 30;
  const abnormalCRP = crp !== null && crp > 10;

  const findings = [];

  if (data.fever === "Yes") {
    findings.push("Fever reported.");
  }

  if (data.drainage === "Yes") {
    findings.push("Wound drainage / sinus tract reported.");
  }

  if (positiveCulture) {
    findings.push(
      "Positive culture reported. Organism, sample number and concordance require review."
    );
  }

  if (positiveAlpha) {
    findings.push("Positive alpha-defensin reported.");
  }

  if (abnormalESR) {
    findings.push("ESR above 30 mm/h.");
  }

  if (abnormalCRP) {
    findings.push("CRP above 10 mg/L.");
  }

  if (wbc !== null && wbc > 3000) {
    findings.push("Synovial WBC above 3000/µL.");
  }

  if (pmn !== null && pmn > 80) {
    findings.push("Synovial PMN above 80%.");
  }

  result.findings = findings;

  // Shoulder PJI requires a separate interpretation.
  if (isShoulder) {
    result.level = findings.length
      ? "Suspicion requiring further evaluation"
      : "Insufficient Data";

    result.limitations.push(
      "Hip/knee chronic PJI thresholds must not be directly applied to shoulder arthroplasty."
    );

    result.limitations.push(
      "Cutibacterium acnes and low-grade shoulder infection may occur with normal serum inflammatory markers."
    );

    result.limitations.push(
      "Culture interpretation requires organism identity, number of positive specimens, concordance and incubation duration."
    );

    result.nextSteps.push(
      "Review shoulder-specific ICM 2018 criteria independently."
    );

    result.nextSteps.push(
      "If suspicion persists, consider appropriate aspiration or multiple deep tissue samples with prolonged anaerobic incubation according to laboratory protocol."
    );

    result.nextSteps.push(
      "Do not exclude shoulder PJI solely because ESR or CRP is normal."
    );

    return result;
  }

  // Chronic hip/knee screening only.
  result.limitations.push(
    "The thresholds below are preliminary chronic hip/knee screening flags, not a complete diagnostic score."
  );

  result.limitations.push(
    "Do not use these thresholds as a substitute for ICM 2018, EBJIS 2021 or MSIS 2011 criteria."
  );

  result.limitations.push(
    "Early postoperative infection, recent antibiotics, inflammatory disease, crystals and other confounders require separate interpretation."
  );

  if (abnormalESR || abnormalCRP) {
    result.level = "Further PJI evaluation indicated";

    result.nextSteps.push(
      "Consider joint aspiration when clinically appropriate."
    );
  }

  if (wbc !== null || pmn !== null) {
    result.level = findings.length
      ? "PJI-related findings require formal criteria assessment"
      : "Synovial results available; interpretation required";
  }

  if (positiveCulture || positiveAlpha) {
    result.level = "PJI concern: specialist interpretation required";
  }

  if (
    esr === null ||
    crp === null
  ) {
    result.level = "Insufficient Data";

    result.nextSteps.push(
      "Complete missing serum inflammatory marker assessment when indicated."
    );
  }

  if (
    data.fever === "Yes" ||
    data.drainage === "Yes"
  ) {
    result.level = "Clinical infection concern";
  }

  if (result.level === "Insufficient Data") {
    result.nextSteps.push(
      "Complete the missing clinical and laboratory information."
    );
  }

  result.nextSteps.push(
    "If suspicion remains despite normal ESR/CRP, do not automatically exclude PJI."
  );

  result.nextSteps.push(
    "Negative culture alone does not exclude PJI."
  );

  return result;
}

// --------------------------------------------
// 11. DIFFERENTIAL DIAGNOSIS REVIEW
// --------------------------------------------

function panDifferentialReview(data) {
  const selected = data.selectedDiagnoses;

  if (!selected.length) {
    return [{
      diagnosis: "No differential diagnosis selected",
      status: "Not assessed",
      explanation:
        "Select one or more possible diagnoses for structured review."
    }];
  }

  return selected.map(diagnosis => ({
    diagnosis,
    status: "Requires clinical correlation",
    explanation:
      "This diagnosis was selected for consideration. Supporting evidence, evidence against and missing information must be reviewed by the treating surgeon."
  }));
}

// --------------------------------------------
// 12. PRELIMINARY CLINICAL SYNTHESIS
// --------------------------------------------

function panClinicalSynthesis(data, pji, missing, flags) {
  const statements = [];

  statements.push(
    "Joint module: " + data.joint
  );

  if (data.painOnset) {
    statements.push(
      "Pain timeline: " + data.painOnset
    );
  }

  if (data.selectedDiagnoses.length) {
    statements.push(
      "Selected differential diagnoses: " +
      data.selectedDiagnoses.join("; ")
    );
  } else {
    statements.push(
      "No differential diagnosis has been selected."
    );
  }

  statements.push(
    "PJI screening status: " + pji.level
  );

  if (missing.length) {
    statements.push(
      "Assessment incomplete: " + missing.length +
      " information item(s) missing."
    );
  }

  if (flags.length) {
    statements.push(
      "Clinical red flags identified: " + flags.length
    );
  }

  statements.push(
    "No definitive diagnosis or revision indication is generated by this preliminary synthesis."
  );

  return statements;
}

// --------------------------------------------
// 13. RESULT RENDERING
// --------------------------------------------

function panRenderList(items) {
  if (!items || !items.length) {
    return "<p>No information available.</p>";
  }

  return "<ul>" + items.map(item =>
    "<li>" + panEscape(item) + "</li>"
  ).join("") + "</ul>";
}

function panRenderResults(data, pji, missing, flags) {
  const redFlagContainer = panGet("redFlagResults");

  if (flags.length) {
    redFlagContainer.innerHTML =
      '<div class="red-flag">' +
      "<h3>Clinical Alerts</h3>" +
      panRenderList(flags) +
      "</div>";
  } else {
    redFlagContainer.innerHTML =
      '<div class="result-card neutral">' +
      "<strong>No red flags were entered.</strong>" +
      "<p>This does not establish clinical safety or exclude urgent pathology.</p>" +
      "</div>";
  }

  panGet("diagnosticSummary").innerHTML =
    '<div class="result-card neutral">' +
    "<h4>Preliminary Clinical Synthesis</h4>" +
    panRenderList(
      panClinicalSynthesis(data, pji, missing, flags)
    ) +
    "</div>";

  const differential = panDifferentialReview(data);

  panGet("differentialResults").innerHTML =
    differential.map(item =>
      '<div class="result-card neutral">' +
      "<h4>" + panEscape(item.diagnosis) + "</h4>" +
      "<p><strong>Status:</strong> " +
      panEscape(item.status) + "</p>" +
      "<p>" + panEscape(item.explanation) + "</p>" +
      "<p><strong>Supporting evidence:</strong> Requires surgeon review.</p>" +
      "<p><strong>Evidence against:</strong> Requires surgeon review.</p>" +
      "<p><strong>Missing information:</strong> Requires surgeon review.</p>" +
      "</div>"
    ).join("");

  const pjiClass =
    pji.level.includes("concern") ||
    pji.level.includes("indicated")
      ? "warning"
      : "neutral";

  panGet("pjiResults").innerHTML =
    '<div class="result-card ' + pjiClass + '">' +
    "<h4>" + panEscape(pji.level) + "</h4>" +
    "<h4>Recorded findings</h4>" +
    panRenderList(pji.findings) +
    "<h4>Interpretation limitations</h4>" +
    panRenderList(pji.limitations) +
    "<h4>Suggested next steps</h4>" +
    panRenderList(pji.nextSteps) +
    "</div>";

  panGet("missingResults").innerHTML =
    '<div class="result-card ' +
    (missing.length ? "warning" : "neutral") +
    '">' +
    (missing.length
      ? panRenderList(missing)
      : "<p>No missing items identified by the basic completeness check. This does not mean the assessment is comprehensive.</p>") +
    "</div>";

  const nextSteps = [
    "Review the clinical history and pain timeline.",
    "Correlate examination findings with imaging.",
    "Review all selected differential diagnoses.",
    "Complete missing information before making a definitive decision.",
    "Evaluate infection using an appropriate joint-specific validated framework.",
    "Do not recommend revision for unexplained pain without a defensible diagnosis."
  ];

  panGet("nextSteps").innerHTML =
    '<div class="result-card neutral">' +
    panRenderList(nextSteps) +
    "</div>";

  panGet("treatmentResults").innerHTML =
    '<div class="result-card warning">' +
    "<h4>Treatment decision not yet established</h4>" +
    "<p>This MVP stage does not generate an operative indication, revision strategy, implant selection or surgical technique.</p>" +
    "<p>These decisions require a completed diagnosis-specific treatment engine and surgeon approval.</p>" +
    "</div>";

  panSetText(
    "resultStatus",
    missing.length ? "Incomplete assessment" : "Preliminary analysis"
  );
}

// --------------------------------------------
// 14. RUN ANALYSIS
// --------------------------------------------

function panAnalyze() {
  if (!PAN_STATE.joint) {
    alert("Please select a joint module first.");
    return;
  }

  const data = panCollectData();

  const missing = panMissingData(data);
  const flags = panRedFlags(data);
  const pji = panPjiAssessment(data);

  PAN_STATE.lastAnalysis = {
    data,
    missing,
    flags,
    pji,
    differential: panDifferentialReview(data)
  };

  panRenderResults(data, pji, missing, flags);

  panShow("resultsPanel");

  panGet("resultsPanel").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// --------------------------------------------
// 15. REPORT CONTENT
// --------------------------------------------

function panBuildReport(language) {
  if (!PAN_STATE.lastAnalysis) {
    alert("Please analyze the assessment first.");
    return;
  }

  const result = PAN_STATE.lastAnalysis;
  const data = result.data;
  const fa = language === "fa";

  const title = fa
    ? "گزارش ارزیابی آرتروپلاستی دردناک"
    : "Painful Arthroplasty Clinical Assessment Report";

  const sections = fa ? {
    profile: "مشخصات بیمار و ایمپلنت",
    pain: "ارزیابی درد",
    examination: "شرح حال و معاینه",
    infection: "ارزیابی عفونت",
    diagnoses: "تشخیص‌های افتراقی انتخاب‌شده",
    missing: "اطلاعات ناقص",
    alerts: "هشدارهای بالینی",
    synthesis: "جمع‌بندی بالینی",
    decision: "تصمیم نهایی جراح"
  } : {
    profile: "Patient and Implant Profile",
    pain: "Pain Assessment",
    examination: "History and Examination",
    infection: "Infection Assessment",
    diagnoses: "Selected Differential Diagnoses",
    missing: "Missing Information",
    alerts: "Clinical Alerts",
    synthesis: "Clinical Synthesis",
    decision: "Surgeon's Final Decision"
  };

  const field = (label, value) =>
    "<p><strong>" + panEscape(label) +
    ":</strong> " + panEscape(value || (fa ? "ثبت نشده" : "Not recorded")) +
    "</p>";

  const list = items =>
    panRenderList(items);

  const diagnosisList = data.selectedDiagnoses.length
    ? data.selectedDiagnoses
    : [fa ? "تشخیصی انتخاب نشده است" : "No diagnosis selected"];

  const html = `
    <div class="report-header">
      <h2>${panEscape(title)}</h2>
      <p>AI-assisted design by Dr. Soheil Mehdipoor</p>
      <p>${panEscape(new Date().toLocaleString())}</p>
    </div>

    <h3>${sections.profile}</h3>
    ${field("Joint", data.joint)}
    ${field("Age", data.patientAge)}
    ${field("Sex", data.patientSex)}
    ${field("Index surgery date", data.surgeryDate)}
    ${field("Previous revisions", data.revisionCount)}
    ${field("Implant", data.implantModel)}
    ${field("Fixation", data.fixation)}

    <h3>${sections.pain}</h3>
    ${field("Pain onset", data.painOnset)}
    ${field("Duration", data.painDuration)}
    ${field("Pain score", data.painScore)}
    ${field("Location", data.painLocation)}
    ${field("Pattern", data.painPattern)}

    <h3>${sections.examination}</h3>
    ${field("Physical examination", data.physicalExam)}
    ${field("Medical history", data.medicalHistory)}
    ${field("Imaging", data.imaging)}
    ${field("Additional investigations", data.additionalTests)}

    <h3>${sections.infection}</h3>
    ${field("Fever", data.fever)}
    ${field("Wound drainage / sinus", data.drainage)}
    ${field("ESR", data.esr)}
    ${field("CRP", data.crp)}
    ${field("Synovial WBC", data.synovialWbc)}
    ${field("Synovial PMN", data.synovialPmn)}
    ${field("Culture", data.culture)}
    ${field("Alpha-defensin", data.alphaDefensin)}
    ${field("PJI screening status", result.pji.level)}
    <h4>Recorded PJI findings</h4>
    ${list(result.pji.findings)}
    <h4>Interpretation limitations</h4>
    ${list(result.pji.limitations)}

    <h3>${sections.diagnoses}</h3>
    ${list(diagnosisList)}

    <h3>${sections.missing}</h3>
    ${list(result.missing)}

    <h3>${sections.alerts}</h3>
    ${list(result.flags)}

    <h3>${sections.synthesis}</h3>
    ${list(panClinicalSynthesis(
      data, result.pji, result.missing, result.flags
    ))}

    <h3>${sections.decision}</h3>
    <p>${panEscape(data.surgeonAssessment || (fa
      ? "تصمیم نهایی ثبت نشده است."
      : "No final decision recorded."))}</p>

    <hr>
    <p><strong>Important:</strong> ${
      fa
        ? "این گزارش ابزار کمک‌تصمیم‌گیری است و جایگزین قضاوت بالینی جراح یا معیارهای تشخیصی معتبر نیست."
        : "This report is a clinical decision-support document and does not replace surgeon judgment or validated diagnostic criteria."
    }</p>
    <p>AI-assisted design by Dr. Soheil Mehdipoor</p>
  `;

  const report = panGet("finalReport");
  report.innerHTML = html;
  panShow("finalReport");

  PAN_STATE.reportLanguage = language;

  report.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

// --------------------------------------------
// 16. RESET ASSESSMENT
// --------------------------------------------

function panReset() {
  const form = panGet("panForm");

  if (form) form.reset();

  PAN_STATE.joint = null;
  PAN_STATE.selectedDiagnoses = [];
  PAN_STATE.lastAnalysis = null;

  document.querySelectorAll(".joint-card").forEach(card => {
    card.classList.remove("active");
  });

  panHide("assessmentPanel");
  panHide("resultsPanel");
  panHide("finalReport");

  panGet("diagnosisOptions").innerHTML = "";

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// --------------------------------------------
// 17. CLEAR CURRENT FORM
// --------------------------------------------

function panClearForm() {
  const form = panGet("panForm");

  if (!form) return;

  form.reset();

  PAN_STATE.selectedDiagnoses = [];
  PAN_STATE.lastAnalysis = null;

  panRenderDiagnoses(PAN_STATE.joint);

  panHide("resultsPanel");
}

// --------------------------------------------
// 18. EVENT CONNECTIONS
// --------------------------------------------

function panInitialize() {
  document.querySelectorAll(".joint-card").forEach(card => {
    card.addEventListener("click", () => {
      panSelectJoint(card.dataset.joint);
    });
  });

  panGet("analyzeBtn").addEventListener(
    "click", panAnalyze
  );

  panGet("resetBtn").addEventListener(
    "click", panReset
  );

  panGet("clearBtn").addEventListener(
    "click", panClearForm
  );

  panGet("reportEnBtn").addEventListener(
    "click", () => panBuildReport("en")
  );

  panGet("reportFaBtn").addEventListener(
    "click", () => panBuildReport("fa")
  );

  panGet("printBtn").addEventListener(
    "click", () => {
      if (!PAN_STATE.lastAnalysis) {
        alert("Please generate an analysis first.");
        return;
      }

      if (panGet("finalReport").classList.contains("hidden")) {
        panBuildReport(PAN_STATE.reportLanguage);
      }

      window.print();
    }
  );
}

// --------------------------------------------
// 19. START APPLICATION
// --------------------------------------------

document.addEventListener("DOMContentLoaded", panInitialize);

// ============================================
// PAN QUICK SELECTION + SPEECH TO TEXT
// Add this block at the END of the existing app.js
// ============================================

(function () {
  "use strict";

  function panQuickVoiceInit() {
    // Quick selection buttons
    document.querySelectorAll(".quick-option").forEach(function (button) {
      if (button.dataset.panReady === "1") return;
      button.dataset.panReady = "1";

      button.addEventListener("click", function () {
        const targetId = button.dataset.target;
        const value = button.dataset.value;
        const field = document.getElementById(targetId);

        if (!field || !value) return;

        let items = field.value
          .split(";")
          .map(function (item) { return item.trim(); })
          .filter(Boolean);

        const existingIndex = items.indexOf(value);

        if (existingIndex >= 0) {
          items.splice(existingIndex, 1);
          button.classList.remove("selected");
        } else {
          items.push(value);
          button.classList.add("selected");
        }

        field.value = items.join("; ");
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });

    // Speech recognition support
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    document.querySelectorAll(".voice-btn").forEach(function (button) {
      if (button.dataset.panReady === "1") return;
      button.dataset.panReady = "1";

      // Add language selector beside each voice button
      const languageSelect = document.createElement("select");
      languageSelect.className = "voice-language";
      languageSelect.setAttribute("aria-label", "Dictation language");

      languageSelect.innerHTML =
        '<option value="fa-IR">فارسی</option>' +
        '<option value="en-US" selected>English</option>';

      button.parentNode.insertBefore(languageSelect, button);

      const status = document.createElement("span");
      status.className = "voice-status";
      status.setAttribute("aria-live", "polite");
      button.insertAdjacentElement("afterend", status);

      if (!SpeechRecognition) {
        button.disabled = true;
        status.textContent =
          "Speech recognition is not supported by this browser.";
        return;
      }

      button.addEventListener("click", function () {
        const targetId = button.dataset.voiceTarget;
        const field = document.getElementById(targetId);

        if (!field) {
          status.textContent = "Target field not found.";
          return;
        }

        const recognition = new SpeechRecognition();

        recognition.lang = languageSelect.value;
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        button.disabled = true;
        button.classList.add("recording");
        button.textContent = "Listening...";
        status.textContent = "Speak now.";

        recognition.onresult = function (event) {
          const transcript = event.results[0][0].transcript.trim();

          if (transcript) {
            const previousText = field.value.trim();
            field.value = previousText
              ? previousText + " " + transcript
              : transcript;

            field.dispatchEvent(
              new Event("input", { bubbles: true })
            );
            field.dispatchEvent(
              new Event("change", { bubbles: true })
            );

            status.textContent = "Dictation added.";
          }
        };

        recognition.onerror = function (event) {
          const messages = {
            "not-allowed": "Microphone permission denied.",
            "no-speech": "No speech detected. Try again.",
            "audio-capture": "Microphone not available.",
            "network": "Speech service network error.",
            "language-not-supported": "Selected language is not supported."
          };

          status.textContent =
            messages[event.error] || "Dictation error: " + event.error;
        };

        recognition.onend = function () {
          button.disabled = false;
          button.classList.remove("recording");
          button.textContent = "🎤 Dictate";
        };

        try {
          recognition.start();
        } catch (error) {
          button.disabled = false;
          button.classList.remove("recording");
          button.textContent = "🎤 Dictate";
          status.textContent = "Could not start microphone. Try again.";
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", panQuickVoiceInit);
  } else {
    panQuickVoiceInit();
  }
})();

// ======================================================
// PAN JOINT-SPECIFIC EXAMINATION & IMAGING MODULE
// TKA / THA / TSA / RSA
// AI-assisted design by Dr. Soheil Mehdipoor
// ======================================================

(function () {
  "use strict";

  const PAN_JOINT_MODULES = {

    TKA: {
      exam: [
        "Wound condition",
        "Effusion",
        "Local warmth / erythema",
        "Range of motion",
        "Flexion contracture",
        "Varus / valgus stability in extension",
        "Varus / valgus stability in flexion",
        "Anteroposterior stability",
        "Patellar tracking",
        "Patellar mobility",
        "Extensor mechanism integrity",
        "Joint line tenderness",
        "Pes anserine / MCL / LCL tenderness",
        "Quadriceps strength",
        "Neurovascular status",
        "Hip and lumbar spine screening"
      ],
      imaging: [
        "Weight-bearing AP knee radiograph",
        "Lateral knee radiograph",
        "Patellar skyline / Merchant view",
        "Long-leg alignment radiograph",
        "Stress radiographs",
        "CT rotational profile",
        "CT for bone loss / component position",
        "Ultrasound for soft tissue assessment",
        "SPECT/CT when indicated",
        "Other imaging"
      ]
    },

    THA: {
      exam: [
        "Wound condition",
        "Local warmth / erythema",
        "Swelling / palpable mass",
        "Gait assessment",
        "Trendelenburg sign",
        "Abductor strength",
        "Hip range of motion",
        "Painful internal / external rotation",
        "Pain with resisted hip flexion",
        "Iliopsoas provocation",
        "Greater trochanter tenderness",
        "Leg length assessment",
        "Instability / apprehension",
        "Neurovascular status",
        "Lumbar spine screening"
      ],
      imaging: [
        "AP pelvis radiograph",
        "AP hip radiograph",
        "Lateral hip radiograph",
        "Comparison with previous radiographs",
        "Full-length lower limb radiograph",
        "CT for component position / version",
        "CT for osteolysis / bone loss",
        "Ultrasound for abductor / soft tissue",
        "Metal artifact reduction MRI",
        "Other imaging"
      ]
    },

    TSA: {
      exam: [
        "Wound condition",
        "Local warmth / erythema",
        "Swelling / effusion",
        "Active forward elevation",
        "Passive forward elevation",
        "External rotation",
        "Internal rotation",
        "Rotator cuff strength",
        "Subscapularis function",
        "Belly-press / lift-off test",
        "Instability assessment",
        "Deltoid function",
        "Axillary nerve sensation",
        "Neurovascular status",
        "Cervical spine screening"
      ],
      imaging: [
        "AP shoulder radiograph",
        "Grashey view",
        "Scapular Y view",
        "Axillary lateral view",
        "Comparison with previous radiographs",
        "CT for glenoid component / bone stock",
        "CT for component position",
        "Ultrasound for rotator cuff",
        "Metal artifact reduction MRI",
        "Other imaging"
      ]
    },

    RSA: {
      exam: [
        "Wound condition",
        "Local warmth / erythema",
        "Swelling / effusion",
        "Active forward elevation",
        "Passive forward elevation",
        "Deltoid strength",
        "Deltoid contraction in all heads",
        "Axillary nerve sensation",
        "External rotation strength",
        "Internal rotation function",
        "Instability assessment",
        "Acromial tenderness",
        "Scapular spine tenderness",
        "Scapular motion",
        "Neurovascular status",
        "Cervical spine screening"
      ],
      imaging: [
        "AP shoulder radiograph",
        "Grashey view",
        "Scapular Y view",
        "Axillary lateral view",
        "Comparison with previous radiographs",
        "CT for baseplate fixation",
        "CT for glenoid bone loss",
        "CT for acromial / scapular spine fracture",
        "Ultrasound when indicated",
        "Other imaging"
      ]
    }
  };

  const statusLabels = {
    not_assessed: "Not assessed",
    normal: "Normal",
    abnormal: "Abnormal"
  };

  function createField(item, type, index) {
    const key = type + "_" + index;
    const safeId = key.replace(/[^a-zA-Z0-9_]/g, "");

    return `
      <div class="pan-structured-field">
        <label for="pan_status_${safeId}">
          ${item}
        </label>

        <select
          id="pan_status_${safeId}"
          class="pan-structured-status"
          data-pan-type="${type}"
          data-pan-key="${safeId}"
          data-pan-label="${item}"
        >
          <option value="not_assessed">Not assessed</option>
          <option value="normal">Normal</option>
          <option value="abnormal">Abnormal</option>
        </select>

        <input
          type="text"
          id="pan_detail_${safeId}"
          class="pan-structured-detail"
          placeholder="Describe abnormal finding (optional)"
        />
      </div>
    `;
  }

  function renderJointModule(joint) {
    const form = document.getElementById("panForm");
    if (!form || !PAN_JOINT_MODULES[joint]) return;

    let container = document.getElementById("panJointDataSection");

    if (!container) {
      container = document.createElement("section");
      container.id = "panJointDataSection";
      container.className = "pan-joint-data-section";
      form.appendChild(container);
    }

    const module = PAN_JOINT_MODULES[joint];

    container.innerHTML = `
      <div class="pan-module-header">
        <h3>${joint} Structured Assessment</h3>
        <p>
          Select the status of each finding.
          Not assessed must not be interpreted as normal.
        </p>
      </div>

      <div class="pan-module-group">
        <h4>Joint-specific Physical Examination</h4>
        ${module.exam.map((item, index) =>
          createField(item, "exam", index)
        ).join("")}
      </div>

      <div class="pan-module-group">
        <h4>Imaging Assessment</h4>
        ${module.imaging.map((item, index) =>
          createField(item, "imaging", index)
        ).join("")}
      </div>

      <p class="pan-module-note">
        AI-assisted design by Dr. Soheil Mehdipoor
      </p>
    `;

    container.dataset.joint = joint;
  }

  function collectStructuredData() {
    const result = {
      exam: [],
      imaging: []
    };

    document.querySelectorAll(
      ".pan-structured-status"
    ).forEach(select => {

      const type = select.dataset.panType;
      const key = select.dataset.panKey;

      const detail = document.getElementById(
        "pan_detail_" + key
      );

      result[type].push({
        finding: select.dataset.panLabel,
        status: select.value,
        statusLabel: statusLabels[select.value],
        detail: detail ? detail.value.trim() : ""
      });
    });

    return result;
  }

  function renderStructuredResults(data) {
    const target = document.getElementById(
      "diagnosticSummary"
    );

    if (!target || !data) return;

    function buildGroup(title, items) {
      if (!items || !items.length) return "";

      const abnormal = items.filter(
        item => item.status === "abnormal"
      );

      const normal = items.filter(
        item => item.status === "normal"
      );

      const notAssessed = items.filter(
        item => item.status === "not_assessed"
      );

      function renderItems(list) {
        if (!list.length) {
          return "<p>None recorded.</p>";
        }

        return "<ul>" + list.map(item => `
          <li>
            <strong>${panEscape(item.finding)}</strong>
            ${item.detail
              ? " - " + panEscape(item.detail)
              : ""}
          </li>
        `).join("") + "</ul>";
      }

      return `
        <div class="result-card neutral">
          <h4>${title}</h4>

          <p>
            Abnormal: ${abnormal.length} |
            Normal: ${normal.length} |
            Not assessed: ${notAssessed.length}
          </p>

          <h5>Abnormal findings</h5>
          ${renderItems(abnormal)}

          <h5>Normal findings</h5>
          ${renderItems(normal)}

          <h5>Not assessed</h5>
          ${renderItems(notAssessed)}
        </div>
      `;
    }

    target.insertAdjacentHTML(
      "beforeend",
      buildGroup("Structured Physical Examination", data.exam) +
      buildGroup("Structured Imaging Assessment", data.imaging)
    );
  }

  function appendStructuredReport(language) {
    const report = document.getElementById("finalReport");
    if (!report || !PAN_STATE.lastAnalysis) return;

    const data = PAN_STATE.lastAnalysis.data.panStructured;

    if (!data) return;

    const fa = language === "fa";

    function group(title, items) {
      return `
        <h3>${title}</h3>
        <ul>
          ${items.map(item => `
            <li>
              <strong>${panEscape(item.finding)}</strong>:
              ${panEscape(item.statusLabel)}
              ${item.detail
                ? " - " + panEscape(item.detail)
                : ""}
            </li>
          `).join("")}
        </ul>
      `;
    }

    const html = `
      <div class="pan-report-structured">
        ${group(
          fa ? "معاینه اختصاصی مفصل" : "Joint-specific Examination",
          data.exam
        )}

        ${group(
          fa ? "ارزیابی تصویربرداری" : "Imaging Assessment",
          data.imaging
        )}
      </div>
    `;

    report.insertAdjacentHTML("beforeend", html);
  }

  // Preserve the original application functions.
  const originalSelectJoint = panSelectJoint;
  const originalCollectData = panCollectData;
  const originalAnalyze = panAnalyze;
  const originalBuildReport = panBuildReport;
  const originalClearForm = panClearForm;
  const originalReset = panReset;

  // Add joint-specific form rendering.
  panSelectJoint = function (joint) {
    originalSelectJoint(joint);
    renderJointModule(joint);
  };

  // Add structured findings to collected data.
  panCollectData = function () {
    const data = originalCollectData();
    data.panStructured = collectStructuredData();
    return data;
  };

  // Add structured findings to analysis results.
  panAnalyze = function () {
    originalAnalyze();

    if (PAN_STATE.lastAnalysis) {
      renderStructuredResults(
        PAN_STATE.lastAnalysis.data.panStructured
      );
    }
  };

  // Add structured findings to the final report.
  panBuildReport = function (language) {
    originalBuildReport(language);
    appendStructuredReport(language);
  };

  // Clear structured fields together with the original form.
  panClearForm = function () {
    originalClearForm();

    if (PAN_STATE.joint) {
      renderJointModule(PAN_STATE.joint);
    }
  };

  panReset = function () {
    originalReset();

    const container = document.getElementById(
      "panJointDataSection"
    );

    if (container) container.remove();
  };

})();

/* =====================================================
   PAN - DIAGNOSTIC EVIDENCE ENGINE v1
   Additive module. Do not replace existing app.js.
   AI-assisted design by Dr. Soheil Mehdipoor
===================================================== */

(function () {
  "use strict";

  const PAN_EVIDENCE_PROFILES = [
    {
      id: "PJI",
      match: /infection|PJI|periprosthetic joint infection/i,
      support: [
        { fields: ["fever"], re: /yes|present|positive|fever/i, label: "Reported fever" },
        { fields: ["drainage"], re: /yes|present|persistent|positive|drainage|sinus/i, label: "Wound drainage or sinus concern" },
        { fields: ["culture"], re: /positive|growth|detected|isolated/i, label: "Positive microbiology result" },
        { fields: ["infectionNotes", "clinicalComments"], re: /bacteremia|sinus tract|purulence|wound breakdown|previous PJI/i, label: "Infection-related clinical history" },
        { fields: ["esr"], re: /^(?:[4-9]\d|[1-9]\d{2,})(?:\.\d+)?$/, label: "Elevated ESR value (screening clue)" },
        { fields: ["crp"], re: /^(?:1[0-9]|[2-9]\d|[1-9]\d{2,})(?:\.\d+)?$/, label: "Elevated CRP value (screening clue)" }
      ],
      against: [],
      missing: ["fever", "drainage", "esr", "crp", "culture"]
    },
    {
      id: "LOOSENING",
      match: /loosening/i,
      support: [
        { fields: ["painPattern", "physicalExam"], re: /start.?up pain|weight.?bearing pain|progressive pain/i, label: "Pain pattern potentially compatible with loosening" },
        { fields: ["imaging", "additionalTests"], re: /progressive radiolucen|migration|subsidence|osteolysis|component loosening/i, label: "Imaging description suggestive of loosening" }
      ],
      against: [
        { fields: ["imaging"], re: /no loosening|well.fixed|no migration|no progressive radiolucen/i, label: "Imaging reported as stable" }
      ],
      missing: ["imaging", "painPattern"]
    },
    {
      id: "INSTABILITY",
      match: /instability|dislocation|subluxation/i,
      support: [
        { fields: ["painPattern", "physicalExam"], re: /giving way|apprehension|recurrent dislocation|subluxation|instability|feels unstable/i, label: "Symptoms or examination suggesting instability" },
        { fields: ["imaging"], re: /dislocation|subluxation|component malposition/i, label: "Imaging suggesting instability or malposition" }
      ],
      against: [
        { fields: ["physicalExam"], re: /stable throughout|no instability|no apprehension/i, label: "Clinical stability documented" }
      ],
      missing: ["physicalExam", "painPattern"]
    },
    {
      id: "MALPOSITION",
      match: /malalignment|malposition|malrotation|version|component position/i,
      support: [
        { fields: ["imaging", "additionalTests"], re: /malalignment|malrotation|excessive rotation|component malposition|abnormal version/i, label: "Imaging or assessment suggesting component malposition" }
      ],
      against: [
        { fields: ["imaging"], re: /acceptable alignment|acceptable position|normal rotation|well positioned/i, label: "Component position reported as acceptable" }
      ],
      missing: ["imaging"]
    },
    {
      id: "STIFFNESS",
      match: /stiffness|arthrofibrosis|limited range/i,
      support: [
        { fields: ["painPattern", "physicalExam"], re: /stiffness|limited ROM|restricted motion|flexion contracture|reduced range/i, label: "Restricted joint motion reported" }
      ],
      against: [
        { fields: ["physicalExam"], re: /full ROM|full range|normal range of motion/i, label: "Full range of motion documented" }
      ],
      missing: ["physicalExam"]
    },
    {
      id: "FRACTURE",
      match: /fracture/i,
      support: [
        { fields: ["painOnset", "painPattern", "physicalExam"], re: /fall|trauma|sudden severe pain|inability to bear weight|focal bony tenderness/i, label: "Clinical features raising fracture concern" },
        { fields: ["imaging"], re: /fracture|periprosthetic fracture|cortical break/i, label: "Fracture described on imaging" }
      ],
      against: [
        { fields: ["imaging"], re: /no fracture|fracture excluded/i, label: "No fracture reported on imaging" }
      ],
      missing: ["imaging"]
    },
    {
      id: "WEAR",
      match: /wear|polyethylene|implant failure|component breakage/i,
      support: [
        { fields: ["imaging", "additionalTests"], re: /polyethylene wear|liner wear|eccentric head|component breakage|implant failure|osteolysis/i, label: "Imaging or test findings suggesting wear or implant failure" }
      ],
      against: [
        { fields: ["imaging"], re: /no evidence of wear|no osteolysis|components intact/i, label: "No wear or implant failure reported" }
      ],
      missing: ["imaging"]
    },
    {
      id: "SOFT_TISSUE",
      match: /soft tissue|tendin|bursitis|iliopsoas|trochanter|impingement/i,
      support: [
        { fields: ["painLocation", "physicalExam"], re: /trochanter|iliopsoas|tendon|bursa|focal tenderness|resisted flexion|impingement/i, label: "Focal soft-tissue findings" },
        { fields: ["imaging", "additionalTests"], re: /tendinopathy|tendon tear|bursitis|abductor tear|soft tissue impingement/i, label: "Soft-tissue abnormality described" }
      ],
      against: [
        { fields: ["physicalExam"], re: /no focal tenderness|negative provocation|no tendon tenderness/i, label: "Relevant soft-tissue examination reported negative" }
      ],
      missing: ["physicalExam"]
    },
    {
      id: "CUFF",
      match: /rotator cuff|subscapularis|cuff failure/i,
      support: [
        { fields: ["physicalExam"], re: /weakness|positive belly.?press|positive lift.?off|drop arm|lag sign/i, label: "Examination suggesting cuff or subscapularis dysfunction" },
        { fields: ["imaging"], re: /cuff tear|subscapularis tear|tendon rupture|retraction/i, label: "Imaging suggesting cuff failure" }
      ],
      against: [
        { fields: ["physicalExam"], re: /intact cuff|normal cuff strength|negative belly.?press|negative lift.?off/i, label: "Cuff examination documented as reassuring" }
      ],
      missing: ["physicalExam", "imaging"]
    },
    {
      id: "ABDUCTOR",
      match: /abductor|gluteus medius|gluteus minimus|trendelenburg/i,
      support: [
        { fields: ["physicalExam"], re: /positive trendelenburg|abductor weakness|abductor insufficiency|gluteal weakness/i, label: "Examination suggesting abductor dysfunction" },
        { fields: ["imaging"], re: /abductor tear|gluteus medius tear|gluteus minimus tear/i, label: "Imaging suggesting abductor pathology" }
      ],
      against: [
        { fields: ["physicalExam"], re: /negative trendelenburg|normal abductor strength/i, label: "Abductor examination documented as reassuring" }
      ],
      missing: ["physicalExam"]
    },
    {
      id: "NEUROPATHIC",
      match: /neuropathic|nerve|radicular|CRPS|complex regional/i,
      support: [
        { fields: ["painPattern", "physicalExam", "clinicalComments"], re: /burning|electric shock|numbness|tingling|allodynia|radicular|sensory deficit|nerve palsy/i, label: "Neuropathic or neurological features" }
      ],
      against: [
        { fields: ["physicalExam"], re: /normal sensation|intact neurological|no sensory deficit/i, label: "No neurological deficit documented" }
      ],
      missing: ["physicalExam"]
    },
    {
      id: "PATELLOFEMORAL",
      match: /patellofemoral|patellar tracking|patellar maltracking/i,
      support: [
        { fields: ["painPattern", "physicalExam"], re: /stairs|chair rise|anterior knee pain|patellar maltracking|patellar crepitus/i, label: "Symptoms or findings compatible with patellofemoral pathology" }
      ],
      against: [
        { fields: ["physicalExam"], re: /normal patellar tracking|no patellar tenderness/i, label: "Patellofemoral examination documented as reassuring" }
      ],
      missing: ["physicalExam"]
    },
    {
      id: "EXTENSOR",
      match: /extensor mechanism|quadriceps rupture|patellar tendon/i,
      support: [
        { fields: ["physicalExam"], re: /extensor lag|unable to straight leg raise|quadriceps rupture|patellar tendon rupture/i, label: "Findings suggesting extensor mechanism dysfunction" },
        { fields: ["imaging"], re: /patellar tendon rupture|quadriceps tendon rupture|extensor mechanism disruption/i, label: "Imaging suggesting extensor mechanism failure" }
      ],
      against: [
        { fields: ["physicalExam"], re: /intact extensor mechanism|straight leg raise intact|no extensor lag/i, label: "Extensor mechanism documented as intact" }
      ],
      missing: ["physicalExam"]
    }
  ];

  const PAN_EVIDENCE_FIELD_LABELS = {
    painPattern: "Pain pattern",
    painLocation: "Pain location",
    painOnset: "Pain onset",
    painDuration: "Pain duration",
    physicalExam: "Clinical examination",
    imaging: "Imaging",
    additionalTests: "Additional investigations",
    fever: "Fever",
    drainage: "Wound drainage",
    esr: "ESR",
    crp: "CRP",
    culture: "Culture",
    infectionNotes: "Infection-related notes",
    clinicalComments: "Clinical comments"
  };

  function panEvidenceText(value) {
    if (value === null || value === undefined) return "";
    return String(value).trim();
  }

  function panEvidenceIsMissing(value) {
    const v = panEvidenceText(value).toLowerCase();
    return !v || v === "not assessed" || v === "not_assessed" ||
      v === "unknown" || v === "n/a" || v === "na";
  }

  function panEvidenceIsNegated(text, matchIndex) {
    const before = text.slice(Math.max(0, matchIndex - 35), matchIndex).toLowerCase();
    return /no\s+$|not\s+$|negative\s+for\s+$|without\s+$|absent\s+$|denies\s+$/.test(before);
  }

  function panEvidenceAdd(list, item) {
    if (!list.includes(item)) list.push(item);
  }

  function panEvidenceCollectStructured(data) {
    const output = [];

    const groups = data.panStructured || {};
    ["exam", "imaging"].forEach(group => {
      (groups[group] || []).forEach(item => {
        if (!item || !item.label) return;

        const status = String(item.status || "not_assessed").toLowerCase();
        const detail = panEvidenceText(item.detail);
        const label = String(item.label);

        if (status === "abnormal") {
          output.push({
            text: label + (detail ? ": " + detail : ""),
            kind: "abnormal",
            source: group
          });
        } else if (status === "normal") {
          output.push({
            text: label + (detail ? ": " + detail : ""),
            kind: "normal",
            source: group
          });
        } else {
          output.push({
            text: label,
            kind: "missing",
            source: group
          });
        }
      });
    });

    return output;
  }

  function panEvidenceFindDiagnosisProfile(diagnosis) {
    return PAN_EVIDENCE_PROFILES.find(p => p.match.test(diagnosis));
  }

  function panEvidenceEvaluateRule(rule, data) {
    const found = [];

    rule.fields.forEach(field => {
      const value = panEvidenceText(data[field]);
      if (!value) return;

      const match = rule.re.exec(value);
      if (!match) return;

      if (panEvidenceIsNegated(value, match.index)) {
        found.push({ type: "against", text: PAN_EVIDENCE_FIELD_LABELS[field] + ": " + value });
      } else {
        found.push({ type: "support", text: rule.label + " (" + PAN_EVIDENCE_FIELD_LABELS[field] + ")" });
      }
    });

    return found;
  }

  function panEvidenceEvaluateStructured(profile, structured) {
    const support = [];
    const against = [];

    structured.forEach(item => {
      profile.support.forEach(rule => {
        if (rule.re.test(item.text)) {
          if (item.kind === "normal") {
            against.push(item.text + " (documented normal)");
          } else if (item.kind === "abnormal") {
            support.push(item.text + " (documented abnormal)");
          }
        }
      });

      profile.against.forEach(rule => {
        if (rule.re.test(item.text)) {
          if (item.kind === "normal") {
            against.push(item.text + " (documented normal)");
          } else if (item.kind === "abnormal") {
            support.push(item.text + " (documented abnormal)");
          }
        }
      });
    });

    return { support, against };
  }

  function panEvidenceBuildForDiagnosis(diagnosis, data) {
    const profile = panEvidenceFindDiagnosisProfile(diagnosis);

    const result = {
      diagnosis,
      support: [],
      against: [],
      missing: [],
      status: "Insufficient information"
    };

    if (!profile) {
      result.missing.push("No specific evidence rules are configured for this diagnosis yet.");
      return result;
    }

    profile.support.forEach(rule => {
      panEvidenceEvaluateRule(rule, data).forEach(item => {
        panEvidenceAdd(item.type === "support" ? result.support : result.against, item.text);
      });
    });

    profile.against.forEach(rule => {
      panEvidenceEvaluateRule(rule, data).forEach(item => {
        panEvidenceAdd(item.type === "support" ? result.support : result.against, item.text);
      });
    });

    const structured = panEvidenceEvaluateStructured(
      profile,
      panEvidenceCollectStructured(data)
    );

    structured.support.forEach(x => panEvidenceAdd(result.support, x));
    structured.against.forEach(x => panEvidenceAdd(result.against, x));

    profile.missing.forEach(field => {
      if (panEvidenceIsMissing(data[field])) {
        panEvidenceAdd(result.missing, PAN_EVIDENCE_FIELD_LABELS[field] || field);
      }
    });

    if (result.support.length && result.against.length) {
      result.status = "Conflicting evidence";
    } else if (result.support.length) {
      result.status = "Evidence present - not diagnostic";
    } else if (result.against.length) {
      result.status = "Some evidence against - not excluded";
    }

    if (!result.support.length && !result.against.length) {
      result.status = "Insufficient information";
    }

    return result;
  }

  function panEvidenceEscape(value) {
    if (typeof panEscape === "function") return panEscape(value);
    return String(value).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function panEvidenceRender() {
    const data = PAN_STATE.lastAnalysis && PAN_STATE.lastAnalysis.data;
    const target = document.getElementById("diagnosticSummary");

    if (!data || !target) return;

    const diagnoses = data.selectedDiagnoses && data.selectedDiagnoses.length
      ? data.selectedDiagnoses
      : (PAN_DIAGNOSES[data.joint] || []);

    const results = diagnoses.map(d =>
      panEvidenceBuildForDiagnosis(d, data)
    );

    const html = `
      <section class="pan-evidence-engine">
        <h3>Diagnostic Evidence Review</h3>
        <p class="pan-evidence-warning">
          Evidence mapping is decision support only. It does not establish
          or exclude a diagnosis. Missing data are not negative findings.
        </p>

        ${results.map(r => `
          <article class="pan-evidence-card">
            <h4>${panEvidenceEscape(r.diagnosis)}</h4>
            <div class="pan-evidence-status">${panEvidenceEscape(r.status)}</div>

            <div class="pan-evidence-columns">
              <div>
                <strong>Supporting Evidence</strong>
                ${r.support.length
                  ? `<ul>${r.support.map(x => `<li>${panEvidenceEscape(x)}</li>`).join("")}</ul>`
                  : `<p class="pan-evidence-empty">No supporting evidence documented.</p>`}
              </div>

              <div>
                <strong>Evidence Against</strong>
                ${r.against.length
                  ? `<ul>${r.against.map(x => `<li>${panEvidenceEscape(x)}</li>`).join("")}</ul>`
                  : `<p class="pan-evidence-empty">No evidence against documented.</p>`}
              </div>

              <div>
                <strong>Missing Information</strong>
                ${r.missing.length
                  ? `<ul>${r.missing.map(x => `<li>${panEvidenceEscape(x)}</li>`).join("")}</ul>`
                  : `<p class="pan-evidence-empty">No configured missing fields identified.</p>`}
              </div>
            </div>
          </article>
        `).join("")}
      </section>
    `;

    const old = target.querySelector(".pan-evidence-engine");
    if (old) old.remove();
    target.insertAdjacentHTML("beforeend", html);
  }

  // Preserve the existing analysis function.
  const panPreviousAnalyze = window.panAnalyze;
  if (typeof panPreviousAnalyze === "function") {
    window.panAnalyze = function () {
      const result = panPreviousAnalyze.apply(this, arguments);
      panEvidenceRender();
      return result;
    };
  }

  // Add evidence review to the final report.
  const panPreviousBuildReport = window.panBuildReport;
  if (typeof panPreviousBuildReport === "function") {
    window.panBuildReport = function () {
      const result = panPreviousBuildReport.apply(this, arguments);

      const data = PAN_STATE.lastAnalysis && PAN_STATE.lastAnalysis.data;
      const report = document.getElementById("finalReport");

      if (!data || !report) return result;

      const diagnoses = data.selectedDiagnoses && data.selectedDiagnoses.length
        ? data.selectedDiagnoses
        : (PAN_DIAGNOSES[data.joint] || []);

      const evidence = diagnoses.map(d =>
        panEvidenceBuildForDiagnosis(d, data)
      );

      const section = document.createElement("section");
      section.className = "pan-evidence-report";
      section.innerHTML = `
        <h3>Diagnostic Evidence Review</h3>
        <p>Decision-support output only. Missing data are not negative findings.</p>
        ${evidence.map(r => `
          <div>
            <h4>${panEvidenceEscape(r.diagnosis)}</h4>
            <p><strong>Status:</strong> ${panEvidenceEscape(r.status)}</p>
            <p><strong>Supporting:</strong> ${panEvidenceEscape(r.support.join("; ") || "None documented")}</p>
            <p><strong>Against:</strong> ${panEvidenceEscape(r.against.join("; ") || "None documented")}</p>
            <p><strong>Missing:</strong> ${panEvidenceEscape(r.missing.join("; ") || "None identified by configured rules")}</p>
          </div>
        `).join("")}
      `;

      report.appendChild(section);
      return result;
    };
  }

  window.PAN_EVIDENCE_ENGINE = {
    version: "1.0",
    evaluate: panEvidenceBuildForDiagnosis,
    render: panEvidenceRender
  };

})();

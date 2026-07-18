const STORAGE_KEY = "survey-notebook.v1";

const state = {
  data: loadData(),
  route: { view: "home", jobId: null, sectionId: null },
  search: "",
  editing: null,
};

const app = document.querySelector("#app");
const actionBar = document.querySelector("#actionBar");
const backButton = document.querySelector("#backButton");
const searchButton = document.querySelector("#searchButton");
const themeToggle = document.querySelector("#themeToggle");
const searchPanel = document.querySelector("#searchPanel");
const searchInput = document.querySelector("#searchInput");
const screenTitle = document.querySelector("#screenTitle");
const viewLabel = document.querySelector("#viewLabel");
const dialog = document.querySelector("#editorDialog");
const editorForm = document.querySelector("#editorForm");
const dialogTitle = document.querySelector("#dialogTitle");
const dialogFields = document.querySelector("#dialogFields");
const themeColor = document.querySelector('meta[name="theme-color"]');
const splashScreen = document.querySelector("#splashScreen");
const THEME_KEY = "survey-notebook.theme";

function setTheme(theme, persist = true) {
  document.documentElement.dataset.theme = theme;
  themeColor.content = theme === "dark" ? "#0b1e1d" : "#0f4c4b";
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Attiva modalita chiara" : "Attiva modalita scura");
  themeToggle.title = themeToggle.getAttribute("aria-label");
  if (persist) localStorage.setItem(THEME_KEY, theme);
}

setTheme(localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light", false);

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return { jobs: [] };
  }

  try {
    const parsed = JSON.parse(saved);
    return parsed.jobs ? parsed : { jobs: [] };
  } catch {
    return { jobs: [] };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function formatDate(value, includeTime = false) {
  if (!value) return "";
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: includeTime ? "2-digit" : undefined,
    minute: includeTime ? "2-digit" : undefined,
  }).format(new Date(value));
}

function activeJob() {
  return state.data.jobs.find((job) => job.id === state.route.jobId);
}

function activeSection() {
  const job = activeJob();
  return job?.sections.find((section) => section.id === state.route.sectionId);
}

function normalize(value) {
  return String(value ?? "").toLowerCase().trim();
}

function matchesSearch(...values) {
  const query = normalize(state.search);
  if (!query) return true;
  return values.some((value) => normalize(value).includes(query));
}

function sortByDateDesc(items) {
  return [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function render() {
  const job = activeJob();
  const section = activeSection();
  backButton.disabled = state.route.view === "home";
  searchInput.value = state.search;

  if (state.route.view === "home") {
    screenTitle.textContent = "Survey Notebook";
    viewLabel.textContent = "Giornata di rilievo";
    renderHome();
  }

  if (state.route.view === "jobs") {
    screenTitle.textContent = "Giornate";
    viewLabel.textContent = "Archivio rilievi";
    renderJobs();
  }

  if (state.route.view === "sections" && job) {
    screenTitle.textContent = job.name;
    viewLabel.textContent = "Sezioni della giornata";
    renderSections(job);
  }

  if (state.route.view === "measures" && job && section) {
    screenTitle.textContent = section.name;
    viewLabel.textContent = job.name;
    renderMeasures(job, section);
  }
}

function renderHome() {
  const jobs = sortByDateDesc(state.data.jobs).filter((job) =>
    matchesSearch(job.name, job.operator, job.notes, job.sections.map((section) => section.name).join(" "))
  );
  const allMeasures = state.data.jobs.reduce(
    (total, job) => total + job.sections.reduce((sectionTotal, section) => sectionTotal + section.measures.length, 0),
    0
  );
  const latest = jobs.slice(0, 3);

  app.innerHTML = `
    <section class="home-hero">
      <div class="home-hero-copy">
        <p class="home-kicker">RILIEVO IN CANTIERE</p>
        <h2>Pronto per il prossimo punto.</h2>
        <p>Apri una giornata esistente oppure inizia il nuovo blocco di rilievo.</p>
        <button class="primary home-primary" data-action="new-job">Nuova giornata</button>
      </div>
    </section>
    <section class="home-summary" aria-label="Riepilogo taccuino">
      <article class="summary-item">
        <span>Giornate</span>
        <strong>${state.data.jobs.length}</strong>
      </article>
      <article class="summary-item">
        <span>Sezioni</span>
        <strong>${state.data.jobs.reduce((total, job) => total + job.sections.length, 0)}</strong>
      </article>
      <article class="summary-item">
        <span>Misure</span>
        <strong>${allMeasures}</strong>
      </article>
    </section>
    <section class="home-recent">
      <div class="section-heading">
        <div>
          <p>ATTIVITA RECENTE</p>
          <h2>Riprendi una giornata</h2>
        </div>
        <button class="secondary home-jobs-button" data-action="view-jobs">Tutte</button>
      </div>
      ${
        latest.length
          ? `<div class="notebook-list home-list">${latest.map(jobRow).join("")}</div>`
          : `<p class="home-empty">La prima giornata apparira qui quando la crei.</p>`
      }
    </section>
  `;

  actionBar.innerHTML = `
    <div class="action-main">
      <button class="primary" data-action="new-job">Nuova giornata</button>
      <button class="secondary" data-action="view-jobs">Giornate</button>
    </div>
  `;
}

function renderJobs() {
  const jobs = sortByDateDesc(state.data.jobs).filter((job) =>
    matchesSearch(job.name, job.operator, job.notes, job.sections.map((section) => section.name).join(" "))
  );

  app.innerHTML = jobs.length
    ? `<div class="notebook-list">${jobs.map(jobRow).join("")}</div>`
    : emptyState("Nessuna giornata", "Crea la prima giornata di rilievo per iniziare il taccuino digitale.", true);

  actionBar.innerHTML = `<div class="action-main"><button class="primary" data-action="new-job">Nuova giornata</button><button class="secondary" data-action="home">Home</button></div>`;
}

function jobRow(job) {
  const measureCount = job.sections.reduce((total, section) => total + section.measures.length, 0);
  return `
    <article class="row" data-open-job="${job.id}">
      <div class="row-main">
        <h2>${escapeHtml(job.name)}</h2>
        <p>Operatore: ${escapeHtml(job.operator || "Non indicato")}</p>
        <p>${formatDate(job.createdAt)} · ${job.sections.length} sezioni · ${measureCount} misure</p>
        ${job.notes ? `<p>${escapeHtml(job.notes)}</p>` : ""}
      </div>
      <div class="row-actions">
        <button class="small-button" data-action="edit-job" data-id="${job.id}" aria-label="Modifica">✎</button>
        <button class="small-button" data-action="delete-job" data-id="${job.id}" aria-label="Elimina">×</button>
      </div>
    </article>
  `;
}

function renderSections(job) {
  const sections = job.sections.filter((section) =>
    matchesSearch(section.name, section.notes, section.measures.map((measure) => `${measure.description} ${measure.notes}`).join(" "))
  );

  app.innerHTML = `
    ${jobMeta(job)}
    ${
      sections.length
        ? `<div class="notebook-list">${sections.map(sectionRow).join("")}</div>`
        : emptyState("Nessuna sezione", "Aggiungi una sezione libera, come Murata SX, Ordinata 145 o Baglio principale.")
    }
  `;

  actionBar.innerHTML = `
    <div class="action-main">
      <button class="primary" data-action="new-section">Nuova sezione</button>
    </div>
    <div class="action-tools">
      <button class="tool-button" data-action="export-day-csv" title="Esporta giornata in CSV">CSV</button>
      <button class="tool-button" data-action="export-day-pdf" title="Esporta giornata in PDF">PDF</button>
    </div>
  `;
}

function jobMeta(job) {
  return `
    <div class="meta-strip">
      <span class="chip">Operatore: ${escapeHtml(job.operator || "Non indicato")}</span>
      <span class="chip">Data: ${formatDate(job.createdAt)}</span>
      <span class="chip">${job.sections.length} sezioni</span>
    </div>
  `;
}

function sectionRow(section) {
  const last = section.measures.at(-1);
  return `
    <article class="row" data-open-section="${section.id}">
      <div class="row-main">
        <h2>${escapeHtml(section.name)}</h2>
        <p>${section.measures.length} misure${last ? ` · ultima ${formatDate(last.createdAt, true)}` : ""}</p>
        ${section.notes ? `<p>${escapeHtml(section.notes)}</p>` : ""}
      </div>
      <div class="row-actions">
        <button class="small-button" data-action="edit-section" data-id="${section.id}" aria-label="Modifica">✎</button>
        <button class="small-button" data-action="delete-section" data-id="${section.id}" aria-label="Elimina">×</button>
      </div>
    </article>
  `;
}

function renderMeasures(job, section) {
  const measures = section.measures.filter((measure) =>
    matchesSearch(
      measure.number,
      measure.description,
      measure.x,
      measure.y,
      measure.z,
      measure.mainValue,
      measure.notes,
      measure.operator
    )
  );

  app.innerHTML = `
    <div class="meta-strip">
      <span class="chip">${escapeHtml(job.name)}</span>
      <span class="chip">Sezione: ${escapeHtml(section.name)}</span>
      <span class="chip">${section.measures.length} misure</span>
    </div>
    ${
      measures.length
        ? `<div class="notebook-list">${measures.map(measureRow).join("")}</div>`
        : emptyState("Nessuna misura", "Inserisci una nuova misura rapida o duplica l'ultima quando lavori su punti simili.")
    }
  `;

  actionBar.innerHTML = `
    <div class="action-main">
      <button class="primary" data-action="new-measure">Nuova misura</button>
      <button class="secondary" data-action="duplicate-measure" ${section.measures.length ? "" : "disabled"}>Duplica</button>
    </div>
    <div class="action-tools">
      <button class="tool-button" data-action="export-section-csv" title="Esporta sezione in CSV">CSV</button>
      <button class="tool-button" data-action="export-section-pdf" title="Esporta sezione in PDF">PDF</button>
    </div>
  `;
}

function measureRow(measure) {
  return `
    <article class="row measure-row">
      <div class="measure-number">${String(measure.number).padStart(3, "0")}</div>
      <div class="row-main">
        <h3>${escapeHtml(measure.description || "Punto rilevato")}</h3>
        <p>${formatDate(measure.createdAt, true)} · Operatore: ${escapeHtml(measure.operator || "Non indicato")}</p>
        <div class="coords">
          <div class="coord"><span>X</span>${escapeHtml(measure.x)}</div>
          <div class="coord"><span>Y</span>${escapeHtml(measure.y)}</div>
          <div class="coord"><span>Z</span>${escapeHtml(measure.z)}</div>
        </div>
        ${measure.notes ? `<p>${escapeHtml(measure.notes)}</p>` : ""}
      </div>
      <div class="row-actions">
        <button class="small-button" data-action="edit-measure" data-id="${measure.id}" aria-label="Modifica">✎</button>
        <button class="small-button" data-action="delete-measure" data-id="${measure.id}" aria-label="Elimina">×</button>
      </div>
    </article>
  `;
}

function emptyState(title, text, showInstruments = false) {
  return `
    <section class="empty-state ${showInstruments ? "instrument-backdrop" : ""}">
      <h2>${title}</h2>
      <p>${text}</p>
    </section>
  `;
}

function openEditor(type, item = null, defaults = null) {
  state.editing = { type, item };
  const config = editorConfig(type, item, defaults);
  dialogTitle.textContent = config.title;
  dialogFields.innerHTML = config.fields.map(fieldMarkup).join("");
  dialog.showModal();
  const first = dialogFields.querySelector("input, textarea");
  first?.focus();
}

function editorConfig(type, item, defaultsOverride = null) {
  const defaults = item || defaultsOverride || {};

  if (type === "job") {
    return {
      title: item ? "Modifica giornata" : "Nuova giornata lavorativa",
      fields: [
        field("name", "Cantiere o riferimento", defaults.name, "text"),
        field("operator", "Operatore", defaults.operator, "text"),
        field("notes", "Note della giornata", defaults.notes, "textarea", false, true),
      ],
    };
  }

  if (type === "section") {
    return {
      title: item ? "Modifica sezione" : "Nuova sezione",
      fields: [
        field("name", "Nome sezione", defaults.name, "text", true),
        field("notes", "Note sezione", defaults.notes, "textarea", false, true),
      ],
    };
  }

  return {
    title: item ? `Misura ${String(item.number).padStart(3, "0")}` : "Nuova misura rapida",
    fields: [
      field("x", "Coordinata X", defaults.x, "number", true),
      field("y", "Coordinata Y", defaults.y, "number", true),
      field("z", "Coordinata Z", defaults.z, "number", true),
      field("notes", "Note", defaults.notes, "textarea", false, true),
    ],
  };
}

function field(name, label, value = "", type = "text", required = false, wide = false, disabled = false) {
  return { name, label, value: value ?? "", type, required, wide, disabled };
}

function fieldMarkup(item) {
  const required = item.required ? "required" : "";
  const disabled = item.disabled ? "disabled" : "";
  const wide = item.wide || item.type === "textarea" ? "wide" : "";
  if (item.type === "textarea") {
    return `
      <div class="field ${wide}">
        <label for="${item.name}">${item.label}</label>
        <textarea id="${item.name}" name="${item.name}" ${required} ${disabled}>${escapeHtml(item.value)}</textarea>
      </div>
    `;
  }

  const step = item.type === "number" ? 'step="0.001" inputmode="decimal"' : "";
  return `
    <div class="field ${wide}">
      <label for="${item.name}">${item.label}</label>
      <input id="${item.name}" name="${item.name}" type="${item.type}" value="${escapeHtml(item.value)}" ${required} ${disabled} ${step}>
    </div>
  `;
}

editorForm.addEventListener("submit", (event) => {
  if (event.submitter?.value === "cancel") return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(editorForm).entries());
  saveEditor(values);
  dialog.close();
});

editorForm.querySelectorAll('[value="cancel"]').forEach((button) => {
  button.formNoValidate = true;
});

function saveEditor(values) {
  const { type, item } = state.editing;

  if (type === "job") {
    if (item) {
      Object.assign(item, values);
    } else {
      state.data.jobs.push({
        id: uid("job"),
        name: values.name.trim() || `Giornata ${formatDate(nowIso())}`,
        operator: values.operator.trim(),
        notes: values.notes.trim(),
        createdAt: nowIso(),
        sections: [],
      });
    }
  }

  if (type === "section") {
    const job = activeJob();
    if (item) {
      Object.assign(item, values);
    } else {
      job.sections.push({
        id: uid("section"),
        name: values.name.trim(),
        notes: values.notes.trim(),
        createdAt: nowIso(),
        measures: [],
      });
    }
  }

  if (type === "measure") {
    const section = activeSection();
    const job = activeJob();
    const payload = {
      description: item?.description || "Punto rilevato",
      x: values.x,
      y: values.y,
      z: values.z,
      mainValue: values.z,
      notes: values.notes.trim(),
      operator: item?.operator || job?.operator || "",
    };

    if (item) {
      Object.assign(item, payload);
    } else {
      section.measures.push({
        id: uid("measure"),
        number: nextMeasureNumber(section),
        createdAt: nowIso(),
        ...payload,
      });
    }
  }

  saveData();
  render();
}

function nextMeasureNumber(section) {
  return section.measures.reduce((max, measure) => Math.max(max, Number(measure.number) || 0), 0) + 1;
}

function duplicateLastMeasure() {
  const section = activeSection();
  const last = section.measures.at(-1);
  if (!last) return;
  openEditor("measure", null, {
    x: last.x,
    y: last.y,
    z: last.z,
    notes: last.notes,
  });
}

function deleteItem(type, id) {
  const job = activeJob();
  const section = activeSection();
  const labels = {
    job: "Eliminare questa giornata e tutte le sezioni?",
    section: "Eliminare questa sezione e tutte le misure?",
    measure: "Eliminare questa misura?",
  };
  if (!confirm(labels[type])) return;

  if (type === "job") {
    state.data.jobs = state.data.jobs.filter((item) => item.id !== id);
    state.route = { view: state.route.view === "home" ? "home" : "jobs", jobId: null, sectionId: null };
  }

  if (type === "section") {
    job.sections = job.sections.filter((item) => item.id !== id);
    state.route = { view: "sections", jobId: job.id, sectionId: null };
  }

  if (type === "measure") {
    section.measures = section.measures.filter((item) => item.id !== id);
  }

  saveData();
  render();
}

function sortMeasures() {
  const section = activeSection();
  section.measures.sort((a, b) => a.number - b.number);
  saveData();
  render();
}

document.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  const openJob = event.target.closest("[data-open-job]");
  const openSection = event.target.closest("[data-open-section]");

  if (actionButton) {
    event.stopPropagation();
    const action = actionButton.dataset.action;
    const id = actionButton.dataset.id;
    handleAction(action, id);
    return;
  }

  if (openJob) {
    state.route = { view: "sections", jobId: openJob.dataset.openJob, sectionId: null };
    render();
  }

  if (openSection) {
    state.route = { view: "measures", jobId: state.route.jobId, sectionId: openSection.dataset.openSection };
    render();
  }
});

function handleAction(action, id) {
  const job = activeJob();
  const section = activeSection();

  if (action === "new-job") openEditor("job");
  if (action === "home") {
    state.route = { view: "home", jobId: null, sectionId: null };
    render();
  }
  if (action === "view-jobs") {
    state.route = { view: "jobs", jobId: null, sectionId: null };
    render();
  }
  if (action === "edit-job") openEditor("job", state.data.jobs.find((item) => item.id === id));
  if (action === "delete-job") deleteItem("job", id);
  if (action === "new-section") openEditor("section");
  if (action === "edit-section") openEditor("section", job.sections.find((item) => item.id === id));
  if (action === "delete-section") deleteItem("section", id);
  if (action === "new-measure") openEditor("measure");
  if (action === "edit-measure") openEditor("measure", section.measures.find((item) => item.id === id));
  if (action === "delete-measure") deleteItem("measure", id);
  if (action === "duplicate-measure") duplicateLastMeasure();
  if (action === "sort-measures") sortMeasures();
  if (action === "export-day-csv") exportCsv(job);
  if (action === "export-day-pdf") exportPdf(job);
  if (action === "export-section-csv") exportCsv(job, section);
  if (action === "export-section-pdf") exportPdf(job, section);
}

backButton.addEventListener("click", () => {
  if (state.route.view === "measures") {
    state.route = { view: "sections", jobId: state.route.jobId, sectionId: null };
  } else if (state.route.view === "sections") {
    state.route = { view: "jobs", jobId: null, sectionId: null };
  } else if (state.route.view === "jobs") {
    state.route = { view: "home", jobId: null, sectionId: null };
  }
  render();
});

searchButton.addEventListener("click", () => {
  searchPanel.hidden = !searchPanel.hidden;
  if (!searchPanel.hidden) searchInput.focus();
});

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
});

searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  render();
});

function exportCsv(job, targetSection = null) {
  const sections = targetSection ? [targetSection] : job.sections;
  const rows = [
    ["Giornata", job.name],
    ["Operatore", job.operator],
    ["Data", formatDate(job.createdAt)],
    ["Note", job.notes],
    ...(targetSection ? [["Sezione", targetSection.name]] : []),
    [],
    ["Sezione", "Numero", "X", "Y", "Z", "Note", "Data/Ora", "Operatore"],
  ];

  sections.forEach((section) => {
    section.measures.forEach((measure) => {
      rows.push([
        section.name,
        String(measure.number).padStart(3, "0"),
        measure.x,
        measure.y,
        measure.z,
        measure.notes,
        formatDate(measure.createdAt, true),
        measure.operator,
      ]);
    });
  });

  const csv = rows.map((row) => row.map(csvCell).join(";")).join("\n");
  const filename = targetSection
    ? `${slug(job.name)}-${slug(targetSection.name)}-misure.csv`
    : `${slug(job.name)}-misure.csv`;
  const content = `\ufeff${csv}`;

  if (window.AndroidBridge?.saveCsv) {
    window.AndroidBridge.saveCsv(filename, content);
    return;
  }

  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function csvCell(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function exportPdf(job, targetSection = null) {
  const sections = targetSection ? [targetSection] : job.sections;
  const printTitle = targetSection ? `${job.name} - ${targetSection.name}` : job.name;
  const reportMarkup = `
    <article class="print-report">
    <h1>${escapeHtml(job.name)}</h1>
    <p><strong>Operatore:</strong> ${escapeHtml(job.operator || "")}</p>
    <p><strong>Data:</strong> ${formatDate(job.createdAt)}</p>
    ${job.notes ? `<p><strong>Note:</strong> ${escapeHtml(job.notes)}</p>` : ""}
    ${sections.map(printSection).join("")}
    </article>
  `;

  if (window.AndroidBridge?.printReport) {
    const documentMarkup = `<!doctype html><html lang="it"><head><meta charset="utf-8"><link rel="stylesheet" href="styles.css"></head><body>${reportMarkup}</body></html>`;
    window.AndroidBridge.printReport(printTitle, documentMarkup);
    return;
  }

  const template = document.createElement("template");
  template.innerHTML = reportMarkup.trim();
  const report = template.content.firstElementChild;
  app.appendChild(report);
  window.print();
  report.remove();
}

function printSection(section) {
  return `
    <h2>${escapeHtml(section.name)}</h2>
    ${section.notes ? `<p>${escapeHtml(section.notes)}</p>` : ""}
    <table>
      <thead>
        <tr>
          <th>N.</th>
          <th>X</th>
          <th>Y</th>
          <th>Z</th>
          <th>Note</th>
          <th>Data/Ora</th>
          <th>Operatore</th>
        </tr>
      </thead>
      <tbody>
        ${section.measures.map((measure) => `
          <tr>
            <td>${String(measure.number).padStart(3, "0")}</td>
            <td>${escapeHtml(measure.x)}</td>
            <td>${escapeHtml(measure.y)}</td>
            <td>${escapeHtml(measure.z)}</td>
            <td>${escapeHtml(measure.notes)}</td>
            <td>${formatDate(measure.createdAt, true)}</td>
            <td>${escapeHtml(measure.operator)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function slug(value) {
  return normalize(value).replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "survey-notebook";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

render();

function dismissSplash() {
  if (!splashScreen || splashScreen.classList.contains("is-hidden")) return;
  splashScreen?.classList.add("is-hidden");
  window.setTimeout(() => splashScreen?.remove(), 420);
}

splashScreen?.addEventListener("click", dismissSplash);
splashScreen?.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  dismissSplash();
});

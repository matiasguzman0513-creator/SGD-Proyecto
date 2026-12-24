const byId = (id) => document.getElementById(id);
const normalize = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const stateValues = [
  "Disponible",
  "En reunión",
  "En terreno",
  "Ocupado",
  "Fuera de oficina",
  "Sin estado registrado",
];
const availabilityStorageKey = "sgdMunicipalAvailability";
const demoOfficialsKey = "sgdAdminDemoOfficials";
const demoAvailabilityKey = "sgdFuncionarioDemoAvailability";
const historyStorageKey = "sgdMunicipalAvailabilityHistory";
const accountsKey = "sgdAdminDemoUsers";
const orgData =
  typeof municipalOrganization === "undefined" ? [] : municipalOrganization;
const readLocal = (key, fallback = {}) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

function create(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function options(select, values, placeholder) {
  const value = select.value;
  const list = values.map((item) =>
    Array.isArray(item) ? new Option(item[1], item[0]) : new Option(item, item),
  );
  select.replaceChildren(
    ...(placeholder ? [new Option(placeholder, "")] : []),
    ...list,
  );
  if (list.some((item) => item.value === value)) select.value = value;
}

const unique = (items) =>
  [...new Set(items.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
const officialKey = (person) =>
  [person.name, person.direction, person.department].join("|");
const affiliation = (person) => person.displayDirection || person.direction;
const officialName = (person) => person.displayName || person.name;
const idleRecord = {
  availability: "Sin estado registrado",
  estimatedEnd: "—",
  updatedAt: "—",
  expiresAt: "",
  message: "",
};

function flattenOrganization(nodes, parent = null) {
  return nodes.flatMap((node) => [
    { node, parent },
    ...flattenOrganization(node.children || [], node),
  ]);
}

const orgEntries = flattenOrganization(orgData);
const directionEntries = orgEntries.filter(
  ({ node }) => node.type === "Dirección",
);
const centralSlots = [
  ["Alcalde", "Alcalde"],
  ["Administración Municipal", "Administración Municipal"],
  ["Alcaldía", "Responsable de Alcaldía"],
  ["Secretaría Municipal", "Secretaría Municipal"],
  ["Control de Gestión Municipal", "Jefatura de Control de Gestión Municipal"],
  ["Gabinete", "Jefatura de Gabinete"],
];
const prioritySlots = [
  ...centralSlots,
  ...directionEntries.map(({ node }) => [node.name, node.name]),
];

function officialsFromOrganization() {
  return prioritySlots.flatMap(([nodeName, position]) => {
    const { node } =
      orgEntries.find((entry) => entry.node.name === nodeName) || {};
    if (!node) return [];
    const isDirection = node.type === "Dirección";
    const name = node.responsables?.[0]?.name || "Responsable por identificar";
    return [
      {
        name,
        position,
        direction: isDirection ? node.name : "Sin dirección asignada",
        displayDirection: nodeName,
        department: node.name,
      },
    ];
  });
}

const priorityOfficials =
  typeof getSgdV3Officials === "function"
    ? getSgdV3Officials()
    : officialsFromOrganization();

const namespaceSvg = "http://www.w3.org/2000/svg";

function makeIcon(name) {
  const svg = document.createElementNS(namespaceSvg, "svg");
  svg.classList.add("icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(namespaceSvg, "use");
  use.setAttribute("href", "#icon-" + name);
  svg.append(use);
  return svg;
}


const userSession = (() => {
  try {
    return JSON.parse(sessionStorage.getItem("sgd_demo_session")) || {};
  } catch {
    return {};
  }
})();

const username = typeof userSession.username === "string" ? userSession.username.trim() : "";
const storageObject = (key) => {
  const value = readLocal(key);
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
};
const storageArray = (key) => {
  const value = readLocal(key, []);
  return Array.isArray(value) ? value : [];
};

function resolveOfficial() {
  const records = [...priorityOfficials, ...storageArray(demoOfficialsKey)];
  const account = storageArray(accountsKey).find((entry) =>
    username && normalize(entry.username) === normalize(username),
  );

  if (account) {
    const linked = account.profile === "funcionario" && account.state === "Activo" &&
      records.find((person) => officialKey(person) === account.official);
    if (linked) return { person: linked, key: officialKey(linked) };
  } else if (username) {
    const candidates = records.filter((person) =>
      normalize(person.name) === normalize(username) ||
      normalize(officialName(person)) === normalize(username),
    );
    if (candidates.length === 1) {
      return { person: candidates[0], key: officialKey(candidates[0]) };
    }

    // Las versiones anteriores podían identificar a la persona desde su estado guardado.
    if (!candidates.length) {
      const legacy = Object.keys(storageObject(availabilityStorageKey))
        .filter((key) => normalize(key.split("|")[0]) === normalize(username));
      if (legacy.length === 1) {
        const [name, direction, department] = legacy[0].split("|");
        return { person: { name, direction, department }, key: legacy[0] };
      }
    }
  }

  return {
    person: { name: username || "Funcionario municipal" },
    key: "demo|" + normalize(username),
  };
}

let identity = resolveOfficial();
let saved = idleRecord;
let draftDirty = false;
let timerEnd = NaN;
const timedStates = new Set(stateValues.slice(1, 5));
const editableStates = stateValues.slice(0, -1);
const choices = ["check", "clock", "pin", "calendar", "exit"];
const endPattern = /^\d{2}:\d{2}$/;
const dateFormat = new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" });
const timeFormat = new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const availabilityForm = byId("availabilityForm");
const timeInput = byId("availabilityEnd");
const messageInput = byId("availabilityMessage");
const estimateGroup = byId("estimateGroup");
const feedback = byId("employeeAvailabilityMessage");

function availabilityKey() {
  return identity.key.startsWith("demo|") ? demoAvailabilityKey : availabilityStorageKey;
}

function renderIdentity() {
  const person = identity.person;
  const direction = affiliation(person);
  document.querySelectorAll("[data-official-name]").forEach((el) => {
    el.textContent = officialName(person);
  });
  document.querySelectorAll("[data-official-direction]").forEach((el) => {
    el.textContent = direction || "Sin dirección asignada";
  });
  byId("profilePosition").textContent = person.position || "—";
  byId("profileDirection").textContent = direction || "—";
  byId("profileDepartment").textContent = person.department && person.department !== direction ? person.department : "—";
  byId("profileUsername").textContent = username || "—";
  byId("messageAudience").textContent = identity.key.startsWith("demo|")
    ? "Mensaje guardado en este perfil de demostración"
    : "Visible para Secretaría al guardar";
}

function updateBadge(element, status) {
  element.textContent = status || "Sin estado registrado";
  element.dataset.status = element.textContent;
}

function makeBadge(status) {
  const element = create("span", undefined, "sgd-state");
  updateBadge(element, status);
  return element;
}

function renderOptions() {
  const field = byId("employeeStatusOptions");
  editableStates.forEach((state, index) => {
    const option = create("label", undefined, "employee-choice");
    const picture = create("span", undefined, "choice-icon");
    picture.dataset.status = state;
    picture.append(makeIcon(choices[index]));

    const radio = create("input");
    radio.type = "radio";
    radio.name = "availabilityStatus";
    radio.value = state;
    radio.required = index === 0;

    option.append(picture, create("strong", state), radio);
    field.append(option);
  });
}

function formatEnd(record) {
  if (!timedStates.has(record.availability)) return "—";
  if (!endPattern.test(record.estimatedEnd)) return "Indefinido";

  const expiration = new Date(record.expiresAt || NaN);
  if (Number.isFinite(expiration.getTime())) {
    return expiration.toDateString() === new Date().toDateString()
      ? "Hoy, " + timeFormat.format(expiration)
      : dateFormat.format(expiration);
  }

  return record.estimatedEnd;
}

function tick() {
  if (!Number.isFinite(timerEnd)) return;

  const seconds = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
  const minutes = Math.ceil(seconds / 60);
  const label = seconds === 0
    ? "Término alcanzado"
    : seconds < 60
      ? "Menos de un minuto restante"
      : minutes + (minutes === 1 ? " min restante" : " min restantes");
  const countdown = byId("homeCountdown");
  if (countdown.textContent !== label) countdown.textContent = label;
}

function renderSaved() {
  updateBadge(byId("currentAvailability"), saved.availability);
  updateBadge(byId("availabilitySavedStatus"), saved.availability);

  byId("lastUpdate").textContent =
    saved.updatedAt === "—" ? "Sin actualizaciones" : "Actualizado: " + saved.updatedAt;
  byId("availabilitySavedUpdate").textContent = saved.updatedAt || "—";
  const end = formatEnd(saved);
  byId("availabilitySavedEnd").textContent = end;

  const timed = timedStates.has(saved.availability);
  timerEnd = timed ? Date.parse(saved.expiresAt) : NaN;
  byId("homeTiming").hidden = !timed;
  byId("homeCountdown").textContent = Number.isFinite(timerEnd) ? "" : "Término estimado";
  byId("homeEstimatedEnd").textContent =
    Number.isFinite(timerEnd) ? "Término estimado · " + end : end;
  tick();
}

function readDraft() {
  const availability = availabilityForm.elements.availabilityStatus.value;
  const timed = timedStates.has(availability);
  const estimate = availabilityForm.elements.hasEstimate.value;
  const withTime = timed && estimate === "yes";
  return {
    availability,
    timed,
    estimate,
    withTime,
    estimatedEnd: withTime ? timeInput.value : timed && estimate === "no" ? "Indefinido" : "—",
    message: withTime ? messageInput.value.trim() : "",
  };
}

function updateDraft() {
  const draft = readDraft();
  byId("schedule").hidden = !draft.timed;
  estimateGroup.disabled = !draft.timed;
  estimateGroup.querySelector("input").required = draft.timed;
  byId("estimatedEndGroup").hidden = !draft.withTime;
  byId("employeeMessageGroup").hidden = !draft.withTime;
  timeInput.disabled = !draft.withTime;
  timeInput.required = draft.withTime;
  messageInput.disabled = !draft.withTime;
  byId("messageCount").textContent = messageInput.value.length + " / " + messageInput.maxLength;

  byId("previewCard").hidden = !draftDirty || !draft.availability;
  updateBadge(byId("previewStatus"), draft.availability);
  byId("previewEnd").textContent = draft.withTime && draft.estimatedEnd
    ? "Hoy, " + draft.estimatedEnd
    : draft.timed && draft.estimate !== "no"
      ? "Por definir"
      : draft.estimatedEnd;
}

function resetDraft() {
  availabilityForm.reset();
  draftDirty = false;
  timeInput.setCustomValidity("");
  if (editableStates.includes(saved.availability)) {
    availabilityForm.elements.availabilityStatus.value = saved.availability;
  }
  if (timedStates.has(saved.availability)) {
    const hasEnd = endPattern.test(saved.estimatedEnd);
    availabilityForm.elements.hasEstimate.value = hasEnd ? "yes" : "no";
    if (hasEnd) {
      timeInput.value = saved.estimatedEnd;
      messageInput.value = saved.message || "";
    }
  }
  updateDraft();
}

availabilityForm.addEventListener("change", (event) => {
  draftDirty = true;
  feedback.textContent = "";
  timeInput.setCustomValidity("");
  if (event.target.name === "availabilityStatus") {
    estimateGroup.querySelectorAll("input").forEach((input) => { input.checked = false; });
    timeInput.value = "";
    messageInput.value = "";
  }
  updateDraft();
});

[timeInput, messageInput].forEach((element) => {
  element.addEventListener("input", () => {
    draftDirty = true;
    feedback.textContent = "";
    timeInput.setCustomValidity("");
    updateDraft();
  });
});

function normalizeHistoryEnd(entry) {
  return timedStates.has(entry.newStatus) ? (endPattern.test(entry.estimatedEnd) ? entry.estimatedEnd : "Indefinido") : "—";
}
function isOwnMovement(entry) {
  return entry.origin === "Funcionario" || (!entry.origin && entry.changedBy === "Funcionario");
}
function formatDate(value) {
  const date = new Date(value || NaN);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : "—";
}
function originBadge(entry) {
  const own = isOwnMovement(entry);
  const element = create("span", undefined, "origin");
  element.append(makeIcon(own ? "user" : "users"), own ? "Mi cuenta" : "Administración");
  return element;
}

function renderTable(id, rows, emptyMessage, size) {
  const body = byId(id);
  body.replaceChildren();

  if (!rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = size;
    cell.className = "subtle";
    cell.textContent = emptyMessage;
    return;
  }

  rows.forEach((values) => {
    const row = body.insertRow();
    values.forEach((value, index) => {
      const cell = row.appendChild(create(index === 0 ? "th" : "td"));
      if (index === 0) cell.scope = "row";
      cell.append(value);
    });
  });
}

function renderHistory() {
  const list = storageObject(historyStorageKey)[identity.key];
  const history = Array.isArray(list)
    ? list.filter((entry) => entry && typeof entry === "object")
      .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0))
    : [];

  renderTable("recentActivity", history.slice(0, 3).map((entry) => [
    formatDate(entry.date), makeBadge(entry.previousStatus), makeBadge(entry.newStatus), originBadge(entry),
  ]), "Todavía no hay movimientos registrados.", 4);

  const period = byId("historyPeriod").value;
  const state = byId("historyStatus").value;
  const origin = byId("historyOrigin").value;
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  if (period && period !== "today") cutoff.setDate(cutoff.getDate() - (Number(period) - 1));

  const rows = history.filter((entry) =>
    (!period || Date.parse(entry.date) >= cutoff.getTime()) &&
    (!state || entry.newStatus === state) &&
    (!origin || isOwnMovement(entry) === (origin === "own")),
  ).map((entry) => [
    formatDate(entry.date), makeBadge(entry.previousStatus), makeBadge(entry.newStatus),
    normalizeHistoryEnd(entry), originBadge(entry),
  ]);

  byId("historyCount").textContent = rows.length + (rows.length === 1 ? " movimiento" : " movimientos");
  renderTable("historyRows", rows,
    history.length ? "No hay movimientos que coincidan con los filtros." : "Todavía no hay movimientos registrados.", 5);
}

availabilityForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const draft = readDraft();
  if (!editableStates.includes(draft.availability)) return;
  const key = availabilityKey();
  const records = storageObject(key);
  const previous = { ...idleRecord, ...records[identity.key] };

  const now = new Date();
  let expiresAt = "";
  if (draft.withTime) {
    const [hours, minutes] = draft.estimatedEnd.split(":").map(Number);
    const end = new Date(now);
    end.setHours(hours, minutes, 0, 0);
    if (!(end > now)) {
      timeInput.setCustomValidity("Indica una hora de hoy posterior a la actual.");
      timeInput.reportValidity();
      return;
    }
    expiresAt = end.toISOString();
  }

  if (
    draft.availability === previous.availability &&
    draft.estimatedEnd === previous.estimatedEnd &&
    draft.message === previous.message &&
    expiresAt === previous.expiresAt
  ) {
    feedback.textContent = "Tu disponibilidad ya está guardada con estos datos.";
    resetDraft();
    return;
  }

  const next = {
    availability: draft.availability,
    estimatedEnd: draft.estimatedEnd,
    message: draft.message,
    expiresAt,
    updatedAt: dateFormat.format(now),
  };
  const history = storageObject(historyStorageKey);
  const priorHistory = Array.isArray(history[identity.key]) ? history[identity.key] : [];
  history[identity.key] = [{
    previousStatus: previous.availability,
    newStatus: next.availability,
    estimatedEnd: next.estimatedEnd,
    message: next.message,
    origin: "Funcionario",
    changedBy: officialName(identity.person),
    date: now.toISOString(),
  }, ...priorHistory];

  try {
    records[identity.key] = next;
    localStorage.setItem(key, JSON.stringify(records));
  } catch {
    feedback.textContent = "No se pudo guardar el estado en este navegador.";
    return;
  }

  let historyStored = true;
  try {
    localStorage.setItem(historyStorageKey, JSON.stringify(history));
  } catch {
    historyStored = false;
  }

  saved = next;
  renderSaved();
  resetDraft();
  renderHistory();
  feedback.textContent = historyStored
    ? "Disponibilidad actualizada."
    : "Disponibilidad actualizada. El movimiento no pudo guardarse en el historial.";
});

function refreshEmployee() {
  const nextIdentity = resolveOfficial();
  const identityChanged = identity.key !== nextIdentity.key;
  identity = nextIdentity;
  saved = { ...idleRecord, ...storageObject(availabilityKey())[identity.key] };

  renderIdentity();
  renderSaved();
  renderHistory();

  if (identityChanged || !draftDirty) resetDraft();
  else updateDraft();
}

editableStates.forEach((state) => byId("historyStatus").add(new Option(state, state)));
byId("historyFilters").addEventListener("change", renderHistory);
byId("historyFilters").addEventListener("reset", () => {
  window.setTimeout(renderHistory, 0);
});

const sidebar = byId("sidebar");
const menuToggle = byId("menuToggle");
const navItems = document.querySelectorAll(".sidebar-navigation [data-section]");
const views = Array.from(document.querySelectorAll(".content-section"));

function setMenuOpen(open) {
  sidebar.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
}

function showSection(id, focusHeading = true) {
  const view = views.find((section) => section.id === id);
  if (!view) return;

  views.forEach((section) => { section.hidden = section !== view; });
  navItems.forEach((button) => {
    const current = button.dataset.section === id;
    button.classList.toggle("active", current);
    if (current) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });

  setMenuOpen(false);
  if (focusHeading) {
    const heading = view.querySelector("h1");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  window.scrollTo(0, 0);
}

document.querySelectorAll("[data-section]").forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.section;
    if (location.hash !== "#" + id) location.hash = id;
    else showSection(id);
  });
});
window.addEventListener("hashchange", () => showSection(location.hash.slice(1) || "inicio"));

menuToggle.addEventListener("click", () => {
  const open = !sidebar.classList.contains("open");
  setMenuOpen(open);
  if (open) sidebar.querySelector('[aria-current="page"]')?.focus();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    setMenuOpen(false);
    menuToggle.focus();
  }
});
document.addEventListener("click", (event) => {
  if (!sidebar.contains(event.target) && !menuToggle.contains(event.target)) setMenuOpen(false);
});
byId("logoutButton").addEventListener("click", () => {
  if (!window.confirm("¿Estás seguro de que deseas cerrar sesión?")) return;
  sessionStorage.removeItem("sgd_demo_session");
  window.location.href = "../01-login/index.html";
});

renderOptions();
refreshEmployee();
showSection(location.hash.slice(1) || "inicio", false);
window.setInterval(tick, 1000);
window.addEventListener("storage", (event) => {
  if (
    event.storageArea === localStorage &&
    [availabilityStorageKey, demoAvailabilityKey, historyStorageKey, accountsKey, demoOfficialsKey, null].includes(event.key)
  ) {
    refreshEmployee();
  }
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refreshEmployee();
});

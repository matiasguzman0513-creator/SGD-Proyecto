const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const logoutButton = document.getElementById("logoutButton");
const adminName = document.getElementById("adminName");
const topbarName = document.getElementById("topbarName");
const navigationButtons = document.querySelectorAll("[data-view]");
const contentViews = document.querySelectorAll(".content-view");

const availableViews = [
  "dashboard",
  "availability",
  "agenda",
  "organization",
  "users",
  "audit",
];

function activateView(viewName) {
  if (!availableViews.includes(viewName)) {
    console.warn("Sección no reconocida:", viewName);
    return;
  }

  const selectedView = document.getElementById(`view-${viewName}`);

  if (!selectedView) {
    console.error(`No se encontró la vista: view-${viewName}`);
    return;
  }

  contentViews.forEach(function (view) {
    view.classList.remove("active");
  });

  selectedView.classList.add("active");

  document.querySelectorAll(".nav-link[data-view]").forEach(function (button) {
    const isActive = button.dataset.view === viewName;
    button.classList.toggle("active", isActive);

    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });

  if (window.innerWidth <= 768) {
    sidebar?.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

navigationButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    const selectedView = button.dataset.view;
    activateView(selectedView);
  });
});

if (menuToggle && sidebar) {
  menuToggle.setAttribute("aria-expanded", "false");

  menuToggle.addEventListener("click", function () {
    const isOpen = sidebar.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && sidebar) {
    sidebar.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
  }
});

document.addEventListener("click", function (event) {
  if (!sidebar || !menuToggle) return;

  const clickedOutsideSidebar =
    !sidebar.contains(event.target) && !menuToggle.contains(event.target);

  if (
    window.innerWidth <= 768 &&
    sidebar.classList.contains("open") &&
    clickedOutsideSidebar
  ) {
    sidebar.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
});

function loadAdministratorSession() {
  let demoSession = null;

  try {
    const savedSession = sessionStorage.getItem("sgd_demo_session");
    if (savedSession) {
      demoSession = JSON.parse(savedSession);
    }
  } catch (error) {
    console.error("No se pudo recuperar la sesión de demostración:", error);
  }

  const currentName = demoSession?.username?.trim() || "Administrador";

  if (adminName) adminName.textContent = currentName;
  if (topbarName) topbarName.textContent = currentName;

  const avatars = document.querySelectorAll(
    ".sidebar-profile .profile-avatar, .topbar-user .profile-avatar",
  );
  const initial = currentName.charAt(0).toUpperCase();

  avatars.forEach(function (avatar) {
    avatar.textContent = initial;
  });
}

if (logoutButton) {
  logoutButton.addEventListener("click", function () {
    const confirmLogout = window.confirm(
      "¿Estás seguro de que deseas cerrar sesión?",
    );

    if (!confirmLogout) return;

    sessionStorage.removeItem("sgd_demo_session");
    window.location.href = "../01-login/index.html";
  });
}

function initializeAdministrator() {
  loadAdministratorSession();
  activateView("dashboard");
  console.log("SGD Municipal: panel administrador iniciado correctamente.");
}

initializeAdministrator();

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

const timedStatuses = new Set(stateValues.slice(1, 5));
const availabilityStorageKey = "sgdMunicipalAvailability";
const historyStorageKey = "sgdMunicipalAvailabilityHistory";
const demoOfficialsKey = "sgdAdminDemoOfficials";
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

const pendingSlots = new Set([
  "Alcaldía",
  "Control de Gestión Municipal",
  "Gabinete",
  "SECPLA",
  "Dirección de Inspección Municipal",
  "Dirección de Informática",
]);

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
        editable:
          Boolean(node.responsables?.length) && !pendingSlots.has(nodeName),
      },
    ];
  });
}

const priorityOfficials =
  typeof getSgdV3Officials === "function"
    ? getSgdV3Officials()
    : officialsFromOrganization();

const municipalOfficials = [...priorityOfficials];

function refreshOfficialRecords() {
  const added = readLocal(demoOfficialsKey, []);

  municipalOfficials.splice(
    0,
    municipalOfficials.length,
    ...priorityOfficials,
    ...(Array.isArray(added) ? added : []),
  );

  const records = readLocal(availabilityStorageKey);

  municipalOfficials.forEach((person) => {
    const saved = records[officialKey(person)];
    Object.assign(person, idleRecord, saved || {}, { editable: true });
  });
}

function saveAvailability(person, previous) {
  const records = readLocal(availabilityStorageKey);
  const key = officialKey(person);

  records[key] = Object.fromEntries(
    Object.keys(idleRecord).map((field) => [field, person[field]]),
  );
  localStorage.setItem(availabilityStorageKey, JSON.stringify(records));

  const history = readLocal(historyStorageKey);
  const entries = Array.isArray(history[key]) ? history[key] : [];

  history[key] = [
    {
      previousStatus: previous.availability,
      newStatus: person.availability,
      estimatedEnd: person.estimatedEnd,
      message: person.message,
      changedBy: byId("topbarName").textContent || "Administrador",
      origin: "Administración",
      date: new Date().toISOString(),
    },
    ...entries,
  ];

  localStorage.setItem(historyStorageKey, JSON.stringify(history));
}

const searchBox = byId("availabilitySearch");
const directionFilter = byId("availabilityDepartmentFilter");
const statusFilter = byId("availabilityFilter");
const editor = byId("availabilityEditor");
const editorForm = byId("availabilityEditorForm");
const editorState = byId("availabilityEditorStatus");
const estimateField = byId("availabilityEditorEstimate");
const estimateRadios = Array.from(estimateField.querySelectorAll("input"));
const timeInput = byId("availabilityEditorTime");
const messageInput = byId("availabilityEditorMessage");
const indefiniteNote = byId("availabilityIndefiniteNote");

let editingOfficial = null;

function updateEditor() {
  const timed = timedStatuses.has(editorState.value);
  const hasEstimate = timed && editorForm.elements.hasEstimate.value === "yes";

  estimateField.hidden = !timed;
  estimateField.disabled = !timed;
  estimateRadios[0].required = timed;
  byId("availabilityEditorTimeField").hidden = !hasEstimate;
  byId("availabilityEditorMessageField").hidden = !hasEstimate;
  timeInput.required = hasEstimate;
  timeInput.disabled = !hasEstimate;
  timeInput.setCustomValidity("");
  messageInput.disabled = !hasEstimate;
  indefiniteNote.hidden = !(
    timed && editorForm.elements.hasEstimate.value === "no"
  );
}

function openAvailabilityEditor(person) {
  editingOfficial = officialKey(person);
  editorForm.reset();

  byId("availabilityEditorPerson").textContent = officialName(person);
  byId("availabilityEditorCurrent").textContent = person.availability;

  editorState.value =
    stateValues.includes(person.availability) &&
    person.availability !== stateValues.at(-1)
      ? person.availability
      : "";

  if (timedStatuses.has(editorState.value)) {
    const validTime = /^\d{2}:\d{2}$/.test(person.estimatedEnd);
    editorForm.elements.hasEstimate.value = validTime ? "yes" : "no";
    if (validTime) timeInput.value = person.estimatedEnd;
    messageInput.value = person.message || "";
  }

  updateEditor();
  editor.showModal();
  editorState.focus();
}

editorState.addEventListener("change", () => {
  estimateRadios.forEach((radio) => {
    radio.checked = false;
  });
  timeInput.value = "";
  messageInput.value = "";
  updateEditor();
});

estimateRadios.forEach((radio) =>
  radio.addEventListener("change", updateEditor),
);

timeInput.addEventListener("input", () => timeInput.setCustomValidity(""));

byId("availabilityEditorCancel").addEventListener("click", () =>
  editor.close(),
);

editor.addEventListener("close", () => {
  editingOfficial = null;
});

editorForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const person = municipalOfficials.find(
    (official) => officialKey(official) === editingOfficial,
  );

  if (!person?.editable) return;

  const availability = editorState.value;
  const timed = timedStatuses.has(availability);
  const hasEstimate = timed && editorForm.elements.hasEstimate.value === "yes";
  const estimatedEnd = hasEstimate
    ? timeInput.value
    : timed
      ? "Indefinido"
      : "—";

  const message = hasEstimate ? messageInput.value.trim() : "";
  const previous = { ...person };

  if (
    availability === person.availability &&
    estimatedEnd === person.estimatedEnd &&
    message === person.message
  ) {
    editor.close();
    return;
  }

  const now = new Date();
  let expiresAt = "";

  if (hasEstimate) {
    const [hours, minutes] = estimatedEnd.split(":").map(Number);
    const end = new Date(now);
    end.setHours(hours, minutes, 0, 0);

    if (!(end > now)) {
      timeInput.setCustomValidity(
        "Indica una hora de hoy posterior a la actual.",
      );
      timeInput.reportValidity();
      return;
    }

    expiresAt = end.toISOString();
  }

  Object.assign(person, {
    availability,
    estimatedEnd,
    expiresAt,
    message,
    updatedAt: now.toLocaleString("es-CL", {
      dateStyle: "short",
      timeStyle: "short",
    }),
  });

  saveAvailability(person, previous);
  editor.close();
  updateAvailabilityView();
  searchBox.focus();
});

function badge(state, person) {
  const element = create(person ? "button" : "span", state, "sgd-state");
  element.dataset.status = state;

  if (person) {
    element.type = "button";
    element.title = "Editar disponibilidad";
    element.setAttribute(
      "aria-label",
      state + ". Editar disponibilidad de " + officialName(person),
    );
    element.addEventListener("click", () => openAvailabilityEditor(person));
  }

  return element;
}

function renderTable(id, rows, size, emptyMessage) {
  const body = byId(id);
  body.replaceChildren();

  if (!rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = size;
    cell.className = "empty-state";
    cell.textContent = emptyMessage;
    return;
  }

  rows.forEach((values) => {
    const row = body.insertRow();

    values.forEach((value, index) => {
      const cell = index === 0 ? create("th") : row.insertCell();

      if (index === 0) {
        cell.scope = "row";
        row.prepend(cell);
      }

      if (value instanceof Node) cell.append(value);
      else cell.textContent = value || "—";
    });
  });
}

function endCell(person) {
  const field = create(
    "div",
    timedStatuses.has(person.availability)
      ? person.estimatedEnd === "—"
        ? "Indefinido"
        : person.estimatedEnd
      : "—",
  );

  if (person.expiresAt && timedStatuses.has(person.availability)) {
    const timer = create("small", undefined, "availability-timer");
    timer.dataset.sgdExpires = person.expiresAt;
    field.append(timer);
  }

  return field;
}

function refreshAdminTimers() {
  const now = Date.now();

  document.querySelectorAll("[data-sgd-expires]").forEach((label) => {
    const seconds = Math.max(
      0,
      Math.ceil((Date.parse(label.dataset.sgdExpires) - now) / 1000),
    );

    if (!Number.isFinite(seconds)) return;

    const duration = [
      Math.floor(seconds / 3600),
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ]
      .map((part) => String(part).padStart(2, "0"))
      .join(":");

    label.textContent = seconds ? duration : "Término alcanzado";
  });
}

function applyAvailabilityFilters() {
  const query = normalize(searchBox.value);

  const records = municipalOfficials.filter(
    (person) =>
      normalize(
        [
          officialName(person),
          person.position,
          affiliation(person),
          person.department,
        ].join(" "),
      ).includes(query) &&
      (!directionFilter.value ||
        affiliation(person) === directionFilter.value) &&
      (!statusFilter.value || person.availability === statusFilter.value),
  );

  const showMessages = records.some((person) => person.message?.trim());
  byId("availabilityMessageHeading").hidden = !showMessages;

  const rows = records.map((person) => [
    officialName(person),
    person.position,
    affiliation(person),
    person.editable
      ? badge(person.availability, person)
      : badge(
          person.availability === stateValues.at(-1)
            ? "Sin ficha habilitada"
            : person.availability,
        ),
    ...(showMessages
      ? [create("span", person.message?.trim() || "—", "availability-message")]
      : []),
    endCell(person),
    person.updatedAt,
  ]);

  renderTable(
    "availabilityTableBody",
    rows,
    showMessages ? 7 : 6,
    "No se encontraron funcionarios.",
  );

  refreshAdminTimers();
}

function updateAvailabilityView() {
  byId("totalEmployees").textContent = municipalOfficials.length;

  const ids = [
    "availableCount",
    "meetingCount",
    "fieldCount",
    "busyCount",
    "awayCount",
    "unknownCount",
  ];

  ids.forEach((id, i) => {
    const total = municipalOfficials.filter(
      (person) =>
        (stateValues.includes(person.availability)
          ? person.availability
          : stateValues.at(-1)) === stateValues[i],
    ).length;

    byId(id).textContent = total;
  });

  options(
    directionFilter,
    unique(municipalOfficials.map(affiliation)),
    "Todas las direcciones",
  );

  applyAvailabilityFilters();
  refreshTreeAvailability();
  document.dispatchEvent(new Event("sgd:availability"));
}

function initializeAvailability() {
  refreshOfficialRecords();
  updateAvailabilityView();

  [searchBox, directionFilter, statusFilter].forEach((element) =>
    element.addEventListener(
      element === searchBox ? "input" : "change",
      applyAvailabilityFilters,
    ),
  );

  window.setInterval(refreshAdminTimers, 1000);

  window.addEventListener("storage", (event) => {
    if (
      ![
        availabilityStorageKey,
        historyStorageKey,
        demoOfficialsKey,
        null,
      ].includes(event.key)
    ) {
      return;
    }

    refreshOfficialRecords();
    updateAvailabilityView();
  });
}

function refreshTreeAvailability() {
  const officialsByKey = new Map(
    municipalOfficials.map((person) => [officialKey(person), person]),
  );

  byId("orgChartTree")
    .querySelectorAll("[data-org-official]")
    .forEach((label) => {
      const state =
        officialsByKey.get(label.dataset.orgOfficial)?.availability ||
        "Sin estado registrado";

      if (label.dataset.status === state) return;

      label.dataset.status = state;
      label.textContent = state;
    });
}

function renderPriorityTree() {
  const direction = byId("organizationDirection");
  const department = byId("organizationDepartment");
  const chosenNode = directionEntries.find(
    ({ node }) => node.name === direction.value,
  )?.node;

  const departments = flattenOrganization(chosenNode?.children || []).map(
    ({ node }) => node.name,
  );

  byId("organizationDepartmentField").hidden = !departments.length;
  options(department, unique(departments), "Todos los departamentos");

  const query = normalize(byId("organizationSearch").value);

  const matches = (person) =>
    normalize(
      [officialName(person), person.position, affiliation(person)].join(" "),
    ).includes(query);

  const aliases = new Map(
    centralSlots.map(([nodeName, title]) => [title, nodeName]),
  );

  const matchCentral = (label) =>
    priorityOfficials.find((person) =>
      [person.position, person.department, person.direction].some(
        (value) =>
          normalize(value) === normalize(label) ||
          normalize(value) === normalize(aliases.get(label) || label),
      ),
    );

  const displayNode = (
    person,
    label,
    className,
    children = [],
    startOpen = false,
  ) => {
    const box = create("details", undefined, className + " org-toggle");
    box.open = startOpen;

    const summary = create("summary");
    summary.append(create("span", label, "org-summary-title"));
    box.append(summary);

    const content = create("div", undefined, "org-toggle-content");

    if (person) {
      const status = badge(person.availability || "Sin estado registrado");
      status.classList.add("org-status");
      status.dataset.orgOfficial = officialKey(person);
      content.append(create("p", officialName(person)), status);
    }

    content.append(...children);

    if (!content.childElementCount) {
      content.append(create("p", "Responsable por identificar"));
    }

    box.append(content);
    return box;
  };

  const displayUnit = (node, startOpen = false) =>
    displayNode(
      null,
      node.name,
      "org-child",
      [
        create("p", node.type || "Unidad municipal"),
        ...(node.children || []).map((child) => displayUnit(child, startOpen)),
      ],
      startOpen,
    );

  const canvas = byId("orgChartTree");
  canvas.replaceChildren();

  if (!priorityOfficials.length) {
    canvas.textContent =
      "No se pudieron cargar los puestos municipales desde los datos del proyecto.";
    return;
  }

  const mayor = matchCentral("Alcalde");

  if (!direction.value && (!query || (mayor && matches(mayor)))) {
    canvas.append(
      displayNode(mayor, "Alcalde", "org-root", [], Boolean(query)),
    );
  }

  const branches = create("div", undefined, "org-branches");
  const groups = [
    ["Administración Municipal", "Jefatura de Control de Gestión Municipal"],
    ["Responsable de Alcaldía", "Jefatura de Gabinete"],
    ["Secretaría Municipal"],
  ];

  if (!direction.value) {
    groups.forEach((group) => {
      const entries = group.map((role) => ({
        role,
        person: matchCentral(role),
      }));

      if (
        query &&
        !entries.some(
          ({ role, person }) =>
            normalize(role).includes(query) || (person && matches(person)),
        )
      ) {
        return;
      }

      const [parent, ...children] = entries;
      const branch = create("div", undefined, "org-branch");

      branch.append(
        displayNode(
          parent.person,
          parent.role,
          "org-branch-title",
          children.map(({ role, person }) =>
            displayNode(person, role, "org-child", [], Boolean(query)),
          ),
          Boolean(query),
        ),
      );

      branches.append(branch);
    });
  }

  const directions = directionEntries
    .filter(({ node }) => !direction.value || node.name === direction.value)
    .map(({ node }) => {
      const children = node.children || [];
      const selected = flattenOrganization(children).find(
        ({ node: unit }) => unit.name === department.value,
      );

      return {
        node,
        person: matchCentral(node.name),
        units: selected ? [selected.node] : children,
      };
    })
    .filter(
      ({ node, person, units }) =>
        !query ||
        normalize(node.name).includes(query) ||
        (person && matches(person)) ||
        flattenOrganization(units).some(({ node: unit }) =>
          normalize(unit.name).includes(query),
        ),
    );

  if (directions.length && !query && !direction.value) {
    const link = create(
      "a",
      "Direcciones de primer nivel",
      "org-branch-title org-direction-link",
    );
    link.href = "#priorityDirections";

    const branch = create("div", undefined, "org-branch");
    branch.append(link);
    branches.append(branch);
  }

  if (branches.childElementCount) canvas.append(branches);

  if (directions.length) {
    const section = create("section", undefined, "org-directions");
    section.id = "priorityDirections";

    section.append(
      create("h3", direction.value || "Direcciones de primer nivel"),
    );

    if (department.value) {
      section.append(create("p", "Departamento: " + department.value));
    }

    const cards = create("div", undefined, "org-direction-grid");
    const startOpen = Boolean(query || direction.value);

    directions.forEach(({ node, person, units }) =>
      cards.append(
        displayNode(
          person,
          node.name,
          "org-direction",
          units.map((unit) =>
            displayUnit(unit, Boolean(query || department.value)),
          ),
          startOpen,
        ),
      ),
    );

    section.append(cards);
    canvas.append(section);
  }

  if (!canvas.childElementCount) {
    canvas.textContent = "No se encontraron unidades o responsables.";
  }
}

options(
  byId("organizationDirection"),
  unique(directionEntries.map(({ node }) => node.name)),
  "Todas las entidades",
);

byId("organizationSearch").addEventListener("input", renderPriorityTree);

byId("organizationDirection").addEventListener("change", () => {
  byId("organizationDepartment").value = "";
  renderPriorityTree();
});

byId("organizationDepartment").addEventListener("change", renderPriorityTree);

renderPriorityTree();
initializeAvailability();

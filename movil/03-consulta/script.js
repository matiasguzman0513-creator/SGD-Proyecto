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
    Object.assign(person, idleRecord, saved || {});
  });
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

function refreshAvailabilityTimers() {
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
      )
        return;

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
    if (department.value)
      section.append(create("p", "Departamento: " + department.value));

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

function badge(state) {
  const label = create("span", state, "sgd-state");
  label.dataset.status = state;
  return label;
}

const countLabel = (count, singular, plural) =>
  count + " " + (count === 1 ? singular : plural);

function renderSummary() {
  const counts = new Map(stateValues.map((state) => [state, 0]));

  municipalOfficials.forEach(({ availability }) => {
    const state = counts.has(availability) ? availability : stateValues.at(-1);
    counts.set(state, counts.get(state) + 1);
  });

  const icons = ["check", "clock", "pin", "calendar", "exit", "user"];
  const tiles = [];
  const segments = [];

  stateValues.forEach((state, index) => {
    const count = counts.get(state);
    const tile = create("div", undefined, "state-card");
    tile.dataset.status = state;
    const picture = create("span", undefined, "state-icon");
    picture.append(makeIcon(icons[index]));
    tile.append(
      picture,
      create("strong", state),
      create("span", String(count), "state-count"),
    );
    tiles.push(tile);

    if (count > 0) {
      const segment = create("span", undefined, "segment");
      segment.dataset.status = state;
      segment.style.setProperty("--count", count);
      segment.title = state + ": " + count;
      segments.push(segment);
    }
  });

  byId("officialCount").textContent = countLabel(
    municipalOfficials.length, "funcionario", "funcionarios",
  );
  byId("availabilityDistribution").replaceChildren(...segments);
  byId("availabilitySummary").replaceChildren(...tiles);
}

const officialSearchText = (person) => normalize([
  officialName(person), person.position, affiliation(person), person.department,
].join(" "));

const availabilitySearch = byId("availabilitySearch");
const directionFilter = byId("availabilityDirectionFilter");
const statusFilter = byId("availabilityStatusFilter");

function renderAvailability() {
  const query = normalize(availabilitySearch.value);
  const records = municipalOfficials.filter((person) =>
    officialSearchText(person).includes(query) &&
    (!directionFilter.value || affiliation(person) === directionFilter.value) &&
    (!statusFilter.value || person.availability === statusFilter.value),
  );
  const showMessages = records.some((person) => person.message?.trim());
  byId("availabilityMessageHeading").hidden = !showMessages;

  const rows = records.map((person) => [
    officialName(person),
    person.position,
    affiliation(person),
    badge(person.availability || stateValues.at(-1)),
    ...(showMessages ? [create("span", person.message?.trim() || "—", "availability-message")] : []),
    endCell(person),
    person.updatedAt,
  ]);
  renderTable("availabilityTableBody", rows, showMessages ? 7 : 6, "No se encontraron funcionarios.");
  byId("availabilityResultCount").textContent = countLabel(records.length, "resultado", "resultados");
  refreshAvailabilityTimers();
}

const directorySearch = byId("directorySearch");

function renderDirectory() {
  const query = normalize(directorySearch.value);
  const records = municipalOfficials
    .filter((person) => officialSearchText(person).includes(query))
    .sort((a, b) => officialName(a).localeCompare(officialName(b), "es"));
  const directory = byId("directoryContainer");

  byId("directoryResultCount").textContent = countLabel(records.length, "resultado", "resultados");
  if (!records.length) {
    directory.replaceChildren(create("p", "No se encontraron funcionarios.", "empty-state"));
    return;
  }

  const cards = records.map((person) => {
    const card = create("article", undefined, "person-card");
    const header = create("header");
    const details = create("div");
    details.append(create("h3", officialName(person)), create("p", person.position || "—"));
    header.append(byId("directoryIcon").content.cloneNode(true), details);

    const fields = create("dl");
    for (const [label, value] of [
      ["Dirección", affiliation(person)],
      ["Área / Departamento", person.department],
    ]) {
      const field = create("div");
      field.append(create("dt", label), create("dd", value || "—"));
      fields.append(field);
    }

    card.append(header, fields);
    return card;
  });

  directory.replaceChildren(...cards);
}

function refreshConsultation() {
  refreshOfficialRecords();
  options(directionFilter, unique(municipalOfficials.map(affiliation)), "Todas las direcciones");
  renderSummary();
  renderAvailability();
  renderDirectory();
  refreshTreeAvailability();
}

options(statusFilter, stateValues, "Todos los estados");
availabilitySearch.addEventListener("input", renderAvailability);
directionFilter.addEventListener("change", renderAvailability);
statusFilter.addEventListener("change", renderAvailability);
directorySearch.addEventListener("input", renderDirectory);
byId("availabilitySearchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  renderAvailability();
});
byId("directorySearchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  renderDirectory();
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

function showSection(id) {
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
  const heading = view.querySelector("h1");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

document.querySelectorAll("[data-section]").forEach((button) => {
  button.addEventListener("click", () => showSection(button.dataset.section));
});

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
  if (!sidebar.contains(event.target) && !menuToggle.contains(event.target)) {
    setMenuOpen(false);
  }
});

byId("logoutButton").addEventListener("click", () => {
  sessionStorage.removeItem("sgd_demo_session");
  window.location.href = "../01-login/index.html";
});

byId("priorityCount").textContent = countLabel(priorityOfficials.length, "puesto prioritario", "puestos prioritarios");
renderPriorityTree();
refreshConsultation();
window.setInterval(refreshAvailabilityTimers, 1000);

window.addEventListener("storage", (event) => {
  if (event.storageArea !== localStorage) return;
  if ([availabilityStorageKey, demoOfficialsKey, null].includes(event.key)) {
    refreshConsultation();
  }
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refreshConsultation();
});

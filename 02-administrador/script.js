// ==================================================
// SGD MUNICIPAL - PANEL ADMINISTRADOR
// Municipalidad de San Bernardo
// JavaScript de navegación y sesión de demostración
// ==================================================

// 1. OBTENER ELEMENTOS DEL HTML

const sidebar = document.getElementById("sidebar");

const menuToggle = document.getElementById("menuToggle");

const logoutButton = document.getElementById("logoutButton");

const adminName = document.getElementById("adminName");

const topbarName = document.getElementById("topbarName");

const navigationButtons = document.querySelectorAll("[data-view]");

const contentViews = document.querySelectorAll(".content-view");

// 2. CONFIGURACIÓN DE LA NAVEGACIÓN

const availableViews = [
  "dashboard",
  "availability",
  "organization",
  "users",
  "audit",
];

// 3. CAMBIAR ENTRE LAS CINCO SECCIONES

function activateView(viewName) {
  // Comprobar que la sección solicitada exista.
  if (!availableViews.includes(viewName)) {
    console.warn("Sección no reconocida:", viewName);
    return;
  }

  const selectedView = document.getElementById(`view-${viewName}`);

  // Comprobar que exista el contenedor de la sección.
  if (!selectedView) {
    console.error(`No se encontró la vista: view-${viewName}`);
    return;
  }

  // Ocultar todas las secciones.
  contentViews.forEach(function (view) {
    view.classList.remove("active");
  });

  // Mostrar la sección seleccionada.
  selectedView.classList.add("active");

  // Actualizar el elemento seleccionado del sidebar.
  document.querySelectorAll(".nav-link[data-view]").forEach(function (button) {
    const isActive = button.dataset.view === viewName;

    button.classList.toggle("active", isActive);
  });

  // En dispositivos pequeños, cerrar el menú.
  if (window.innerWidth <= 768) {
    sidebar?.classList.remove("open");

    menuToggle?.setAttribute("aria-expanded", "false");
  }

  // Volver al comienzo del contenido.
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

// 4. ASIGNAR EVENTOS A LOS BOTONES DE NAVEGACIÓN

navigationButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    const selectedView = button.dataset.view;

    activateView(selectedView);
  });
});

// 5. FUNCIONAMIENTO DEL MENÚ EN PANTALLAS PEQUEÑAS

if (menuToggle && sidebar) {
  menuToggle.setAttribute("aria-expanded", "false");

  menuToggle.addEventListener("click", function () {
    const isOpen = sidebar.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

// 6. CERRAR EL MENÚ AL PRESIONAR ESCAPE

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && sidebar) {
    sidebar.classList.remove("open");

    menuToggle?.setAttribute("aria-expanded", "false");
  }
});

// 7. CERRAR EL MENÚ AL HACER CLIC FUERA DE ÉL

document.addEventListener("click", function (event) {
  if (!sidebar || !menuToggle) {
    return;
  }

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

// 8. RECUPERAR LA IDENTIDAD DE LA SESIÓN DE DEMOSTRACIÓN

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

  // Si todavía no se ha integrado el login,
  // mostrar una identidad de demostración.
  const currentName = demoSession?.username?.trim() || "Administrador";

  // Mostrar el nombre en la interfaz.
  if (adminName) {
    adminName.textContent = currentName;
  }

  if (topbarName) {
    topbarName.textContent = currentName;
  }

  // Actualizar las iniciales de los avatares.
  const avatars = document.querySelectorAll(
    ".sidebar-profile .profile-avatar, .topbar-user .profile-avatar",
  );

  const initial = currentName.charAt(0).toUpperCase();

  avatars.forEach(function (avatar) {
    avatar.textContent = initial;
  });
}

// 9. CERRAR SESIÓN

if (logoutButton) {
  logoutButton.addEventListener("click", function () {
    const confirmLogout = window.confirm(
      "¿Estás seguro de que deseas cerrar sesión?",
    );

    if (!confirmLogout) {
      return;
    }

    // Eliminar la sesión de demostración.
    sessionStorage.removeItem("sgd_demo_session");

    // Volver a la pantalla de inicio de sesión.
    window.location.href = "/01-login/index.html";
  });
}

// 10. INICIAR EL PANEL ADMINISTRADOR

function initializeAdministrator() {
  loadAdministratorSession();

  // Mostrar Inicio al entrar al panel.
  activateView("dashboard");

  console.log("SGD Municipal: panel administrador iniciado correctamente.");
}

// Ejecutar la inicialización.
initializeAdministrator();

// ==================================================
// 13. CONSTRUIR NODOS DEL ORGANIGRAMA
// ==================================================

function createOrganizationNode(node, searchActive = false) {
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;

  const element = document.createElement(hasChildren ? "details" : "div");

  element.className = hasChildren ? "org-tree-node" : "org-tree-leaf";

  // ENCABEZADO DEL NODO

  const heading = document.createElement(hasChildren ? "summary" : "div");

  heading.className = "org-node-heading";

  if (hasChildren) {
    const arrow = document.createElement("span");

    arrow.className = "org-node-arrow";

    arrow.textContent = "›";

    heading.appendChild(arrow);
  }

  const name = document.createElement("span");

  name.className = "org-node-name";

  name.textContent = node.name;

  heading.appendChild(name);

  const type = document.createElement("span");

  type.className = "org-node-type";

  type.textContent = node.type || "Unidad municipal";

  heading.appendChild(type);

  element.appendChild(heading);

  // RESPONSABLES IDENTIFICADOS

  if (Array.isArray(node.responsables) && node.responsables.length > 0) {
    const responsibleContainer = document.createElement("div");

    responsibleContainer.className = "org-node-responsibles";

    node.responsables.forEach(function (person) {
      const personRow = document.createElement("div");

      personRow.className = "org-responsible";

      const personName = document.createElement("span");

      personName.className = "org-responsible-name";

      personName.textContent = person.name;

      personRow.appendChild(personName);

      const validation = document.createElement("span");

      validation.className = "org-validation-badge";

      if (person.validation === "Histórico (H)") {
        validation.classList.add("historical");
      } else if (person.validation === "Coincidente (C)") {
        validation.classList.add("coincident");
      } else {
        validation.classList.add("pending");
      }

      validation.textContent = person.validation;

      personRow.appendChild(validation);

      responsibleContainer.appendChild(personRow);
    });

    element.appendChild(responsibleContainer);
  }

  // HIJOS DEL NODO

  if (hasChildren) {
    if (searchActive) {
      element.open = true;
    } else {
      element.open = node.type === "Grupo visual";
    }

    const childrenContainer = document.createElement("div");

    childrenContainer.className = "org-node-children";

    node.children.forEach(function (child) {
      childrenContainer.appendChild(
        createOrganizationNode(child, searchActive),
      );
    });

    element.appendChild(childrenContainer);
  }

  return element;
}

// ==================================================
// 14. MOSTRAR EL ORGANIGRAMA
// ==================================================

function renderOrganizationTree(nodes = municipalOrganization) {
  const container = document.getElementById("orgChartTree");

  if (!container) {
    return;
  }

  container.innerHTML = "";

  nodes.forEach(function (node) {
    container.appendChild(createOrganizationNode(node));
  });
}

// Mostrar estructura al cargar el administrador.

renderOrganizationTree();

// ==================================================
// 15. BÚSQUEDA EN EL ORGANIGRAMA
// ==================================================

function normalizeOrganizationText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function filterOrganizationTree(nodes, query) {
  return nodes.reduce(function (results, node) {
    const ownText = normalizeOrganizationText(
      [
        node.name,
        node.type,
        ...(node.responsables || []).map((person) => person.name),
      ].join(" "),
    );

    const children = filterOrganizationTree(node.children || [], query);

    const matchesOwnText = ownText.includes(query);

    if (matchesOwnText || children.length > 0) {
      results.push({
        ...node,
        children: children,
      });
    }

    return results;
  }, []);
}

const organizationSearchInput = document.getElementById("organizationSearch");

if (organizationSearchInput) {
  organizationSearchInput.addEventListener("input", function () {
    const query = normalizeOrganizationText(organizationSearchInput.value);

    if (!query) {
      renderOrganizationTree();

      return;
    }

    const filteredOrganization = filterOrganizationTree(
      municipalOrganization,
      query,
    );

    if (filteredOrganization.length === 0) {
      const container = document.getElementById("orgChartTree");

      container.innerHTML = "";

      const message = document.createElement("p");

      message.className = "empty-state";

      message.textContent = "No se encontraron unidades o responsables.";

      container.appendChild(message);

      return;
    }

    renderFilteredOrganizationTree(filteredOrganization);
  });
}

function renderFilteredOrganizationTree(nodes) {
  const container = document.getElementById("orgChartTree");

  if (!container) {
    return;
  }

  container.innerHTML = "";

  nodes.forEach(function (node) {
    container.appendChild(createOrganizationNode(node, true));
  });
}

// ==================================================
// 16. DIRECTORIO DE FUNCIONARIOS DESDE EL ORGANIGRAMA
// ==================================================

function getMunicipalOfficials(nodes, currentDirection = "", currentUnit = "") {
  let officials = [];

  nodes.forEach(function (node) {
    const direction = node.type === "Dirección" ? node.name : currentDirection;

    const unit = ["Departamento", "Subdirección", "Unidad"].includes(node.type)
      ? node.name
      : currentUnit;

    // Incorporar responsables de la unidad actual.
    if (Array.isArray(node.responsables)) {
      node.responsables.forEach(function (person) {
        officials.push({
          name: person.name,
          position: node.type,
          direction: direction || "Sin dirección asignada",
          department: unit || node.name,
          validation: person.validation || "Por validar",
          availability: "Sin estado registrado",
          estimatedEnd: "—",
          updatedAt: "—",
        });
      });
    }

    // Recorrer las unidades dependientes.
    if (Array.isArray(node.children)) {
      officials = officials.concat(
        getMunicipalOfficials(node.children, direction, unit),
      );
    }
  });

  return officials;
}

// Obtener responsables desde el organigrama.
const municipalOfficials = getMunicipalOfficials(municipalOrganization);
// ==================================================
// GUARDAR DISPONIBILIDAD EN EL NAVEGADOR
// ==================================================

const availabilityStorageKey = "sgdMunicipalAvailability";

function loadSavedAvailability() {
  let savedData = {};

  try {
    savedData = JSON.parse(
      localStorage.getItem(availabilityStorageKey) || "{}",
    );
  } catch (error) {
    console.error("No se pudieron recuperar los estados guardados.", error);
  }

  municipalOfficials.forEach((person) => {
    const key = `${person.name}|${person.direction}|${person.department}`;

    if (savedData[key]) {
      person.availability = savedData[key].availability;
      person.estimatedEnd = savedData[key].estimatedEnd || "—";
      person.updatedAt = savedData[key].updatedAt || "—";
    }
  });
}

function saveAvailability(
  person,
  previousAvailability = null,
  previousEstimatedEnd = null,
) {
  let savedData = {};

  try {
    savedData = JSON.parse(
      localStorage.getItem(availabilityStorageKey) || "{}",
    );
  } catch (error) {
    savedData = {};
  }

  const key = `${person.name}|${person.direction}|${person.department}`;

  // Guardar disponibilidad actual.
  savedData[key] = {
    availability: person.availability,
    estimatedEnd: person.estimatedEnd,
    updatedAt: person.updatedAt,
  };

  localStorage.setItem(availabilityStorageKey, JSON.stringify(savedData));

  // Registrar el cambio en el historial compartido.
  const statusChanged =
    previousAvailability !== null &&
    previousAvailability !== person.availability;

  const endChanged =
    previousEstimatedEnd !== null &&
    previousEstimatedEnd !== person.estimatedEnd;

  if (statusChanged || endChanged) {
    let historyData = {};

    try {
      historyData = JSON.parse(
        localStorage.getItem("sgdMunicipalAvailabilityHistory") || "{}",
      );
    } catch (error) {
      historyData = {};
    }

    if (!Array.isArray(historyData[key])) {
      historyData[key] = [];
    }

    historyData[key].unshift({
      previousStatus: previousAvailability,
      newStatus: person.availability,
      estimatedEnd: person.estimatedEnd,
      changedBy: "Administrador",
      date: new Date().toISOString(),
    });

    localStorage.setItem(
      "sgdMunicipalAvailabilityHistory",
      JSON.stringify(historyData),
    );
  }
}

loadSavedAvailability();

// ==================================================
// CARGAR OPCIONES DE LOS FILTROS DE DISPONIBILIDAD
// ==================================================

function loadAvailabilityFilters() {
  const directionFilter = document.getElementById(
    "availabilityDepartmentFilter",
  );
  const unitFilter = document.getElementById("availabilityUnitFilter");

  if (!directionFilter || !unitFilter) {
    return;
  }

  // Obtener direcciones y departamentos sin repetir.
  const directions = [
    ...new Set(
      municipalOfficials.map((person) => person.direction).filter(Boolean),
    ),
  ].sort();

  const departments = [
    ...new Set(
      municipalOfficials.map((person) => person.department).filter(Boolean),
    ),
  ].sort();

  // Cargar direcciones.
  directionFilter.innerHTML = '<option value="">Todas las direcciones</option>';

  directions.forEach((direction) => {
    const option = document.createElement("option");
    option.value = direction;
    option.textContent = direction;
    directionFilter.appendChild(option);
  });

  // Cargar departamentos.
  unitFilter.innerHTML = '<option value="">Todos los departamentos</option>';

  departments.forEach((department) => {
    const option = document.createElement("option");
    option.value = department;
    option.textContent = department;
    unitFilter.appendChild(option);
  });
}

loadAvailabilityFilters();
// ==================================================
// DESPLEGABLES CON LISTA Y DESPLAZAMIENTO
// ==================================================

function createScrollableSelect(selectId) {
  const select = document.getElementById(selectId);

  if (!select) return;

  const container = document.createElement("div");
  container.className = "custom-select";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "custom-select-trigger";

  const label = document.createElement("span");
  const arrow = document.createElement("span");
  arrow.className = "custom-select-arrow";
  arrow.textContent = "";

  trigger.append(label, arrow);

  const optionsBox = document.createElement("div");
  optionsBox.className = "custom-select-options";

  function updateOptions() {
    optionsBox.innerHTML = "";

    Array.from(select.options).forEach((option) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "custom-select-option";
      item.textContent = option.textContent;

      if (option.value === select.value) {
        item.classList.add("selected");
        label.textContent = option.textContent;
      }

      item.addEventListener("click", () => {
        select.value = option.value;
        label.textContent = option.textContent;

        select.dispatchEvent(new Event("change", { bubbles: true }));

        container.classList.remove("open");
        updateOptions();
      });

      optionsBox.appendChild(item);
    });
  }

  trigger.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.open").forEach((openSelect) => {
      if (openSelect !== container) {
        openSelect.classList.remove("open");
      }
    });

    container.classList.toggle("open");
  });

  document.addEventListener("click", (event) => {
    if (!container.contains(event.target)) {
      container.classList.remove("open");
    }
  });

  container.append(trigger, optionsBox);
  select.parentNode.insertBefore(container, select);
  select.style.display = "none";

  updateOptions();
}

createScrollableSelect("availabilityDepartmentFilter");
createScrollableSelect("availabilityUnitFilter");

// ==================================================
// 17. MOSTRAR FUNCIONARIOS EN DISPONIBILIDAD
// ==================================================

function renderAvailabilityTable(officials = municipalOfficials) {
  const tableBody = document.getElementById("availabilityTableBody");

  if (!tableBody) return;

  tableBody.innerHTML = "";

  if (officials.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="8">No hay funcionarios registrados.</td>
      </tr>
    `;
    return;
  }

  const statuses = [
    "Disponible",
    "En reunión",
    "En terreno",
    "Ocupado",
    "Fuera de oficina",
  ];

  officials.forEach((person) => {
    const row = document.createElement("tr");

    // Datos generales
    [person.name, person.position, person.direction, person.department].forEach(
      (value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      },
    );

    // Selector de disponibilidad
    const statusCell = document.createElement("td");
    const statusSelect = document.createElement("select");

    statusSelect.className = "availability-status-select";

    const initialOption = document.createElement("option");
    initialOption.value = "Sin estado registrado";
    initialOption.textContent = "Sin estado registrado";
    statusSelect.appendChild(initialOption);

    statuses.forEach((status) => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      statusSelect.appendChild(option);
    });

    statusSelect.value = person.availability;

    statusSelect.addEventListener("change", function () {
      person.availability = statusSelect.value;
      if (person.availability !== "En reunión") {
        person.estimatedEnd = "—";
      }

      person.updatedAt = new Date().toLocaleString("es-CL", {
        dateStyle: "short",
        timeStyle: "short",
      });

      saveAvailability(person);
      updateAvailabilityCards();

      if (typeof applyAvailabilityFilters === "function") {
        applyAvailabilityFilters();
      } else {
        renderAvailabilityTable();
      }
    });
    statusCell.appendChild(statusSelect);
    row.appendChild(statusCell);

    // Término estimado
    const endCell = document.createElement("td");

    if (person.availability === "En reunión") {
      const endTimeInput = document.createElement("input");

      endTimeInput.type = "time";
      endTimeInput.className = "availability-time-input";

      endTimeInput.value =
        person.estimatedEnd && person.estimatedEnd !== "—"
          ? person.estimatedEnd
          : "";

      endTimeInput.addEventListener("change", function () {
        const previousAvailability = person.availability;
        const previousEstimatedEnd = person.estimatedEnd;

        person.estimatedEnd = endTimeInput.value || "—";

        person.updatedAt = new Date().toLocaleString("es-CL", {
          dateStyle: "short",
          timeStyle: "short",
        });

        saveAvailability(person, previousAvailability, previousEstimatedEnd);

        applyAvailabilityFilters();
      });

      endCell.appendChild(endTimeInput);
    } else {
      endCell.textContent = person.estimatedEnd || "—";
    }

    row.appendChild(endCell);

    // Última actualización
    const updateCell = document.createElement("td");
    updateCell.textContent = person.updatedAt;
    row.appendChild(updateCell);

    // Validación del responsable
    const actionCell = document.createElement("td");
    actionCell.textContent = person.validation;
    row.appendChild(actionCell);

    tableBody.appendChild(row);
  });
}

// Cargar el directorio al iniciar.
renderAvailabilityTable();
// ==================================================
// FILTROS DEL DIRECTORIO DE FUNCIONARIOS
// ==================================================

function updateAvailabilityCards() {
  const total = municipalOfficials.length;

  const available = municipalOfficials.filter(
    (person) => person.availability === "Disponible",
  ).length;

  const meeting = municipalOfficials.filter(
    (person) => person.availability === "En reunión",
  ).length;

  const field = municipalOfficials.filter(
    (person) => person.availability === "En terreno",
  ).length;

  // Tarjetas de Gestión de disponibilidad
  document.getElementById("directoryTotal").textContent = total;
  document.getElementById("directoryAvailable").textContent = available;
  document.getElementById("directoryMeeting").textContent = meeting;
  document.getElementById("directoryField").textContent = field;

  // Tarjetas de Inicio
  document.getElementById("totalEmployees").textContent = total;
  document.getElementById("availableCount").textContent = available;
  document.getElementById("meetingCount").textContent = meeting;
  document.getElementById("fieldCount").textContent = field;
}

function applyAvailabilityFilters() {
  const search = document
    .getElementById("availabilitySearch")
    .value.toLowerCase()
    .trim();

  const direction = document.getElementById(
    "availabilityDepartmentFilter",
  ).value;

  const department = document.getElementById("availabilityUnitFilter").value;

  const status = document.getElementById("availabilityFilter").value;

  const filteredOfficials = municipalOfficials.filter((person) => {
    const matchesSearch =
      `${person.name} ${person.position} ${person.direction} ${person.department}`
        .toLowerCase()
        .includes(search);

    const matchesDirection = !direction || person.direction === direction;

    const matchesDepartment = !department || person.department === department;

    const matchesStatus = !status || person.availability === status;

    return (
      matchesSearch && matchesDirection && matchesDepartment && matchesStatus
    );
  });

  renderAvailabilityTable(filteredOfficials);
}

// Activar los eventos de los filtros.

document
  .getElementById("availabilitySearch")
  .addEventListener("input", applyAvailabilityFilters);

document
  .getElementById("availabilityDepartmentFilter")
  .addEventListener("change", applyAvailabilityFilters);

document
  .getElementById("availabilityUnitFilter")
  .addEventListener("change", applyAvailabilityFilters);

document
  .getElementById("availabilityFilter")
  .addEventListener("change", applyAvailabilityFilters);

updateAvailabilityCards();

/* =========================================
   1. CONFIGURACIÓN
========================================= */

const availabilityStorageKey = "sgdMunicipalAvailability";

const sections = document.querySelectorAll(".content-section");
const navigationLinks = document.querySelectorAll(".nav-link");
const quickAccessButtons = document.querySelectorAll(".quick-access-card");
const pageTitle = document.getElementById("pageTitle");

/* =========================================
   2. NAVEGACIÓN ENTRE SECCIONES
========================================= */

function showSection(sectionId) {
  const selectedSection = document.getElementById(sectionId);

  if (!selectedSection) return;

  sections.forEach((section) => {
    section.classList.remove("active");
  });

  selectedSection.classList.add("active");

  navigationLinks.forEach((link) => {
    link.classList.toggle("active", link.dataset.section === sectionId);
  });

  const titles = {
    inicio: "Inicio",
    disponibilidad: "Consultar disponibilidad",
    organigrama: "Organigrama municipal",
    directorio: "Directorio municipal",
  };

  pageTitle.textContent = titles[sectionId] || "Panel de Consultas";

  if (sectionId === "disponibilidad") {
    renderAvailabilityTable();
  }

  if (sectionId === "directorio") {
    renderDirectory();
  }

  if (sectionId === "organigrama") {
    renderOrganizationTree();
  }
}

navigationLinks.forEach((link) => {
  link.addEventListener("click", function () {
    showSection(this.dataset.section);
  });
});

quickAccessButtons.forEach((button) => {
  button.addEventListener("click", function () {
    showSection(this.dataset.section);
  });
});

/* =========================================
   3. OBTENER DISPONIBILIDAD GUARDADA
========================================= */

function getSavedAvailability() {
  try {
    return JSON.parse(localStorage.getItem(availabilityStorageKey)) || {};
  } catch (error) {
    console.error("Error al leer disponibilidad:", error);
    return {};
  }
}

/* =========================================
   4. PREPARAR REGISTROS
========================================= */

function getOfficials() {
  const savedData = getSavedAvailability();
  const officials = [];

  function visitUnits(nodes, currentDirection = "", currentUnit = "") {
    for (const node of nodes) {
      const direction =
        node.type === "Dirección" ? node.name : currentDirection;

      const unit = ["Departamento", "Subdirección", "Unidad"].includes(
        node.type,
      )
        ? node.name
        : currentUnit;

      for (const person of node.responsables || []) {
        const assignedDirection = direction || "Sin dirección asignada";
        const department = unit || node.name;
        const key = `${person.name}|${assignedDirection}|${department}`;
        const saved = savedData[key];

        officials.push({
          name: person.name,
          position: node.type,
          direction: assignedDirection,
          department,
          availability: saved?.availability || "Sin estado registrado",
          estimatedEnd: saved?.estimatedEnd || "—",
          updatedAt: saved?.updatedAt || "—",
        });
      }

      visitUnits(node.children || [], direction, unit);
    }
  }

  visitUnits(municipalOrganization);
  return officials;
}
/* =========================================
   5. ORGANIGRAMA MUNICIPAL
========================================= */

function filterOrganizationNodes(nodes, query) {
  if (!query) return nodes;

  return nodes.reduce((filtered, node) => {
    const nameMatches = node.name.toLowerCase().includes(query);

    const responsibleMatches = (node.responsables || []).some((person) =>
      person.name.toLowerCase().includes(query),
    );

    const filteredChildren = filterOrganizationNodes(
      node.children || [],
      query,
    );

    if (nameMatches || responsibleMatches || filteredChildren.length > 0) {
      filtered.push({
        ...node,
        children: nameMatches ? node.children || [] : filteredChildren,
      });
    }

    return filtered;
  }, []);
}

function renderOrganizationNode(node) {
  const isGroup = node.type === "Grupo visual";

  const responsibleHTML = (node.responsables || [])
    .map((person) => {
      let validationClass = "validation-pending";

      if (person.validation === "Coincidente (C)") {
        validationClass = "validation-matched";
      } else if (person.validation === "Histórico (H)") {
        validationClass = "validation-historical";
      }

      return `
        <div class="consult-org-responsible">
          <span class="consult-org-person">
            ${escapeHTML(person.name)}
          </span>
          <span class="consult-org-validation ${validationClass}">
            ${escapeHTML(person.validation || "Por validar")}
          </span>
        </div>
      `;
    })
    .join("");

  const childrenHTML = (node.children || [])
    .map((child) => renderOrganizationNode(child))
    .join("");

  if (isGroup) {
    return `
      <section class="consult-org-group">
        <h3 class="consult-org-group-title">
          ${escapeHTML(node.name)}
        </h3>
        <div class="consult-org-group-content">
          ${childrenHTML}
        </div>
      </section>
    `;
  }

  return `
    <details class="consult-org-node" ${childrenHTML ? "" : ""}>
      <summary>
        <span class="consult-org-node-name">
          ${escapeHTML(node.name)}
        </span>
        <span class="consult-org-node-type">
          ${escapeHTML(node.type || "")}
        </span>
      </summary>

      ${
        responsibleHTML
          ? `<div class="consult-org-responsibles">
               ${responsibleHTML}
             </div>`
          : ""
      }

      ${
        childrenHTML
          ? `<div class="consult-org-children">
               ${childrenHTML}
             </div>`
          : ""
      }
    </details>
  `;
}

function renderOrganizationTree() {
  const container = document.getElementById("orgChartTree");
  const searchInput = document.getElementById("organizationSearch");

  if (!container) return;

  if (typeof municipalOrganization === "undefined") {
    container.innerHTML = `
      <p class="org-empty-message">
        No se pudo cargar la estructura municipal.
      </p>
    `;
    return;
  }

  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const nodes = filterOrganizationNodes(municipalOrganization, search);

  if (nodes.length === 0) {
    container.innerHTML = `
      <p class="org-empty-message">
        No se encontraron coincidencias en el organigrama.
      </p>
    `;
    return;
  }

  container.innerHTML = nodes
    .map((node) => renderOrganizationNode(node))
    .join("");

  if (search) {
    container.querySelectorAll("details").forEach((item) => {
      item.open = true;
    });
  }
}

/* =========================================
   5. ESTADOS DE DISPONIBILIDAD
========================================= */

function getStatusClass(status) {
  const classes = {
    Disponible: "status-available",
    "En reunión": "status-meeting",
    "En terreno": "status-field",
    Ocupado: "status-busy",
    "Fuera de oficina": "status-away",
  };

  return classes[status] || "status-unknown";
}

/* =========================================
   6. MOSTRAR DISPONIBILIDAD
========================================= */

function renderAvailabilityTable() {
  const tableBody = document.getElementById("availabilityTableBody");
  const resultCount = document.getElementById("availabilityResultCount");
  const searchInput = document.getElementById("availabilitySearch");

  const normalize = (text) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const search = normalize(searchInput.value.trim());
  const direction = document.getElementById(
    "availabilityDirectionFilter",
  ).value;
  const status = document.getElementById("availabilityStatusFilter").value;

  const officials = getOfficials().filter((person) => {
    const searchableText = [
      person.name,
      person.position,
      person.direction,
      person.department,
    ].join(" ");

    const matchesSearch = normalize(searchableText).includes(search);
    const matchesDirection = !direction || person.direction === direction;
    const matchesStatus = !status || person.availability === status;

    return matchesSearch && matchesDirection && matchesStatus;
  });

  resultCount.textContent = `${officials.length} funcionario${officials.length === 1 ? "" : "s"}`;

  tableBody.replaceChildren();

  if (officials.length === 0) {
    const cell = tableBody.insertRow().insertCell();
    cell.colSpan = 6;
    cell.textContent = "No se encontraron funcionarios.";
    return;
  }

  for (const person of officials) {
    const row = tableBody.insertRow();
    row.insertCell().textContent = person.name;
    row.insertCell().textContent = person.position;
    row.insertCell().textContent = person.department;

    const badge = document.createElement("span");
    badge.className = `status-badge ${getStatusClass(person.availability)}`;
    badge.textContent = person.availability;
    row.insertCell().appendChild(badge);

    row.insertCell().textContent = person.updatedAt;
    row.insertCell().textContent =
      person.availability === "En reunión" ? person.estimatedEnd : "—";
  }
}

/* =========================================
   7. DIRECTORIO MUNICIPAL
========================================= */

function renderDirectory() {
  const container = document.getElementById("directoryContainer");
  const searchInput = document.getElementById("directorySearch");

  if (!container) return;

  const search = searchInput.value.trim().toLowerCase();

  const officials = getOfficials().filter((person) => {
    const searchableText = [person.name, person.direction, person.department]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(search);
  });

  if (officials.length === 0) {
    container.innerHTML = `
      <p>No hay funcionarios con registros guardados para mostrar.</p>
    `;
    return;
  }

  container.innerHTML = `
    <div class="table-responsive">
      <table>
        <thead>
          <tr>
            <th>Funcionario</th>
            <th>Área / Departamento</th>
            <th>Dirección</th>
          </tr>
        </thead>
        <tbody>
          ${officials
            .map(
              (person) => `
            <tr>
              <td>${escapeHTML(person.name)}</td>
              <td>${escapeHTML(person.department)}</td>
              <td>${escapeHTML(person.direction)}</td>
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

/* =========================================
   8. BÚSQUEDAS
========================================= */

document
  .getElementById("availabilitySearch")
  .addEventListener("input", renderAvailabilityTable);

document
  .getElementById("availabilitySearchButton")
  .addEventListener("click", renderAvailabilityTable);

document
  .getElementById("directorySearch")
  .addEventListener("input", renderDirectory);

document
  .getElementById("directorySearchButton")
  .addEventListener("click", renderDirectory);
document
  .getElementById("organizationSearch")
  .addEventListener("input", renderOrganizationTree);

/* =========================================
   9. PROTEGER TEXTO MOSTRADO EN TABLAS
========================================= */

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}

/* =========================================
   10. CERRAR SESIÓN
========================================= */

document.getElementById("logoutButton").addEventListener("click", function () {
  sessionStorage.removeItem("sgd_demo_session");

  window.location.href = "../01-login/index.html";
});

/* =========================================
   11. INICIALIZACIÓN
========================================= */

renderAvailabilityTable();
renderDirectory();
window.addEventListener("storage", (event) => {
  if (event.storageArea !== localStorage) return;
  if (event.key !== availabilityStorageKey && event.key !== null) return;

  renderAvailabilityTable();
  renderDirectory();
});

const consultationDirectionFilter = document.getElementById(
  "availabilityDirectionFilter",
);
const consultationStatusFilter = document.getElementById(
  "availabilityStatusFilter",
);

const consultationDirections = [
  ...new Set(
    getOfficials()
      .map((person) => person.direction)
      .filter(Boolean),
  ),
].sort((a, b) => a.localeCompare(b, "es"));

for (const direction of consultationDirections) {
  consultationDirectionFilter.add(new Option(direction, direction));
}

consultationDirectionFilter.addEventListener("change", renderAvailabilityTable);
consultationStatusFilter.addEventListener("change", renderAvailabilityTable);

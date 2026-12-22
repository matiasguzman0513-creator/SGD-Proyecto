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

  return Object.entries(savedData).map(([key, data]) => {
    const parts = key.split("|");

    return {
      name: parts[0] || "Sin nombre",
      direction: parts[1] || "Sin dirección",
      department: parts[2] || "Sin departamento",
      availability: data.availability || "Sin estado registrado",
      estimatedEnd: data.estimatedEnd || "—",
      updatedAt: data.updatedAt || "—",
    };
  });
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

  if (!tableBody) return;

  const search = searchInput.value.trim().toLowerCase();

  const officials = getOfficials().filter((person) => {
    const searchableText = [person.name, person.direction, person.department]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(search);
  });

  resultCount.textContent = `${officials.length} funcionario${officials.length !== 1 ? "s" : ""}`;

  if (officials.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5">
          No se encontraron funcionarios con registros de disponibilidad.
        </td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = officials
    .map(
      (person) => `
    <tr>
      <td>${escapeHTML(person.name)}</td>
      <td>${escapeHTML(person.department)}</td>
      <td>${escapeHTML(person.direction)}</td>
      <td>
        <span class="status-badge ${getStatusClass(person.availability)}">
          ${escapeHTML(person.availability)}
        </span>
      </td>
      <td>${escapeHTML(person.updatedAt)}</td>
    </tr>
  `,
    )
    .join("");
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

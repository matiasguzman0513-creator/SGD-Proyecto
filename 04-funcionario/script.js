// ==================================================
// SGD MUNICIPAL - PANEL DEL FUNCIONARIO
// Municipalidad de San Bernardo
// JavaScript de navegación y disponibilidad
// ==================================================

// ================================================
// 1. CONFIGURACIÓN Y ALMACENAMIENTO
// ================================================

const availabilityStorageKey = "sgdMunicipalAvailability";
const historyStorageKey = "sgdMunicipalAvailabilityHistory";

const navigationLinks = document.querySelectorAll(".nav-link");
const contentSections = document.querySelectorAll(".content-section");
const pageTitle = document.getElementById("pageTitle");

const logoutButton = document.getElementById("logoutButton");
const availabilityForm = document.getElementById("availabilityForm");

const sectionTitles = {
  inicio: "Inicio",
  disponibilidad: "Mi disponibilidad",
  historial: "Mi historial",
  perfil: "Mi perfil",
};

let currentSession = null;
let currentOfficialKey = null;
let currentOfficial = null;

// ================================================
// 2. RECUPERAR SESIÓN
// ================================================

function loadFuncionarioSession() {
  try {
    currentSession = JSON.parse(
      sessionStorage.getItem("sgd_demo_session") || "null",
    );
  } catch (error) {
    console.error("No se pudo recuperar la sesión:", error);
    currentSession = null;
  }

  const username = currentSession?.username?.trim() || "Funcionario municipal";

  document.getElementById("headerUserName").textContent = username;
  document.getElementById("profileName").textContent = username;

  const initial = username.charAt(0).toUpperCase();

  document.getElementById("userAvatar").textContent = initial;
  document.getElementById("profileAvatar").textContent = initial;
}

// ================================================
// 3. IDENTIFICAR REGISTRO DEL FUNCIONARIO
// ================================================

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function loadStorageData(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch (error) {
    console.error("Error al recuperar datos:", error);
    return {};
  }
}

function findFuncionarioRecord() {
  const username = currentSession?.username || "";
  const savedAvailability = loadStorageData(availabilityStorageKey);

  // Buscar coincidencia exacta con un nombre del directorio.
  const matchingKey = Object.keys(savedAvailability).find((key) => {
    const officialName = key.split("|")[0];
    return normalizeText(officialName) === normalizeText(username);
  });

  if (matchingKey) {
    currentOfficialKey = matchingKey;

    const parts = matchingKey.split("|");

    currentOfficial = {
      name: parts[0],
      direction: parts[1] || "Por asignar",
      department: parts[2] || "Por asignar",
      position: "Por asignar",
    };
  } else {
    // Usuario de demostración sin vinculación al organigrama.
    currentOfficialKey = `demo|${normalizeText(username)}`;

    currentOfficial = {
      name: username || "Funcionario municipal",
      direction: "Por asignar",
      department: "Por asignar",
      position: "Por asignar",
    };
  }

  document.getElementById("profileName").textContent = currentOfficial.name;
  document.getElementById("profilePosition").textContent =
    currentOfficial.position;
  document.getElementById("profileDepartment").textContent =
    currentOfficial.direction;
  document.getElementById("profileUnit").textContent =
    currentOfficial.department;
}

// ================================================
// 4. RECUPERAR DISPONIBILIDAD
// ================================================

function getCurrentAvailability() {
  const savedAvailability = loadStorageData(availabilityStorageKey);

  // Si existe un registro compartido con el administrador.
  if (savedAvailability[currentOfficialKey]) {
    return savedAvailability[currentOfficialKey];
  }

  // Si es un usuario de demostración.
  const demoData = loadStorageData("sgdFuncionarioDemoAvailability");

  return (
    demoData[currentOfficialKey] || {
      availability: "Sin estado registrado",
      estimatedEnd: "—",
      updatedAt: "—",
    }
  );
}

function saveCurrentAvailability() {
  const record = {
    availability: currentOfficial.availability,
    estimatedEnd: currentOfficial.estimatedEnd || "—",
    updatedAt: currentOfficial.updatedAt,
  };

  if (currentOfficialKey.startsWith("demo|")) {
    const demoData = loadStorageData("sgdFuncionarioDemoAvailability");

    demoData[currentOfficialKey] = record;

    localStorage.setItem(
      "sgdFuncionarioDemoAvailability",
      JSON.stringify(demoData),
    );
  } else {
    const savedAvailability = loadStorageData(availabilityStorageKey);

    savedAvailability[currentOfficialKey] = record;

    localStorage.setItem(
      availabilityStorageKey,
      JSON.stringify(savedAvailability),
    );
  }
}

// ================================================
// 5. HISTORIAL DE MODIFICACIONES
// ================================================

function getFuncionarioHistory() {
  const historyData = loadStorageData(historyStorageKey);

  return historyData[currentOfficialKey] || [];
}

function saveHistory(previousStatus, newStatus, estimatedEnd) {
  const historyData = loadStorageData(historyStorageKey);

  if (!Array.isArray(historyData[currentOfficialKey])) {
    historyData[currentOfficialKey] = [];
  }

  historyData[currentOfficialKey].unshift({
    previousStatus: previousStatus,
    newStatus: newStatus,
    estimatedEnd: estimatedEnd || "—",
    changedBy: "Funcionario",
    date: new Date().toISOString(),
  });

  localStorage.setItem(historyStorageKey, JSON.stringify(historyData));
}

// ================================================
// 6. MOSTRAR DISPONIBILIDAD EN PANTALLA
// ================================================

function renderAvailability() {
  const saved = getCurrentAvailability();

  currentOfficial.availability = saved.availability;
  currentOfficial.estimatedEnd = saved.estimatedEnd || "—";
  currentOfficial.updatedAt = saved.updatedAt || "—";

  document.getElementById("currentAvailability").textContent =
    currentOfficial.availability;

  document.getElementById("lastUpdate").textContent = currentOfficial.updatedAt;

  const details = document.getElementById("availabilityDetails");

  details.innerHTML = `
    <div class="profile-information">
      <div class="profile-field">
        <span>Estado actual</span>
        <strong>${escapeHTML(currentOfficial.availability)}</strong>
      </div>

      <div class="profile-field">
        <span>Término estimado</span>
        <strong>${escapeHTML(currentOfficial.estimatedEnd)}</strong>
      </div>

      <div class="profile-field">
        <span>Última actualización</span>
        <strong>${escapeHTML(currentOfficial.updatedAt)}</strong>
      </div>
    </div>
  `;

  document.getElementById("availabilityStatus").value =
    currentOfficial.availability === "Sin estado registrado"
      ? ""
      : currentOfficial.availability;

  document.getElementById("availabilityEnd").value =
    currentOfficial.estimatedEnd !== "—" ? currentOfficial.estimatedEnd : "";
}

// Evitar insertar contenido HTML procedente de datos del usuario.
function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character],
  );
}

function updateEstimatedEndVisibility() {
  const status = document.getElementById("availabilityStatus").value;
  const estimatedEndGroup = document.getElementById("estimatedEndGroup");

  estimatedEndGroup.hidden = status === "" || status === "Disponible";
}

document
  .getElementById("availabilityStatus")
  .addEventListener("change", function () {
    updateEstimatedEndVisibility();
  });

// ================================================
// 7. ACTUALIZAR DISPONIBILIDAD
// ================================================

availabilityForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const newStatus = document.getElementById("availabilityStatus").value;
  const endTimeInput = document.getElementById("availabilityEnd");

  if (!newStatus) {
    alert("Selecciona un estado de disponibilidad.");
    return;
  }

  const previousStatus = getCurrentAvailability().availability;

  const estimatedEnd =
    newStatus !== "Disponible" && endTimeInput.value ? endTimeInput.value : "—";

  currentOfficial.availability = newStatus;
  currentOfficial.estimatedEnd = estimatedEnd;

  currentOfficial.updatedAt = new Date().toLocaleString("es-CL", {
    dateStyle: "short",
    timeStyle: "short",
  });

  saveCurrentAvailability();

  if (
    previousStatus !== newStatus ||
    getCurrentAvailability().estimatedEnd !== estimatedEnd
  ) {
    saveHistory(previousStatus, newStatus, estimatedEnd);
  }

  renderAvailability();
  renderHistory();
  renderRecentActivity();
  updateMovementCount();
  updateEstimatedEndVisibility();

  alert("Tu disponibilidad se ha actualizado correctamente.");
});

// ================================================
// 8. MOSTRAR HISTORIAL
// ================================================

function renderHistory() {
  const container = document.getElementById("historyContainer");
  const history = getFuncionarioHistory();

  container.innerHTML = "";

  if (history.length === 0) {
    container.innerHTML = `
      <p class="empty-message">
        Todavía no hay movimientos registrados.
      </p>
    `;
    return;
  }

  history.forEach((movement) => {
    const item = document.createElement("div");

    item.className = "history-item";

    const date = new Date(movement.date);

    item.innerHTML = `
      <div class="history-item-content">
        <strong>${escapeHTML(movement.newStatus)}</strong>
        <p>
          Estado anterior: ${escapeHTML(movement.previousStatus)}
        </p>
        <p>
          Modificado por: ${escapeHTML(movement.changedBy)}
        </p>
        <p>
          Fecha: ${escapeHTML(date.toLocaleString("es-CL"))}
        </p>
        <p>
          Término estimado: ${escapeHTML(movement.estimatedEnd)}
        </p>
      </div>
    `;

    container.appendChild(item);
  });
}

// ================================================
// 9. ACTIVIDAD RECIENTE
// ================================================

function renderRecentActivity() {
  const container = document.getElementById("recentActivity");
  const history = getFuncionarioHistory();

  container.innerHTML = "";

  if (history.length === 0) {
    container.innerHTML = `
      <p class="empty-message">
        Todavía no hay movimientos registrados.
      </p>
    `;
    return;
  }

  history.slice(0, 3).forEach((movement) => {
    const item = document.createElement("div");

    item.className = "history-item";

    item.innerHTML = `
      <div class="history-item-content">
        <strong>${escapeHTML(movement.newStatus)}</strong>
        <p>
          Modificado por: ${escapeHTML(movement.changedBy)}
        </p>
        <p>
          ${escapeHTML(new Date(movement.date).toLocaleString("es-CL"))}
        </p>
      </div>
    `;

    container.appendChild(item);
  });
}

// ================================================
// 10. CONTADOR DE MOVIMIENTOS
// ================================================

function updateMovementCount() {
  const history = getFuncionarioHistory();

  document.getElementById("totalMovements").textContent = history.length;
}

// ================================================
// 11. NAVEGACIÓN ENTRE SECCIONES
// ================================================

navigationLinks.forEach((link) => {
  link.addEventListener("click", function (event) {
    event.preventDefault();

    const sectionName = this.dataset.section;

    navigationLinks.forEach((item) => {
      item.classList.remove("active");
    });

    contentSections.forEach((section) => {
      section.classList.remove("active");
    });

    this.classList.add("active");

    const selectedSection = document.getElementById(sectionName);

    if (selectedSection) {
      selectedSection.classList.add("active");
    }

    pageTitle.textContent = sectionTitles[sectionName];

    window.location.hash = sectionName;
  });
});

// ================================================
// 12. CERRAR SESIÓN
// ================================================

logoutButton.addEventListener("click", function () {
  const confirmLogout = confirm("¿Estás seguro de que deseas cerrar sesión?");

  if (!confirmLogout) {
    return;
  }

  sessionStorage.removeItem("sgd_demo_session");

  window.location.href = "../01-login/index.html";
});

// ================================================
// 13. INICIAR PANEL
// ================================================

function initializeFuncionario() {
  loadFuncionarioSession();

  findFuncionarioRecord();

  renderAvailability();
  renderHistory();
  renderRecentActivity();
  updateMovementCount();

  console.log("SGD Municipal: panel del funcionario iniciado correctamente.");
}

initializeFuncionario();

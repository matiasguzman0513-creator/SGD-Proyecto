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
  const status = saved.availability || "Sin estado registrado";
  const estimatedEnd = saved.estimatedEnd || "—";
  const updatedAt = saved.updatedAt || "—";
  const name = currentOfficial.name;
  const unit = [currentOfficial.direction, currentOfficial.department]
    .filter(
      (value) =>
        value && value !== "Por asignar" && value !== "Sin dirección asignada",
    )
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(" · ");

  document.getElementById("currentAvailability").textContent = status;
  document.getElementById("lastUpdate").textContent = updatedAt;
  document.getElementById("availabilityPersonName").textContent = name;
  document.getElementById("availabilityPersonUnit").textContent =
    unit || "Unidad por asignar";

  document.getElementById("availabilityInitials").textContent = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  const savedStatus = document.getElementById("availabilitySavedStatus");
  savedStatus.textContent = status;
  savedStatus.dataset.status = status;

  const savedEnd = document.getElementById("availabilitySavedEnd");
  savedEnd.hidden = status !== "En reunión" || estimatedEnd === "—";
  savedEnd.textContent = `Término estimado: ${estimatedEnd}`;

  document.getElementById("availabilitySavedUpdate").textContent =
    updatedAt === "—"
      ? "Aún no hay actualizaciones."
      : `Guardado: ${updatedAt}`;

  for (const option of availabilityForm.querySelectorAll(
    'input[name="availabilityStatus"]',
  )) {
    option.checked = option.value === status;
  }

  document.getElementById("availabilityEnd").value =
    status === "En reunión" && estimatedEnd !== "—" ? estimatedEnd : "";

  updateEstimatedEndVisibility();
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
  const status =
    availabilityForm.elements.namedItem("availabilityStatus").value;
  const isMeeting = status === "En reunión";
  const endTime = document.getElementById("availabilityEnd");

  document.getElementById("estimatedEndGroup").hidden = !isMeeting;
  endTime.disabled = !isMeeting;
  endTime.required = isMeeting;
  endTime.setCustomValidity("");
}

availabilityForm.addEventListener("change", (event) => {
  if (event.target.name === "availabilityStatus") {
    updateEstimatedEndVisibility();
    document.getElementById("employeeAvailabilityMessage").textContent = "";
  }
});

document
  .getElementById("availabilityEnd")
  .addEventListener("input", (event) => {
    event.target.setCustomValidity("");
    document.getElementById("employeeAvailabilityMessage").textContent = "";
  });

availabilityForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const newStatus =
    availabilityForm.elements.namedItem("availabilityStatus").value;
  const endTime = document.getElementById("availabilityEnd");
  const message = document.getElementById("employeeAvailabilityMessage");
  const now = new Date();
  const estimatedEnd = newStatus === "En reunión" ? endTime.value : "—";

  if (newStatus === "En reunión") {
    const [hours, minutes] = endTime.value.split(":").map(Number);
    const end = new Date(now);
    end.setHours(hours, minutes, 0, 0);

    if (!(end > now)) {
      endTime.setCustomValidity(
        "Indica una hora de hoy posterior a la actual.",
      );
      endTime.reportValidity();
      return;
    }
  }

  const previous = getCurrentAvailability();

  if (
    previous.availability === newStatus &&
    (previous.estimatedEnd || "—") === estimatedEnd
  ) {
    message.textContent = "Tu disponibilidad ya está guardada con estos datos.";
    return;
  }

  currentOfficial.availability = newStatus;
  currentOfficial.estimatedEnd = estimatedEnd;
  currentOfficial.updatedAt = now.toLocaleString("es-CL", {
    dateStyle: "short",
    timeStyle: "short",
  });

  saveCurrentAvailability();
  saveHistory(previous.availability, newStatus, estimatedEnd);

  renderAvailability();
  renderHistory();
  renderRecentActivity();
  updateMovementCount();

  message.textContent = "Disponibilidad actualizada.";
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

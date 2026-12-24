const adminCatalogsKey = "sgdAdminCatalogs";
const adminUserKey = "sgdAdminDemoUsers";
const consultationHistoryKey = "sgdMunicipalConsultationHistory";
const catalogs = {
  departments: {
    title: "unidad",
    collection: orgEntries
      .filter(({ node }) =>
        ["Departamento", "Unidad", "Subdirección"].includes(node.type),
      )
      .map(({ node, parent }, index) => ({
        id: "structure-" + index,
        name: node.name,
        type: node.type,
        parent: parent?.name || "",
        lead: node.responsables?.[0]?.name || "",
      })),
    fields: [
      ["name", "Nombre"],
      ["type", "Tipo de unidad", ["Unidad", "Departamento", "Subdirección"]],
      ["parent", "Dependencia superior"],
      ["lead", "Responsable"],
    ],
    values: ({ name, type, parent, lead }) => [name, type, parent, lead],
    body: "departmentTableBody",
    add: "addDepartmentButton",
    query: "departmentSearch",
  },
  positions: {
    title: "cargo",
    collection: priorityOfficials.map((person, index) => ({
      id: "position-" + index,
      name: person.position,
      unit: affiliation(person),
      official: officialName(person),
      featured: "Sí",
    })),
    fields: [
      ["name", "Nombre del cargo"],
      ["unit", "Dirección o unidad"],
      ["official", "Funcionario asociado"],
      ["featured", "Destacado", ["Sí", "No"]],
    ],
    values: ({ name, unit, official, featured }) => [
      name,
      unit,
      official,
      featured,
    ],
    body: "positionsTableBody",
    add: "addPositionButton",
  },
};
const recordEditor = byId("recordEditor");
const recordForm = byId("recordEditorForm");
let saveRecord = null;
const createId = () =>
  globalThis.crypto?.randomUUID?.() ||
  String(Date.now()) + "-" + Math.random().toString(36).slice(2);
function editRecord(title, fields, current, save) {
  byId("recordEditorTitle").textContent = title;
  const container = byId("recordEditorFields");
  container.replaceChildren();
  fields.forEach(([key, label, values]) => {
    const field = create("label", label);
    const input = create(values ? "select" : "input");
    input.name = key;
    input.maxLength = 140;
    input.required =
      key === "name" ||
      key === "type" ||
      key === "position" ||
      key === "direction";
    if (values) options(input, values);
    if (current[key] !== undefined) input.value = current[key];
    field.append(input);
    container.append(field);
  });
  saveRecord = save;
  recordEditor.showModal();
}

recordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(
    [...new FormData(recordForm)].map(([key, value]) => [key, value.trim()]),
  );
  if (!data.name) {
    const input = recordForm.elements.name;
    input.setCustomValidity("Ingresa un nombre.");
    input.reportValidity();
    return;
  }
  if (saveRecord?.(data) !== false) recordEditor.close();
});
recordForm.addEventListener("input", (event) =>
  event.target.setCustomValidity?.(""),
);
byId("cancelRecordEditor").addEventListener("click", () =>
  recordEditor.close(),
);

function editButton(callback) {
  const button = create("button", "Editar", "edit-button");
  button.type = "button";
  button.addEventListener("click", callback);
  return button;
}

function renderCatalog(key) {
  const config = catalogs[key];
  const cache = readLocal(adminCatalogsKey);
  const entries = Array.isArray(cache[key]) ? cache[key] : config.collection;
  const query = normalize(config.query && byId(config.query).value);
  const save = (entry, data) => {
    const current = readLocal(adminCatalogsKey);
    const collection = Array.isArray(current[key])
      ? current[key]
      : config.collection;
    current[key] = entry.id
      ? collection.map((item) =>
          item.id === entry.id ? { ...item, ...data } : item,
        )
      : [...collection, { id: createId(), ...data }];
    localStorage.setItem(adminCatalogsKey, JSON.stringify(current));
    renderCatalog(key);
  };
  const rows = entries
    .filter((entry) =>
      normalize(config.values(entry).join(" ")).includes(query),
    )
    .map((entry) => [
      ...config.values(entry),
      editButton(() =>
        editRecord("Editar " + config.title, config.fields, entry, (data) =>
          save(entry, data),
        ),
      ),
    ]);
  byId(config.add).onclick = () =>
    editRecord(
      config.title === "unidad" ? "Nueva unidad" : "Nuevo cargo",
      config.fields,
      {},
      (data) => save({}, data),
    );
  renderTable(config.body, rows, 5, "No se encontraron registros.");
}
Object.keys(catalogs).forEach(renderCatalog);
byId("departmentSearch").addEventListener("input", () =>
  renderCatalog("departments"),
);

byId("addEmployeeButton").addEventListener("click", () => {
  editRecord(
    "Nuevo funcionario · Demostración",
    [
      ["name", "Nombre completo"],
      ["position", "Cargo"],
      ["direction", "Entidad / Dirección"],
      ["department", "Departamento"],
    ],
    {},
    (data) => {
      const added = readLocal(demoOfficialsKey, []);
      const candidate = { ...data, editable: true };
      if (
        municipalOfficials.some(
          (person) => officialKey(person) === officialKey(candidate),
        )
      ) {
        const input = recordForm.elements.name;
        input.setCustomValidity("Ya existe un funcionario con esos datos.");
        input.reportValidity();
        return false;
      }
      localStorage.setItem(
        demoOfficialsKey,
        JSON.stringify([...added, candidate]),
      );
      refreshOfficialRecords();
      updateAvailabilityView();
    },
  );
});

const userModal = byId("userModal");
const userForm = byId("userForm");
const usernameInput = byId("newUsername");
const officialSelect = byId("newUserOfficial");
const profileInput = byId("newUserProfile");
const userStateInput = byId("newUserStatus");
const profileLabels = Object.fromEntries(
  [...profileInput.options].map((option) => [option.value, option.text]),
);
let editingUser = null;
const passwordField = byId("newUserPasswordField");
const demoPassword = byId("newUserPassword");
const passwordToggle = byId("toggleNewUserPassword");

function resetDemoPassword() {
  demoPassword.value = "";
  demoPassword.type = "password";
  passwordToggle.textContent = "Mostrar contraseña";
}

passwordToggle.addEventListener("click", () => {
  const show = demoPassword.type === "password";
  demoPassword.type = show ? "text" : "password";
  passwordToggle.textContent = show
    ? "Ocultar contraseña"
    : "Mostrar contraseña";
});

userModal.addEventListener("close", resetDemoPassword);

function openUser(entry = {}) {
  editingUser = entry.id || null;
  userForm.reset();
  resetDemoPassword();
  passwordField.hidden = Boolean(editingUser);
  demoPassword.disabled = Boolean(editingUser);
  demoPassword.required = !editingUser;
  usernameInput.setCustomValidity("");
  options(
    officialSelect,
    municipalOfficials
      .filter((person) => person.editable)
      .map((person) => [officialKey(person), officialName(person)]),
    "Seleccionar funcionario",
  );
  if (
    entry.official &&
    ![...officialSelect.options].some(
      (option) => option.value === entry.official,
    )
  ) {
    officialSelect.add(
      new Option(entry.official.split("|")[0], entry.official),
    );
  }
  byId("userModalTitle").textContent = editingUser
    ? "Editar usuario"
    : "Nuevo usuario";
  usernameInput.value = entry.username || "";
  officialSelect.value = entry.official || "";
  profileInput.value = entry.profile || "funcionario";
  userStateInput.value = entry.state || "Activo";
  userModal.showModal();
}
byId("addUserButton").addEventListener("click", () => openUser());
["closeUserModal", "cancelUserModal"].forEach((id) =>
  byId(id).addEventListener("click", () => userModal.close()),
);
usernameInput.addEventListener("input", () =>
  usernameInput.setCustomValidity(""),
);
userForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const users = readLocal(adminUserKey, []);
  const username = usernameInput.value.trim();
  if (
    !username ||
    users.some(
      (user) =>
        user.id !== editingUser &&
        normalize(user.username) === normalize(username),
    )
  ) {
    usernameInput.setCustomValidity(
      username
        ? "Ya existe ese nombre de usuario."
        : "Ingresa un nombre de usuario.",
    );
    usernameInput.reportValidity();
    return;
  }
  const entry = {
    id: editingUser || createId(),
    username,
    official: officialSelect.value,
    profile: profileInput.value,
    state: userStateInput.value,
  };
  localStorage.setItem(
    adminUserKey,
    JSON.stringify(
      editingUser
        ? users.map((user) => (user.id === editingUser ? entry : user))
        : [...users, entry],
    ),
  );
  resetDemoPassword();
  userModal.close();
  renderUsers();
});

function renderUsers() {
  const query = normalize(byId("userSearch").value);
  const profile = byId("userProfileFilter").value;
  const state = byId("userStatusFilter").value;
  const rows = readLocal(adminUserKey, []).flatMap((user) => {
    const person = municipalOfficials.find(
      (candidate) => officialKey(candidate) === user.official,
    );
    const name = person ? officialName(person) : user.official.split("|")[0];
    if (
      !normalize(user.username + " " + name).includes(query) ||
      (profile && user.profile !== profile) ||
      (state && user.state !== state)
    )
      return [];
    const marker = create("span", user.state, "account-state");
    marker.dataset.status = user.state;
    return [
      [
        user.username,
        name,
        person ? affiliation(person) : user.official.split("|")[1],
        profileLabels[user.profile],
        marker,
        editButton(() => openUser(user)),
      ],
    ];
  });
  renderTable("usersTableBody", rows, 6, "No se encontraron usuarios.");
}

function localTime(date) {
  const time = Date.parse(date);
  return Number.isFinite(time)
    ? new Date(time).toLocaleString("es-CL", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : date || "—";
}

function historyEntries() {
  return Object.entries(readLocal(historyStorageKey))
    .flatMap(([key, list]) =>
      (Array.isArray(list) ? list : []).map((change) => ({ ...change, key })),
    )
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
}
function renderHistory() {
  const changes = historyEntries();
  const query = normalize(byId("auditSearch").value);
  const state = byId("auditStatusFilter").value;
  const describe = (key) => {
    const person = municipalOfficials.find(
      (candidate) => officialKey(candidate) === key,
    );
    const [name, unit] = key.split("|");
    return person ? [officialName(person), affiliation(person)] : [name, unit];
  };
  const rows = changes
    .filter(
      (entry) =>
        normalize([describe(entry.key)[0], entry.changedBy].join(" ")).includes(
          query,
        ) &&
        (!state || entry.newStatus === state),
    )
    .map((entry) => [
      describe(entry.key)[0],
      badge(entry.previousStatus || "Sin estado registrado"),
      badge(entry.newStatus || "Sin estado registrado"),
      entry.changedBy,
      entry.origin || "Disponibilidad",
      localTime(entry.date),
    ]);
  renderTable(
    "auditTableBody",
    rows,
    6,
    "No hay modificaciones que coincidan con los filtros.",
  );
  const recent = changes
    .slice(0, 6)
    .map((entry) => [
      ...describe(entry.key),
      badge(entry.newStatus || "Sin estado registrado"),
      localTime(entry.date),
    ]);
  renderTable(
    "recentChangesBody",
    recent,
    4,
    "Todavía no hay cambios de disponibilidad.",
  );
}

function renderConsultations() {
  const query = normalize(byId("consultationSearch").value);
  const type = byId("consultationTypeFilter").value;
  const stored = readLocal(consultationHistoryKey, []);
  const entries = Array.isArray(stored) ? stored : Object.values(stored).flat();
  const rows = entries
    .filter(
      (entry) =>
        entry &&
        normalize([entry.username, entry.official].join(" ")).includes(query) &&
        (!type || entry.type === type),
    )
    .map((entry) => [
      entry.username,
      profileLabels[entry.profile] || entry.profile,
      entry.official,
      entry.unit,
      badge(entry.status || "Sin estado registrado"),
      entry.type,
      localTime(entry.date),
    ]);
  renderTable(
    "consultationTableBody",
    rows,
    7,
    "No hay consultas registradas en este navegador.",
  );
}

for (const [id, callback] of [
  ["userSearch", renderUsers],
  ["userProfileFilter", renderUsers],
  ["userStatusFilter", renderUsers],
  ["auditSearch", renderHistory],
  ["auditStatusFilter", renderHistory],
  ["consultationSearch", renderConsultations],
  ["consultationTypeFilter", renderConsultations],
])
  byId(id).addEventListener(
    byId(id).type === "search" ? "input" : "change",
    callback,
  );
document.addEventListener("sgd:availability", () => {
  renderUsers();
  renderHistory();
});
window.addEventListener("storage", (event) => {
  if (event.key === consultationHistoryKey || event.key === null)
    renderConsultations();
  if (event.key === adminUserKey) renderUsers();
  if (event.key === adminCatalogsKey)
    Object.keys(catalogs).forEach(renderCatalog);
});
renderUsers();
renderHistory();
renderConsultations();

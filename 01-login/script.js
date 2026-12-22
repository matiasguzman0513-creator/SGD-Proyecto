// =============================================
// SGD MUNICIPAL - LOGIN
// Municipalidad de San Bernardo
// JavaScript de la interfaz de acceso
// =============================================

// 1. OBTENER LOS ELEMENTOS DEL HTML

const loginForm = document.getElementById("loginForm");

const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");

const profileSelect = document.getElementById("profile");

const credentialsSection = document.getElementById("credentialsSection");

const togglePasswordButton = document.getElementById("togglePassword");

const rememberCheckbox = document.getElementById("remember");

const loginMessage = document.getElementById("loginMessage");

const helpLink = document.getElementById("helpLink");

// 2. MOSTRAR MENSAJES EN PANTALLA

function showMessage(message, type = "error") {
  loginMessage.textContent = message;

  if (type === "success") {
    loginMessage.style.color = "#15803d";
  } else if (type === "info") {
    loginMessage.style.color = "#175da8";
  } else {
    loginMessage.style.color = "#c62828";
  }
}

// 3. MOSTRAR Y OCULTAR CONTRASEÑA
function updatePasswordIcon(visible) {
  if (visible) {
    // Contraseña visible: ojo normal
    togglePasswordButton.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M2 12C4.2 7.7 7.7 5 12 5s7.8 2.7 10 7c-2.2 4.3-5.7 7-10 7S4.2 16.3 2 12Z"
          fill="currentColor"
        />
        <circle cx="12" cy="12" r="3" fill="white"/>
      </svg>
    `;

    togglePasswordButton.setAttribute("aria-label", "Ocultar contraseña");
  } else {
    // Contraseña oculta: ojo tachado
    togglePasswordButton.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M2 12C4.2 7.7 7.7 5 12 5s7.8 2.7 10 7c-2.2 4.3-5.7 7-10 7S4.2 16.3 2 12Z"
          fill="currentColor"
        />
        <circle cx="12" cy="12" r="3" fill="white"/>
        <path
          d="M8 8l8 8"
          stroke="white"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    `;

    togglePasswordButton.setAttribute("aria-label", "Mostrar contraseña");
  }
}

// Estado inicial: contraseña oculta
passwordInput.type = "password";
updatePasswordIcon(false);

// Evento para mostrar u ocultar contraseña
togglePasswordButton.addEventListener("click", function () {
  if (passwordInput.type === "password") {
    // Mostrar contraseña
    passwordInput.type = "text";

    // Mostrar ojo tachado
    updatePasswordIcon(true);
  } else {
    // Ocultar contraseña
    passwordInput.type = "password";

    // Mostrar ojo sin tachar
    updatePasswordIcon(false);
  }
});
// 4. RECORDAR NOMBRE DE USUARIO

// Al cargar la página, recuperar el usuario guardado.
// Nunca se guarda la contraseña.

const rememberedUser = localStorage.getItem("sgd_remembered_user");

if (rememberedUser) {
  usernameInput.value = rememberedUser;

  rememberCheckbox.checked = true;
}

// 5. AYUDA PARA RECUPERAR EL ACCESO

helpLink.addEventListener("click", function (event) {
  event.preventDefault();

  showMessage(
    "Para recuperar tu acceso, contacta con la administración del sistema.",
    "info",
  );
});

// 6. LIMPIAR MENSAJES AL MODIFICAR LOS CAMPOS

usernameInput.addEventListener("input", function () {
  loginMessage.textContent = "";
});

passwordInput.addEventListener("input", function () {
  loginMessage.textContent = "";
});

profileSelect.addEventListener("change", function () {
  loginMessage.textContent = "";

  if (profileSelect.value !== "") {
    credentialsSection.hidden = false;
  } else {
    credentialsSection.hidden = true;
  }
});

// 7. PROCESAR EL INICIO DE SESIÓN

loginForm.addEventListener("submit", function (event) {
  // Evitar que el formulario recargue la página.
  event.preventDefault();

  // Obtener los valores ingresados.
  const username = usernameInput.value.trim();

  const password = passwordInput.value;

  const selectedProfile = profileSelect.value;

  // Verificar que el usuario esté ingresado.
  if (!username) {
    showMessage("Ingresa tu nombre de usuario.");

    usernameInput.focus();

    return;
  }

  // Verificar que la contraseña esté ingresada.
  if (!password.trim()) {
    showMessage("Ingresa tu contraseña.");

    passwordInput.focus();

    return;
  }

  // Verificar que exista un perfil seleccionado.
  if (!selectedProfile) {
    showMessage("Selecciona un perfil para continuar.");

    profileSelect.focus();

    return;
  }

  // 8. IDENTIFICAR EL PERFIL SELECCIONADO

  const profileNames = {
    admin: "Administrador / Gestor",

    consultas: "Personal de consultas",

    funcionario: "Funcionario municipal",
  };

  const profileName = profileNames[selectedProfile];

  // 9. GUARDAR EL USUARIO RECORDADO

  if (rememberCheckbox.checked) {
    localStorage.setItem("sgd_remembered_user", username);
  } else {
    localStorage.removeItem("sgd_remembered_user");
  }

  // 10. CREAR UNA SESIÓN SIMULADA

  const demoSession = {
    username: username,

    profile: selectedProfile,

    profileName: profileName,

    loginAt: new Date().toISOString(),
  };

  // Guardar la identidad simulada para utilizarla
  // posteriormente en las otras interfaces.

  sessionStorage.setItem("sgd_demo_session", JSON.stringify(demoSession));

  // 11. REDIRIGIR SEGÚN EL PERFIL SELECCIONADO

  console.log("Sesión de demostración:", demoSession);

  if (selectedProfile === "admin") {
    showMessage("Acceso correcto. Ingresando al sistema...", "success");

    window.location.href = "../02-administrador/index.html";
  } else if (selectedProfile === "funcionario") {
    showMessage(
      "Acceso correcto. Ingresando al panel de funcionario...",
      "success",
    );

    window.location.href = "../04-funcionario/index.html";
  } else if (selectedProfile === "consultas") {
    showMessage(
      "Acceso correcto. Ingresando al panel de consultas...",
      "success",
    );

    window.location.href = "../03-consulta/index.html";
  }
});

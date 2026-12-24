const municipalOrganizationSource = [
  // =========================================
  // ORGANIZACIÓN SUPERIOR
  // =========================================

  {
    name: "Estructura superior",
    type: "Grupo visual",

    children: [
      {
        name: "Alcalde",
        type: "Autoridad",

        responsables: [
          {
            name: "Christopher Antonio White Bahamondes",
            validation: "Por validar",
          },
        ],
      },

      {
        name: "Administración Municipal",
        type: "Unidad municipal",

        responsables: [
          {
            name: "Cristian Eduardo Troncoso Alarcón",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Control de Gestión Municipal",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Alcaldía",
        type: "Unidad municipal",

        responsables: [
          {
            name: "Joseline Ivett Saavedra Ramos",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Gabinete",
            type: "Departamento",

            responsables: [
              {
                name: "Sebastián Ayala Gilberto",
                validation: "Histórico (H)",
              },
            ],
          },

          {
            name: "Comunicaciones, Prensa y RRPP",
            type: "Departamento",

            responsables: [
              {
                name: "Andrés Roberto González Silva",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Responsabilidad Social Empresarial",
            type: "Departamento",
          },

          {
            name: "Organismo Técnico de Capacitación",
            type: "Organismo",
          },
        ],
      },

      {
        name: "Secretaría Municipal",
        type: "Unidad municipal",

        responsables: [
          {
            name: "Gloria Pamela González Jerez",
            validation: "Por validar",
          },
          {
            name: "Nelson Eduardo Órdenes Rojas",
            validation: "Coincidente (C)",
          },
        ],

        children: [
          {
            name: "Partes e Informaciones",
            type: "Departamento",
          },

          {
            name: "Archivo Histórico",
            type: "Departamento",
          },

          {
            name: "Secretaría Administrativa",
            type: "Departamento",
          },

          {
            name: "Asuntos Municipales",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Primer Juzgado de Policía Local",
        type: "Juzgado",

        responsables: [
          {
            name: "Claudia Ximena Elizalde Maraboli",
            validation: "Por validar",
          },
        ],
      },

      {
        name: "Segundo Juzgado de Policía Local",
        type: "Juzgado",

        responsables: [
          {
            name: "Cristian Fernando Ruiz Cerpa",
            validation: "Por validar",
          },
        ],
      },
    ],
  },

  // =========================================
  // ÓRGANOS COLEGIADOS
  // AGRUPACIÓN VISUAL DE REFERENCIA
  // =========================================

  {
    name: "Órganos colegiados",
    type: "Grupo visual",

    children: [
      {
        name: "Consejo de Seguridad Pública",
        type: "Órgano colegiado",
      },

      {
        name: "Consejo Municipal",
        type: "Órgano colegiado",
      },

      {
        name: "Consejo de Organizaciones de la Sociedad Civil",
        type: "Órgano colegiado",
      },
    ],
  },

  // =========================================
  // DIRECCIONES MUNICIPALES
  // =========================================

  {
    name: "Direcciones municipales",
    type: "Grupo visual",

    children: [
      {
        name: "Dirección de Rentas",
        type: "Dirección",

        responsables: [
          {
            name: "Paola Elizabeth Pérez Paredes",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Patentes",
            type: "Departamento",
          },

          {
            name: "Derechos Municipales",
            type: "Departamento",
          },

          {
            name: "Cobranzas",
            type: "Departamento",
          },

          {
            name: "Control de Gestión",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Obras Municipales",
        type: "Dirección",

        responsables: [
          {
            name: "Cristopher Nicola Karamanoff Olguín",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Edificación",
            type: "Departamento",
          },

          {
            name: "Urbanización",
            type: "Departamento",
          },

          {
            name: "Inspección de Obras",
            type: "Departamento",
          },

          {
            name: "Control de Áridos",
            type: "Departamento",
          },

          {
            name: "Zonificación, Catastros y Archivo",
            type: "Departamento",

            responsables: [
              {
                name: "Nubia Cecilia Padilla Sanzana",
                validation: "Histórico (H)",
              },
            ],
          },

          {
            name: "Infraestructura, Construcción e Ingeniería",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Desarrollo Comunitario",
        type: "Dirección",

        responsables: [
          {
            name: "Daniel Arturo Cartes Castillo",
            validation: "Por validar",
          },
          {
            name: "Silvia Cristina Lathrop Gómez",
            validation: "Coincidente (C)",
          },
        ],

        children: [
          // SUBDIRECCIÓN DE DESARROLLO SOCIAL

          {
            name: "Subdirección de Desarrollo Social",
            type: "Subdirección",

            children: [
              {
                name: "Asistencia Social",
                type: "Departamento",

                responsables: [
                  {
                    name: "Yerko Antonio Alarcón Maldonado",
                    validation: "Por validar",
                  },
                  {
                    name: "Natalie Daniela Saavedra Cisterna",
                    validation: "Coincidente (C)",
                  },
                ],
              },

              {
                name: "Subsidios y Estratificación Social",
                type: "Departamento",

                responsables: [
                  {
                    name: "Ruth Lorena Escobar Constanzo",
                    validation: "Histórico (H)",
                  },
                ],
              },
            ],
          },

          // SUBDIRECCIÓN DE DEPORTES

          {
            name: "Subdirección de Deportes",
            type: "Subdirección",

            children: [
              {
                name: "Administración de Recintos Deportivos",
                type: "Departamento",
              },

              {
                name: "Actividad Física y Salud Deportiva",
                type: "Departamento",
              },

              {
                name: "Desarrollo Deportivo Territorial",
                type: "Departamento",
              },
            ],
          },

          // OTRAS DEPENDENCIAS DE DIDECO

          {
            name: "Cultura y Turismo",
            type: "Departamento",
          },

          {
            name: "Organizaciones Comunitarias",
            type: "Departamento",

            responsables: [
              {
                name: "Camila Margarita Álvarez Aburto",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Desarrollo Local Sustentable",
            type: "Departamento",

            responsables: [
              {
                name: "Amalia Loreto de Lourdes Olmedo Dávila",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Vivienda",
            type: "Departamento",

            responsables: [
              {
                name: "Natalia González Santander",
                validation: "Histórico (H)",
              },
            ],
          },
        ],
      },

      {
        name: "Dirección de Medio Ambiente, Aseo y Ornato",
        type: "Dirección",

        responsables: [
          {
            name: "Juan Eduardo Arriaza Rojas",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Ornato",
            type: "Departamento",
          },

          {
            name: "Aseo",
            type: "Departamento",
          },

          {
            name: "Técnico",
            type: "Departamento",

            responsables: [
              {
                name: "Luisa Verónica Aracena Hernández",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Tenencia Responsable y Zoonosis",
            type: "Departamento",

            responsables: [
              {
                name: "Ana Carolina Cavieres Vásquez",
                validation: "Por validar",
              },
              {
                name: "Liliana Beatriz Ortiz Méndez",
                validation: "Coincidente (C)",
              },
            ],
          },

          {
            name: "Reciclaje",
            type: "Departamento",
          },

          {
            name: "Medio Ambiente, Fiscalización, Control y Proyectos",
            type: "Departamento",

            responsables: [
              {
                name: "Javiera Paz Trapp Cruz",
                validation: "Por validar",
              },
            ],
          },
        ],
      },

      {
        name: "Dirección de Control",
        type: "Dirección",

        responsables: [
          {
            name: "Pedro Felipe Uribe Muñoz",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Fiscalización y Control Legal",
            type: "Departamento",

            responsables: [
              {
                name: "Hilda Clemencia Barrera Alegría",
                validation: "Histórico (H)",
              },
            ],
          },

          {
            name: "Auditoría Interna",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Administración y Finanzas",
        type: "Dirección",

        responsables: [
          {
            name: "Nicole Cristina Espinoza Iturra",
            validation: "Histórico (H)",
          },
        ],

        children: [
          {
            name: "Administrativo",
            type: "Departamento",

            responsables: [
              {
                name: "Francisco Javier Fuentes Soto",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Contabilidad y Presupuesto",
            type: "Departamento",

            responsables: [
              {
                name: "Johana Priscilla Cádiz Foppiano",
                validation: "Por validar",
              },
              {
                name: "Paola Alejandra Garrido Bello",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Adquisiciones",
            type: "Departamento",
          },

          {
            name: "Tesorería",
            type: "Departamento",
          },

          {
            name: "Recursos Humanos",
            type: "Departamento",

            responsables: [
              {
                name: "Jaime Andrés Martínez Gutiérrez",
                validation: "Por validar",
              },
              {
                name: "Bernardita Cecilia Tello Cabello",
                validation: "Coincidente (C)",
              },
            ],
          },
        ],
      },

      {
        name: "Dirección de Tránsito y Transporte Público",
        type: "Dirección",

        responsables: [
          {
            name: "Juan Carlos Cabrera Campos",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Permisos de Circulación",
            type: "Departamento",

            responsables: [
              {
                name: "Patricia Angélica Simms Simms",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Ingeniería de Tránsito",
            type: "Departamento",
          },

          {
            name: "Licencias de Conducir",
            type: "Departamento",

            responsables: [
              {
                name: "Marco Antonio Caniullán Pineda",
                validation: "Por validar",
              },
            ],
          },
        ],
      },

      {
        name: "SECPLA",
        type: "Dirección",

        responsables: [
          {
            name: "Franco Esteban Guerra Cisternas",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Licitaciones y Concesiones Municipales",
            type: "Departamento",
          },

          {
            name: "Estudios y Proyectos",
            type: "Departamento",
          },

          {
            name: "Asesoría Urbana",
            type: "Departamento",
          },

          {
            name: "Presupuesto",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Asesoría Jurídica",
        type: "Dirección",

        responsables: [
          {
            name: "Álvaro Fernando González Gallardo",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Legal",
            type: "Departamento",
          },

          {
            name: "Judicial",
            type: "Departamento",
          },

          {
            name: "Transparencia",
            type: "Departamento",

            responsables: [
              {
                name: "Karina Leyla Araya Araya",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Fiscalía",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Operaciones",
        type: "Dirección",

        responsables: [
          {
            name: "Mónica Aurora Aguilera Báez",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Emergencias",
            type: "Departamento",

            responsables: [
              {
                name: "Mario Enrique Muñoz García",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Inspecciones",
            type: "Departamento",

            responsables: [
              {
                name: "Karen Andrea Senler Trapp",
                validation: "Por validar",
              },
            ],
          },

          {
            name: "Servicios Generales",
            type: "Departamento",
          },

          {
            name: "Pavimentación",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Seguridad Pública",
        type: "Dirección",

        responsables: [
          {
            name: "María del Tránsito Novoa Bruna",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Seguridad Ciudadana",
            type: "Departamento",
          },

          {
            name: "Seguridad Pública y Apoyo a la Gestión",
            type: "Departamento",
          },

          {
            name: "Control de Seguimiento y Auditoría Participativa",
            type: "Departamento",
          },

          {
            name: "Comunicación y Difusión",
            type: "Unidad",
          },

          {
            name: "Cultura y Turismo",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Inspección Municipal",
        type: "Dirección",

        responsables: [
          {
            name: "Rosa Elvira Rojas Lorca",
            validation: "Por validar",
          },
        ],

        children: [
          {
            name: "Coordinación de Planificación y Registros",
            type: "Departamento",
          },

          {
            name: "Fiscalización",
            type: "Departamento",
          },

          {
            name: "Estudios, Notificaciones y Resoluciones",
            type: "Departamento",
          },
        ],
      },

      {
        name: "Dirección de Informática",
        type: "Dirección",

        responsables: [
          {
            name: "Luis Rubén Inostroza Padilla",
            validation: "Histórico (H)",
          },
        ],

        children: [
          {
            name: "Redes e Infraestructura",
            type: "Departamento",
          },

          {
            name: "Planificación y Desarrollo de Software",
            type: "Departamento",
          },

          {
            name: "Mantención, Soporte y Seguridad",
            type: "Departamento",
          },
        ],
      },
    ],
  },
];
// Puestos prioritarios de V3. El orden conserva la numeración del documento.
const sgdV3Posts = [
  ["Alcalde", true],
  ["Administración Municipal", true],
  ["Alcaldía", false],
  ["Secretaría Municipal", true],
  ["Control de Gestión Municipal", false],
  ["Gabinete", false],
  ["Dirección de Rentas", true],
  ["Dirección de Obras Municipales", true],
  ["Dirección de Desarrollo Comunitario", true],
  ["Dirección de Medio Ambiente, Aseo y Ornato", true],
  ["Dirección de Control", true],
  ["Dirección de Administración y Finanzas", true],
  ["Dirección de Tránsito y Transporte Público", true],
  ["SECPLA", false],
  ["Dirección de Asesoría Jurídica", true],
  ["Dirección de Operaciones", true],
  ["Dirección de Seguridad Pública", true],
  ["Dirección de Inspección Municipal", false],
  ["Dirección de Informática", false],
];

const sgdV3People = new Map(
  sgdV3Posts.flatMap(([unit, enabled], index) =>
    enabled
      ? [[unit, `Persona demo ${String(index + 1).padStart(2, "0")}`]]
      : [],
  ),
);

function projectSgdOrganization(nodes) {
  return nodes.map(({ responsables, children, ...unit }) => {
    const name = sgdV3People.get(unit.name);

    return {
      ...unit,
      responsables: name ? [{ name }] : [],
      children: projectSgdOrganization(children || []),
    };
  });
}

const municipalOrganization = projectSgdOrganization(
  municipalOrganizationSource,
);

function getSgdV3Officials() {
  const unitsByName = new Map();

  function visit(nodes) {
    for (const node of nodes) {
      unitsByName.set(node.name, node);
      visit(node.children || []);
    }
  }

  visit(municipalOrganization);

  return sgdV3Posts.map(([unit, enabled], index) => {
    const demoName = `Persona demo ${String(index + 1).padStart(2, "0")}`;

    return {
      name: demoName,
      displayName: sgdV3LocalNames[index],
      position: unitsByName.get(unit)?.type || "Puesto municipal",
      direction: unit,
      department: unit,
      editable: enabled,
      availability: enabled ? "Sin estado registrado" : "Sin ficha habilitada",
      estimatedEnd: "—",
      updatedAt: "—",
    };
  });
}

const sgdTimedStatuses = new Set([
  "En reunión",
  "En terreno",
  "Ocupado",
  "Fuera de oficina",
]);

function getSgdExpiryText(expiresAt) {
  const end = Date.parse(expiresAt);
  if (!Number.isFinite(end)) return "";

  const remaining = end - Date.now();
  if (remaining <= 0) return "Vencido";

  const minutes = Math.ceil(remaining / 60000);
  const hours = Math.floor(minutes / 60);

  return hours
    ? `Restan ${hours} h ${minutes % 60} min`
    : `Restan ${minutes} min`;
}

function updateSgdTimers() {
  document.querySelectorAll("[data-sgd-expires]").forEach((element) => {
    element.textContent = getSgdExpiryText(element.dataset.sgdExpires);
  });
}

function addSgdOrganizationFilters(searchInput, onChange) {
  const directions = [];

  function collect(nodes) {
    for (const node of nodes) {
      if (node.type === "Dirección") directions.push(node);
      collect(node.children);
    }
  }

  collect(municipalOrganization);
  directions.sort((a, b) => a.name.localeCompare(b.name, "es"));

  const controls = document.createElement("div");
  controls.className = "sgd-org-filters";

  function createSelect(labelText, firstOption) {
    const label = document.createElement("label");
    const select = document.createElement("select");
    label.textContent = labelText;
    select.add(new Option(firstOption, ""));
    label.appendChild(select);
    controls.appendChild(label);
    return { label, select };
  }

  const direction = createSelect("Dirección", "Todas las direcciones");
  const department = createSelect("Departamento", "Todos los departamentos");
  department.label.hidden = true;

  directions.forEach((node, index) => {
    direction.select.add(new Option(node.name, String(index)));
  });

  let selectedDirection = null;
  let departments = [];

  function collectDepartments(nodes) {
    for (const node of nodes) {
      if (node.type === "Departamento") departments.push(node);
      collectDepartments(node.children);
    }
  }

  direction.select.addEventListener("change", () => {
    selectedDirection =
      direction.select.value === ""
        ? null
        : directions[Number(direction.select.value)];

    departments = [];
    if (selectedDirection) collectDepartments(selectedDirection.children);

    department.select.replaceChildren(
      new Option("Todos los departamentos", ""),
    );
    departments.forEach((node, index) => {
      department.select.add(new Option(node.name, String(index)));
    });

    department.label.hidden = !selectedDirection || departments.length === 0;
    onChange();
  });

  department.select.addEventListener("change", onChange);
  searchInput.insertAdjacentElement("afterend", controls);

  return () => {
    if (!selectedDirection) return municipalOrganization;
    if (department.select.value === "") return [selectedDirection];

    return [
      {
        ...selectedDirection,
        children: [departments[Number(department.select.value)]],
      },
    ];
  };
}
const sgdV3LocalNames = [
  "Christopher Antonio White Bahamondes",
  "Cristian Eduardo Troncoso Alarcón",
  "Joseline Ivett Saavedra Ramos · referencia sin confirmar",
  "Gloria Pamela González Jerez",
  "Sin titular identificado",
  "Sebastián Ayala Gilberto · referencia sin confirmar",
  "Paola Elizabeth Pérez Paredes",
  "Cristopher Nicola Karamanoff Olguín",
  "Daniel Arturo Cartes Castillo",
  "Jerónimo Pérez Rojas",
  "Pedro Felipe Uribe Muñoz",
  "Jaime Martínez (s)",
  "Juan Carlos Cabrera Campos",
  "Franco Esteban Guerra Cisternas · referencia sin confirmar",
  "Álvaro Fernando González Gallardo",
  "Mónica Aurora Aguilera Báez",
  "María del Tránsito Novoa Bruna",
  "Rosa Elvira Rojas Lorca · referencia sin confirmar",
  "Luis Rubén Inostroza Padilla · referencia sin confirmar",
];

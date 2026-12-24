(() => {
  "use strict";

  const storageKey = "sgdMunicipalAgenda";
  const view = byId("view-agenda");
  const content = byId("agenda-content");
  const meetingSearch = byId("agenda-meeting-search");
  const personSearch = byId("agenda-person-search");
  const personFilter = byId("agenda-person-filter");
  const unitFilter = byId("agenda-unit-filter");
  const dialog = byId("agenda-dialog");
  const form = byId("agenda-form");
  const fields = form.elements;
  const error = byId("agenda-error");
  const inviteSearch = byId("agenda-invite-search");
  const unitSearch = byId("agenda-unit-search");
  const picker = byId("agenda-picker");
  const pickerSearch = byId("agenda-picker-search");
  const mobile = window.matchMedia("(max-width: 768px)");
  const modes = [...view.querySelectorAll("[data-agenda-mode]")];
  const headings = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const formatDay = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long" });
  const formatShort = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short" });
  const formatMonth = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" });

  let mode = "day";
  let anchor = new Date();
  let editingId = null;
  let selectedPeople = new Set();
  let selectedUnits = new Set();
  let directory = [];
  let units = [];
  let pickerType = "";
  let pickerDraft = new Set();

  const canonicalUnit = (name) => normalize(name) === "alcalde" ? "Alcaldía" : name;
  const legacyUnits = (meeting) => meeting.units.map(canonicalUnit);
  const participantLabel = (number) => number === 1 ? "1 funcionario" : `${number} funcionarios`;
  const meetingCount = (number) => number === 1 ? "1 reunión" : `${number} reuniones`;

  function dateKey(date) {
    const pad = (number) => String(number).padStart(2, "0");
    return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  }

  function fromKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
  }

  const monday = (date) => addDays(date, -((date.getDay() + 6) % 7));
  const raiseFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  function loadMeetings() {
    const data = readLocal(storageKey, []);
    if (!Array.isArray(data)) return [];
    return data.filter((item) => item && typeof item.id === "string" &&
      typeof item.title === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      typeof item.start === "string" && typeof item.end === "string" &&
      Array.isArray(item.people) && Array.isArray(item.units));
  }

  function readDirectory() {
    const extraUnits = readLocal(adminCatalogsKey, {}).departments;
    const configuredUnits = Array.isArray(extraUnits) ? extraUnits : [];
    const parentByName = new Map(orgEntries.map(({node, parent}) => [node.name, parent?.name]));
    configuredUnits.forEach((unit) => parentByName.set(unit.name, unit.parent));

    directory = municipalOfficials.map((person) => {
      const memberships = new Set();
      for (const value of [affiliation(person), person.department]) {
        let name = value;
        while (name && name !== "Sin dirección asignada" && name !== "Estructura superior" && !memberships.has(name)) {
          memberships.add(name);
          name = parentByName.get(name);
        }
      }
      return {
        id: officialKey(person), name: officialName(person),
        description: canonicalUnit(person.department || affiliation(person)),
        memberships: new Set([...memberships].map(canonicalUnit)),
      };
    }).sort((a, b) => a.name.localeCompare(b.name, "es"));

    units = unique([
      ...orgEntries.filter(({node}) => node.type !== "Grupo visual").map(({node}) => node.name),
      ...configuredUnits.map((unit) => unit.name),
      ...directory.flatMap((person) => [...person.memberships]),
    ].map(canonicalUnit));
  }

  function refreshFilters() {
    readDirectory();
    options(unitFilter, units, "Todos");
    refreshPeopleFilter();
  }

  function refreshPeopleFilter() {
    const query = normalize(personSearch.value);
    const matching = directory.filter((person) => normalize(person.name).includes(query));
    options(personFilter, matching.map((person) => [
      person.id, [person.name, person.description].filter(Boolean).join(" · "),
    ]), matching.length ? "Todos" : "Sin coincidencias");
  }

  function matchesPerson(meeting, person) {
    return meeting.people.includes(person.id) ||
      (!Array.isArray(meeting.directPeople) && legacyUnits(meeting).some((unit) => person.memberships.has(unit)));
  }

  function filteredMeetings() {
    const meetingQuery = normalize(meetingSearch.value);
    const selectedPerson = personFilter.value;
    const personQuery = normalize(personSearch.value);
    const unit = unitFilter.value;
    const people = selectedPerson || personQuery
      ? directory.filter((person) => selectedPerson
        ? person.id === selectedPerson
        : normalize(person.name).includes(personQuery))
      : null;

    const unitPeople = unit ? directory.filter((person) => person.memberships.has(unit)) : null;
    return loadMeetings().filter((meeting) =>
      (!meetingQuery || [meeting.title, meeting.place, meeting.notes].some((value) => normalize(value).includes(meetingQuery))) &&
      (!people || people.some((person) => matchesPerson(meeting, person))) &&
      (!unit || legacyUnits(meeting).includes(unit) || unitPeople.some((person) => matchesPerson(meeting, person))),
    ).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.title.localeCompare(b.title, "es"));
  }

  function makeButton(label, className) {
    const button = create("button", label, className);
    button.type = "button";
    return button;
  }

  function collectParticipants(people, selectedGroups) {
    const participants = new Set(people);
    directory.forEach((person) => {
      if ([...selectedGroups].some((unit) => person.memberships.has(unit))) participants.add(person.id);
    });
    return participants;
  }

  function meetingDetails(meeting) {
    const savedGroups = legacyUnits(meeting);
    const participantIds = Array.isArray(meeting.directPeople)
      ? new Set(meeting.people)
      : collectParticipants(meeting.people, savedGroups);
    const currentPeople = new Map(directory.map((person) => [person.id, person]));
    const savedPeople = new Map((meeting.participants || []).map((person) => [person.id, person]));
    const people = [...participantIds].map((id) => currentPeople.get(id) || savedPeople.get(id) ||
      {name: id.split("|")[0], description: canonicalUnit(id.split("|")[2])});
    return {people, units: unique([...savedGroups, ...people.map((person) => person.description)
      .filter((unit) => unit && unit !== "Sin dirección asignada")])};
  }

  function meetingButton(meeting, compact = false) {
    const type = meeting.type === "field" ? "En terreno" : "Interna";
    const button = makeButton("", "agenda-event");
    button.classList.toggle("agenda-field", meeting.type === "field");
    button.dataset.meeting = meeting.id;
    button.setAttribute("aria-label", `Editar ${meeting.title}, ${type}, ${meeting.start} a ${meeting.end}`);
    if (compact) {
      button.title = meeting.title;
      button.append(create("strong", meeting.title), create("span", meeting.start));
      return button;
    }

    button.classList.add("agenda-event-detail");
    const detail = meetingDetails(meeting);
    const header = create("span", undefined, "agenda-event-top");
    header.append(create("strong", `${meeting.start}–${meeting.end}`), create("span", type, "agenda-kind"));

    const facts = create("span", undefined, "agenda-event-facts");
    facts.id = `agenda-facts-${meeting.id}`;
    if (meeting.place) facts.append(create("span", "Lugar: " + meeting.place, "agenda-event-place"));
    if (meeting.notes) facts.append(create("span", meeting.notes, "agenda-event-notes"));

    const groups = create("span", undefined, "agenda-event-meta");
    const unitBlock = create("span", undefined, "agenda-fact-block");
    unitBlock.append(create("strong", "Unidades asociadas"));
    const labels = create("span", undefined, "agenda-unit-labels");
    for (const unit of detail.units) labels.append(create("span", unit));
    if (!detail.units.length) labels.textContent = "Sin unidades registradas";
    unitBlock.append(labels);

    const peopleBlock = create("span", undefined, "agenda-fact-block");
    peopleBlock.append(create("strong", `Participantes · ${detail.people.length}`),
      create("span", detail.people.map(({name}) => name).join(" · ") || "Sin participantes registrados"));
    groups.append(unitBlock, peopleBlock);
    facts.append(groups);
    button.setAttribute("aria-describedby", facts.id);
    button.append(header, create("strong", meeting.title, "agenda-event-title"), facts);
    return button;
  }

  function appendList(container, meetings, groupByDate = false) {
    if (!meetings.length) {
      container.append(create("p", "No hay reuniones para este período y los filtros seleccionados.", "agenda-empty"));
      return;
    }
    let previousDate = "";
    meetings.forEach((meeting) => {
      if (groupByDate && previousDate !== meeting.date) {
        container.append(create("h4", raiseFirst(formatDay.format(fromKey(meeting.date))), "agenda-group"));
      }
      container.append(meetingButton(meeting));
      previousDate = meeting.date;
    });
  }

  function renderDay(meetings) {
    const day = meetings.filter((meeting) => meeting.date === dateKey(anchor));
    if (!day.length) {
      appendList(content, day);
      return;
    }
    const hours = new Map();
    day.forEach((meeting) => {
      const hour = meeting.start.slice(0, 2);
      if (!hours.has(hour)) hours.set(hour, []);
      hours.get(hour).push(meeting);
    });
    hours.forEach((items, hour) => {
      const row = create("div", undefined, "agenda-hour");
      row.append(create("span", hour + ":00"));
      const events = create("div");
      appendList(events, items);
      row.append(events);
      content.append(row);
    });
  }

  function dateButton(date, label, accessibleLabel) {
    const button = makeButton(label, "agenda-date");
    const key = dateKey(date);
    button.dataset.date = key;
    button.setAttribute("aria-pressed", String(key === dateKey(anchor)));
    button.setAttribute("aria-label", accessibleLabel);
    if (key === dateKey(new Date())) button.setAttribute("aria-current", "date");
    return button;
  }

  function renderWeek(meetings, start) {
    const dates = headings.map((label, index) => {
      const date = addDays(start, index);
      return {label, date, key: dateKey(date)};
    });
    const byDate = new Map(dates.map(({key}) => [key, []]));
    meetings.forEach((meeting) => byDate.get(meeting.date).push(meeting));

    const beforeEight = meetings.some(({start}) => start < "08:00");
    const afterTwenty = meetings.some(({start}) => start >= "20:00");
    const bands = [
      ...(beforeEight ? [[0, 8]] : []),
      [8, 12], [12, 16], [16, 20],
      ...(afterTwenty ? [[20, 24]] : []),
    ];
    const table = create("table", undefined, "agenda-week");
    const caption = table.createCaption();
    caption.className = "agenda-sr-only";
    caption.textContent = "Reuniones de la semana por día y hora de inicio";

    const header = table.createTHead().insertRow();
    const hoursHeader = create("th", undefined, "agenda-week-hours");
    hoursHeader.scope = "col";
    hoursHeader.append(create("span", "Hora", "agenda-sr-only"));
    header.append(hoursHeader);
    dates.forEach(({label, date, key}) => {
      const cell = create("th");
      cell.scope = "col";
      const count = byDate.get(key).length;
      const dayLabel = formatDay.format(date) + (count ? `, ${count} ${count === 1 ? "reunión" : "reuniones"}` : "");
      const button = dateButton(date, "", dayLabel);
      button.append(create("span", label), create("strong", date.getDate()));
      cell.classList.toggle("agenda-week-selected", key === dateKey(anchor));
      cell.append(button);
      header.append(cell);
    });

    const body = table.createTBody();
    for (const [from, to] of bands) {
      const row = body.insertRow();
      const label = create("th", undefined, "agenda-week-hours");
      label.scope = "row";
      label.append(create("span", `${from} a ${to} h`, "agenda-sr-only"));
      for (const hour of [from, to]) {
        const time = create("span", String(hour).padStart(2, "0"));
        time.setAttribute("aria-hidden", "true");
        label.append(time);
      }
      row.append(label);

      for (const {date, key} of dates) {
        const cell = row.insertCell();
        cell.classList.toggle("agenda-week-selected", key === dateKey(anchor));
        const items = byDate.get(key).filter(({start}) => {
          const hour = Number(start.slice(0, 2));
          return hour >= from && hour < to;
        });
        items.slice(0, 2).forEach((meeting) => cell.append(meetingButton(meeting, true)));
        if (items.length > 2) {
          const more = makeButton(`+${items.length - 2}`, "agenda-week-more");
          more.dataset.date = key;
          more.setAttribute("aria-label", `Ver todas las reuniones del ${formatDay.format(date)}`);
          cell.append(more);
        }
      }
    }

    const daily = create("div", undefined, "agenda-month-detail");
    const selected = byDate.get(dateKey(anchor)) || [];
    daily.append(create("h4", raiseFirst(formatDay.format(anchor)), "agenda-group"));
    appendList(daily, selected);
    content.append(table, daily);
  }

  function renderMonth(meetings) {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 12);
    const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0, 12);
    const start = monday(first);
    const length = Math.ceil((last.getDate() + (first.getDay() + 6) % 7) / 7) * 7;
    const layout = create("div", undefined, "agenda-month-layout");
    const grid = create("div", undefined, "agenda-month");
    const byDate = new Map();
    meetings.forEach((meeting) => {
      if (!byDate.has(meeting.date)) byDate.set(meeting.date, []);
      byDate.get(meeting.date).push(meeting);
    });

    const monthTotal = meetings.filter(({date}) => date.startsWith(dateKey(first).slice(0, 7))).length;
    byId("agenda-period").append(create("small", meetingCount(monthTotal), "agenda-month-total"));
    headings.forEach((day) => grid.append(create("span", day, "agenda-weekday")));
    for (let index = 0; index < length; index += 1) {
      const date = addDays(start, index);
      const items = byDate.get(dateKey(date)) || [];
      const label = formatDay.format(date) + (items.length ? ", " + meetingCount(items.length) : "");
      const button = dateButton(date, "", label);
      button.classList.toggle("agenda-other-month", date.getMonth() !== anchor.getMonth());
      const head = create("span", undefined, "agenda-month-cell-head");
      head.append(create("strong", date.getDate(), "agenda-month-day-number"));
      if (items.length) head.append(create("span", items.length, "agenda-day-count"));
      const markers = create("span", undefined, "agenda-month-markers");
      markers.setAttribute("aria-hidden", "true");
      for (const type of new Set(items.map((meeting) => meeting.type))) {
        markers.append(create("i", undefined, type === "field" ? "agenda-field" : ""));
      }
      const titles = create("span", undefined, "agenda-month-titles");
      titles.setAttribute("aria-hidden", "true");
      items.slice(0, 2).forEach((meeting) => titles.append(create("span", `${meeting.start} ${meeting.title}`,
        meeting.type === "field" ? "agenda-field" : "")));
      if (items.length > 2) titles.append(create("small", `+${items.length - 2} más`));
      button.append(head, markers, titles);
      grid.append(button);
    }

    const daily = create("div", undefined, "agenda-month-detail");
    const items = byDate.get(dateKey(anchor)) || [];
    const heading = create("div", undefined, "agenda-month-detail-heading");
    heading.append(create("h4", raiseFirst(formatDay.format(anchor))),
      create("span", meetingCount(items.length), "agenda-day-count"));
    daily.append(heading);
    appendList(daily, items);
    layout.append(grid, daily);
    content.append(layout);
  }

  function render() {
    const start = monday(anchor);
    const end = addDays(start, 6);
    const from = dateKey(start);
    const to = dateKey(end);
    const period = mode === "month" ? formatMonth.format(anchor)
      : mode === "day" ? formatDay.format(anchor)
      : formatShort.format(start) + " – " + formatShort.format(end);
    byId("agenda-period").textContent = raiseFirst(period);
    modes.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.agendaMode === mode)));
    content.replaceChildren();
    const meetings = filteredMeetings();
    const week = meetings.filter((meeting) => meeting.date >= from && meeting.date <= to);
    if (mode === "day") renderDay(meetings);
    if (mode === "week") renderWeek(week, start);
    if (mode === "month") renderMonth(meetings);
    if (mode === "list") appendList(content, week, true);
  }

  function move(direction) {
    if (mode === "month") {
      const first = new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1, 12);
      const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12).getDate();
      anchor = addDays(first, Math.min(anchor.getDate(), lastDay) - 1);
    } else {
      anchor = addDays(anchor, direction * (mode === "day" ? 1 : 7));
    }
    render();
  }

  function showChoices(container, items, chosen, query, updateCount) {
    updateCount();
    container.replaceChildren();
    const visible = items.filter((item) => normalize(item.name).includes(normalize(query)));
    visible.forEach((item) => {
      const label = create("label", undefined, "agenda-choice");
      const check = create("input");
      check.type = "checkbox";
      check.checked = chosen.has(item.id);
      check.addEventListener("change", () => {
        if (check.checked) chosen.add(item.id);
        else chosen.delete(item.id);
        updateCount();
      });
      const text = create("span", item.name);
      if (item.description) text.append(create("small", item.description));
      label.append(check, text);
      container.append(label);
    });
    if (!visible.length) container.append(create("p", "Sin coincidencias.", "agenda-empty"));
  }

  function unitChoices() {
    return units.map((name) => ({
      id: name,
      name,
      description: participantLabel(directory.filter((person) => person.memberships.has(name)).length) + " en el directorio",
    }));
  }

  function updateEditorCounts() {
    const grouped = collectParticipants([], selectedUnits);
    const total = collectParticipants(selectedPeople, selectedUnits);
    byId("agenda-people-count").textContent = participantLabel(selectedPeople.size);
    byId("agenda-units-count").textContent = participantLabel(grouped.size);
    byId("agenda-mobile-people-count").textContent = participantLabel(selectedPeople.size);
    byId("agenda-mobile-units-count").textContent =
      `${selectedUnits.size} ${selectedUnits.size === 1 ? "unidad" : "unidades"} · ${participantLabel(grouped.size)}`;
    byId("agenda-invite-total").textContent = participantLabel(total.size) + (total.size === 1 ? " invitado" : " invitados");
  }

  const showPeople = () => showChoices(
    byId("agenda-invite-people"), directory, selectedPeople, inviteSearch.value, updateEditorCounts,
  );
  const showUnits = () => showChoices(
    byId("agenda-invite-units"), unitChoices(), selectedUnits, unitSearch.value, updateEditorCounts,
  );

  function renderPicker() {
    const choosingUnits = pickerType === "units";
    showChoices(byId("agenda-picker-choices"), choosingUnits ? unitChoices() : directory,
      pickerDraft, pickerSearch.value, () => {
        const total = choosingUnits ? collectParticipants([], pickerDraft).size : pickerDraft.size;
        byId("agenda-picker-count").textContent = choosingUnits
          ? `${pickerDraft.size} ${pickerDraft.size === 1 ? "unidad" : "unidades"} · ${participantLabel(total)}`
          : participantLabel(total);
      });
  }

  function openPicker(type) {
    if (!mobile.matches) return;
    pickerType = type;
    const choosingUnits = type === "units";
    pickerDraft = new Set(choosingUnits ? selectedUnits : selectedPeople);
    pickerSearch.value = "";
    byId("agenda-picker-title").textContent = choosingUnits ? "Invitar departamentos" : "Invitar funcionarios";
    byId("agenda-picker-label").textContent = choosingUnits ? "Buscar departamento o entidad" : "Buscar por nombre";
    byId("agenda-picker-hint").textContent = choosingUnits
      ? "Se incorporarán todos los funcionarios de las unidades seleccionadas."
      : "Selecciona a las personas que asistirán a la reunión.";
    byId("agenda-picker-confirm").textContent = "Confirmar selección";
    renderPicker();
    picker.showModal();
  }

  function openEditor(meeting) {
    readDirectory();
    form.reset();
    form.querySelectorAll(".agenda-invites").forEach((section) => { section.open = false; });
    error.hidden = true;
    editingId = meeting?.id || null;
    selectedPeople = new Set(meeting?.directPeople ?? meeting?.people);
    selectedUnits = new Set(meeting ? legacyUnits(meeting) : []);
    fields.date.value = meeting?.date || dateKey(anchor);
    fields.type.value = meeting?.type || "internal";
    for (const key of ["title", "start", "end", "place", "notes"]) fields[key].value = meeting?.[key] || "";
    inviteSearch.value = "";
    unitSearch.value = "";
    byId("agenda-editor-title").textContent = meeting ? "Editar reunión" : "Agendar reunión";
    byId("agenda-save").textContent = meeting ? "Guardar cambios" : "Guardar agenda";
    showPeople();
    showUnits();
    dialog.showModal();
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = false;
  }

  form.addEventListener("input", () => {
    error.hidden = true;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    values.title = values.title.trim();
    values.place = values.place.trim();
    if (!values.title || !values.place) {
      showError("Ingresa un tema y un lugar para la reunión.");
      return;
    }
    if (values.end <= values.start) {
      showError("La hora de término debe ser posterior a la hora de inicio.");
      fields.end.focus();
      return;
    }

    const meetings = loadMeetings();
    const existing = meetings.findIndex((meeting) => meeting.id === editingId);
    if (editingId && existing < 0) {
      showError("La reunión ya no está disponible. Cierra el formulario y vuelve a cargar la agenda.");
      return;
    }
    const people = collectParticipants(selectedPeople, selectedUnits);
    const snapshots = new Map((meetings[existing]?.participants || []).map((person) => [person.id, person]));
    directory.forEach(({id, name, description}) => snapshots.set(id, {id, name, description}));
    const meeting = {
      ...values, id: editingId || createId(),
      directPeople: [...selectedPeople], people: [...people], units: [...selectedUnits],
      participants: [...people].map((id) => snapshots.get(id)).filter(Boolean),
    };
    if (existing < 0) meetings.push(meeting);
    else meetings[existing] = meeting;
    try {
      localStorage.setItem(storageKey, JSON.stringify(meetings));
    } catch {
      showError("La reunión no pudo guardarse en este navegador.");
      return;
    }

    anchor = fromKey(meeting.date);
    dialog.close();
    render();
    [...content.querySelectorAll("[data-meeting]")]
      .find((button) => button.dataset.meeting === meeting.id)?.focus({preventScroll: true});
  });

  content.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.date) {
      anchor = fromKey(button.dataset.date);
      render();
      content.querySelector(`[data-date="${button.dataset.date}"]`)?.focus({preventScroll: true});
    }
    if (button.dataset.meeting) {
      const meeting = loadMeetings().find(({id}) => id === button.dataset.meeting);
      if (meeting) openEditor(meeting);
    }
  });

  modes.forEach((button) => button.addEventListener("click", () => {
    mode = button.dataset.agendaMode;
    render();
  }));
  byId("agenda-prev").addEventListener("click", () => move(-1));
  byId("agenda-next").addEventListener("click", () => move(1));
  byId("agenda-today").addEventListener("click", () => {
    anchor = new Date();
    render();
  });
  meetingSearch.addEventListener("input", render);
  personSearch.addEventListener("input", () => {
    personFilter.value = "";
    refreshPeopleFilter();
    render();
  });
  personFilter.addEventListener("change", render);
  unitFilter.addEventListener("change", render);
  byId("agenda-new").addEventListener("click", () => openEditor());
  view.querySelectorAll("[data-agenda-cancel]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });
  view.querySelectorAll("[data-agenda-picker]").forEach((button) => {
    button.addEventListener("click", () => openPicker(button.dataset.agendaPicker));
  });
  pickerSearch.addEventListener("input", renderPicker);
  byId("agenda-picker-cancel").addEventListener("click", () => picker.close());
  byId("agenda-picker-back").addEventListener("click", () => picker.close());
  byId("agenda-picker-confirm").addEventListener("click", () => {
    if (pickerType === "units") selectedUnits = pickerDraft;
    else selectedPeople = pickerDraft;
    showPeople();
    showUnits();
    picker.close();
  });
  mobile.addEventListener("change", () => {
    if (!mobile.matches && picker.open) picker.close();
  });
  inviteSearch.addEventListener("input", showPeople);
  unitSearch.addEventListener("input", showUnits);
  document.querySelector('.nav-link[data-view="agenda"]').addEventListener("click", () => {
    refreshFilters();
    render();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey && view.classList.contains("active")) render();
  });
})();

const DEFAULT_STAFF = [
  "Danne",
  "Pirre",
  "Robban",
  "Micke",
  "Henrik",
  "Kalle",
  "Lasse",
  "Rickard",
  "David",
  "Christoffer",
  "Gotten",
  "Jonny",
  "Emelie",
  "Patrik",
  "Jim",
  "Jens",
  "Jimmie",
  "Tobbe",
  "Övrig personal 1",
  "Övrig personal 2",
];

const DEFAULT_GROUPS = {
  Delägare: "#073987",
  Plattsättare: "#ef4058",
  Mattläggare: "#0f8b8d",
  Golvläggare: "#f59e0b",
  Snickare: "#7c3aed",
};

const SAMPLE_ENTRIES = {
  "2025|Pirre|2025-01-20": "skägget",
  "2025|Pirre|2025-01-21": "skägget",
  "2025|Pirre|2025-01-22": "skägget",
  "2025|Pirre|2025-01-23": "skägget",
  "2025|Pirre|2025-01-24": "skägget",
  "2025|Henrik|2025-01-20": "Mosippevägen",
  "2025|Henrik|2025-01-21": "Mosippevägen",
  "2025|Henrik|2025-01-22": "Mosippevägen",
  "2025|Henrik|2025-01-23": "Mosippevägen",
  "2025|Henrik|2025-01-24": "Mosippevägen",
  "2025|Lasse|2025-01-20": "Rosendalsskolan",
  "2025|Lasse|2025-01-21": "Rosendalsskolan",
  "2025|Lasse|2025-01-22": "Rosendalsskolan",
  "2025|Lasse|2025-01-23": "Rosendalsskolan",
  "2025|Lasse|2025-01-24": "Rosendalsskolan",
  "2025|Jens|2025-01-20": "sjukskriven",
  "2025|Jens|2025-01-21": "sjukskriven",
  "2025|Danne|2025-07-14": "semester",
  "2025|Danne|2025-07-15": "semester",
  "2025|Danne|2025-07-16": "semester",
  "2025|Danne|2025-07-17": "semester",
  "2025|Danne|2025-07-18": "semester",
};

const state = {
  year: String(new Date().getFullYear()),
  years: [2025, 2026, 2027],
  holidayYears: [2025, 2026, 2027],
  weekIndex: 0,
  groupFilter: "Alla grupper",
  role: "editor",
  view: "planner",
  adminTab: "years",
  groups: { ...DEFAULT_GROUPS },
  staff: DEFAULT_STAFF.map((name, index) => ({
    id: crypto.randomUUID(),
    name,
    visible: true,
    role: index < 2 ? "Delägare" : "Plattsättare",
  })),
  entries: {},
  activeCell: null,
};

const els = {
  role: document.querySelector("#roleSelect"),
  plannerToolbar: document.querySelector("#plannerToolbar"),
  year: document.querySelector("#yearSelect"),
  week: document.querySelector("#weekSelect"),
  groupSort: document.querySelector("#groupSortSelect"),
  today: document.querySelector("#todayButton"),
  plannerView: document.querySelector("#plannerViewButton"),
  adminView: document.querySelector("#adminViewButton"),
  plannerFrame: document.querySelector(".planner-frame"),
  adminPanel: document.querySelector("#adminPanel"),
  adminYearsTab: document.querySelector("#adminYearsTab"),
  adminUsersTab: document.querySelector("#adminUsersTab"),
  adminGroupsTab: document.querySelector("#adminGroupsTab"),
  adminYearsPage: document.querySelector("#adminYearsPage"),
  adminUsersPage: document.querySelector("#adminUsersPage"),
  adminGroupsPage: document.querySelector("#adminGroupsPage"),
  addStaffForm: document.querySelector("#addStaffForm"),
  newStaffName: document.querySelector("#newStaffName"),
  staffList: document.querySelector("#staffList"),
  addGroupForm: document.querySelector("#addGroupForm"),
  newGroupName: document.querySelector("#newGroupName"),
  newGroupColor: document.querySelector("#newGroupColor"),
  groupList: document.querySelector("#groupList"),
  addYearForm: document.querySelector("#addYearForm"),
  newYearInput: document.querySelector("#newYearInput"),
  yearList: document.querySelector("#yearList"),
  grid: document.querySelector("#plannerGrid"),
  dialog: document.querySelector("#cellDialog"),
  dialogDate: document.querySelector("#dialogDate"),
  dialogPerson: document.querySelector("#dialogPerson"),
  cellText: document.querySelector("#cellText"),
  clearCell: document.querySelector("#clearCellButton"),
};

function loadState() {
  const saved = JSON.parse(localStorage.getItem("tidsplanering-app") || "{}");
  state.groups = saved.groups && typeof saved.groups === "object" ? { ...DEFAULT_GROUPS, ...saved.groups } : { ...DEFAULT_GROUPS };
  if (Array.isArray(saved.staff)) {
    state.staff = saved.staff.map((person, index) => ({
      id: person.id || crypto.randomUUID(),
      name: person.name,
      visible: person.visible !== false,
      role: person.role || roleFromLegacyColor(person.color) || (index < 2 ? "Delägare" : "Plattsättare"),
    }));
  } else if (Array.isArray(saved.people)) {
    state.staff = saved.people.map((name, index) => ({
      id: crypto.randomUUID(),
      name,
      visible: true,
      role: index < 2 ? "Delägare" : "Plattsättare",
    }));
  }
  state.entries = { ...SAMPLE_ENTRIES, ...(saved.entries || {}) };
  state.years = Array.isArray(saved.years) && saved.years.length ? saved.years.map(Number).sort((a, b) => a - b) : state.years;
  state.holidayYears = Array.isArray(saved.holidayYears) ? saved.holidayYears.map(Number) : state.years;
  state.role = saved.role || "editor";
  state.year = saved.year || state.year;
  if (!state.years.includes(Number(state.year))) state.years.push(Number(state.year));
  state.years = [...new Set(state.years)].sort((a, b) => a - b);
  state.weekIndex = saved.weekIndex || 0;
  state.groupFilter = saved.groupFilter || "Alla grupper";
  state.view = saved.view || "planner";
  state.adminTab = saved.adminTab || "years";
}

function saveState() {
  localStorage.setItem(
    "tidsplanering-app",
    JSON.stringify({
      staff: state.staff,
      groups: state.groups,
      entries: state.entries,
      years: state.years,
      holidayYears: state.holidayYears,
      role: state.role,
      year: state.year,
      weekIndex: state.weekIndex,
      groupFilter: state.groupFilter,
      view: state.view,
      adminTab: state.adminTab,
    }),
  );
}

function toIso(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getIsoWeek(date) {
  const check = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  check.setUTCDate(check.getUTCDate() + 4 - (check.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(check.getUTCFullYear(), 0, 1));
  return Math.ceil(((check - yearStart) / 86400000 + 1) / 7);
}

function getWeekdayName(date) {
  return ["Söndag", "Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag"][date.getDay()];
}

function getYearDays(year) {
  const days = [];
  for (let day = new Date(Number(year), 0, 1); day.getFullYear() === Number(year); day = addDays(day, 1)) {
    if (day.getDay() !== 0 && day.getDay() !== 6) {
      days.push(new Date(day));
    }
  }
  return days;
}

function getWeekGroups(days) {
  const groups = [];
  days.forEach((day, index) => {
    const label = `vecka ${getIsoWeek(day)}`;
    const last = groups[groups.length - 1];
    if (!last || last.label !== label) {
      groups.push({ label, start: index, span: 1, iso: toIso(day) });
    } else {
      last.span += 1;
    }
  });
  return groups;
}

function getMonthGroups(days) {
  const groups = [];
  days.forEach((day, index) => {
    const label = day.toLocaleDateString("sv-SE", { month: "long" });
    const last = groups[groups.length - 1];
    if (!last || last.label !== label) {
      groups.push({ label, start: index, span: 1 });
    } else {
      last.span += 1;
    }
  });
  return groups;
}

function roleFromLegacyColor(color) {
  if (!color) return "";
  const match = Object.entries(DEFAULT_GROUPS).find(([, roleColor]) => roleColor.toLowerCase() === color.toLowerCase());
  return match?.[0] || "";
}

function staffColor(person) {
  return state.groups[person.role] || Object.values(state.groups)[0] || "#073987";
}

function getEasterDate(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function getSwedishHolidays(year) {
  const easter = getEasterDate(year);
  const midsummerEve = Array.from({ length: 7 }, (_, index) => new Date(year, 5, 19 + index)).find((date) => date.getDay() === 5);
  return {
    [`${year}-01-01`]: "Röd dag, Nyårsdagen",
    [`${year}-01-06`]: "Röd dag, Trettondedag jul",
    [toIso(addDays(easter, -2))]: "Röd dag, Långfredagen",
    [toIso(addDays(easter, 1))]: "Röd dag, Annandag påsk",
    [`${year}-05-01`]: "Röd dag, Första maj",
    [toIso(addDays(easter, 39))]: "Röd dag, Kristi himmelsfärdsdag",
    [`${year}-06-06`]: "Röd dag, Sveriges nationaldag",
    [toIso(midsummerEve)]: "Ledig, Midsommarafton",
    [`${year}-12-24`]: "Ledig, Julafton",
    [`${year}-12-25`]: "Röd dag, Juldagen",
    [`${year}-12-26`]: "Röd dag, Annandag jul",
    [`${year}-12-31`]: "Ledig, Nyårsafton",
  };
}

function entryKey(person, iso) {
  return `${state.year}|${person}|${iso}`;
}

function holidayText(iso) {
  const year = Number(state.year);
  if (!state.holidayYears.includes(year)) return "";
  return getSwedishHolidays(year)[iso] || "";
}

function canEdit() {
  return state.role === "editor" || state.role === "admin";
}

function isAdmin() {
  return state.role === "admin";
}

function visibleStaff() {
  let people = state.staff.filter((person) => person.visible);
  if (state.groupFilter !== "Alla grupper") {
    people = people.filter((person) => person.role === state.groupFilter);
  }
  return people;
}

function populateControls() {
  els.role.value = state.role;
  els.year.innerHTML = state.years.map((year) => `<option value="${year}">${year}</option>`).join("");
  els.year.value = state.year;

  const days = getYearDays(state.year);
  const weeks = getWeekGroups(days);
  if (state.weekIndex >= weeks.length) state.weekIndex = weeks.length - 1;
  els.week.innerHTML = weeks.map((week, index) => `<option value="${index}">${week.label}</option>`).join("");
  els.week.value = String(Math.max(0, state.weekIndex));

  const groupOptions = ["Alla grupper", ...Object.keys(state.groups)];
  els.groupSort.innerHTML = groupOptions.map((group) => `<option value="${group}">${group}</option>`).join("");
  if (!groupOptions.includes(state.groupFilter)) state.groupFilter = "Alla grupper";
  els.groupSort.value = state.groupFilter;

  els.adminView.hidden = !isAdmin();
  if (!isAdmin() && state.view === "admin") state.view = "planner";
  els.plannerView.classList.toggle("active", state.view === "planner");
  els.adminView.classList.toggle("active", state.view === "admin");
  els.plannerToolbar.hidden = state.view !== "planner";
  els.plannerFrame.hidden = state.view !== "planner";
  els.adminPanel.hidden = state.view !== "admin";
  els.adminYearsTab.classList.toggle("active", state.adminTab === "years");
  els.adminUsersTab.classList.toggle("active", state.adminTab === "users");
  els.adminGroupsTab.classList.toggle("active", state.adminTab === "groups");
  els.adminYearsPage.hidden = state.adminTab !== "years";
  els.adminUsersPage.hidden = state.adminTab !== "users";
  els.adminGroupsPage.hidden = state.adminTab !== "groups";
  document.body.classList.toggle("reader-mode", !canEdit());
  document.body.classList.toggle("admin-mode", isAdmin());
  document.body.classList.toggle("admin-view", state.view === "admin");
}

function cellValue(person, iso) {
  return state.entries[entryKey(person, iso)] || holidayText(iso);
}

function renderGrid() {
  populateControls();
  if (state.view !== "planner") return;

  const days = getYearDays(state.year);
  const weeks = getWeekGroups(days);
  const months = getMonthGroups(days);
  const dayWeekIndexes = days.map((_, dayIndex) => weeks.findIndex((week) => dayIndex >= week.start && dayIndex < week.start + week.span));
  const todayIso = toIso(new Date());
  const rows = visibleStaff();

  els.grid.style.gridTemplateColumns = ["190px", ...days.map(() => "minmax(116px, 128px)")].join(" ");
  els.grid.innerHTML = "";

  appendCell("person-head month-head", "Personal", { row: "1 / span 4", column: "1" });
  months.forEach((month) => {
    appendCell("month-head", month.label, {
      row: "1",
      column: `${month.start + 2} / span ${month.span}`,
    });
  });
  weeks.forEach((week, weekIndex) => {
    appendCell(`week-head week-tone-${weekIndex % 2}`, week.label, {
      row: "2",
      column: `${week.start + 2} / span ${week.span}`,
      dataset: { weekIndex },
    });
  });
  days.forEach((date, index) => {
    const iso = toIso(date);
    appendCell(`day-head week-tone-${dayWeekIndexes[index] % 2} day-tone-${index % 2} ${holidayText(iso) ? "holiday-head" : ""} ${iso === todayIso ? "today-head" : ""}`, getWeekdayName(date).slice(0, 3), {
      row: "3",
      column: String(index + 2),
      dataset: { dateIndex: index, iso },
    });
  });
  days.forEach((date, index) => {
    const iso = toIso(date);
    appendCell(`date-head week-tone-${dayWeekIndexes[index] % 2} day-tone-${index % 2} ${holidayText(iso) ? "holiday-head" : ""} ${iso === todayIso ? "today-head" : ""}`, date.toLocaleDateString("sv-SE", { day: "2-digit", month: "short" }), {
      row: "4",
      column: String(index + 2),
      dataset: { dateIndex: index, iso },
    });
  });

  rows.forEach((person, rowIndex) => {
    const gridRow = rowIndex + 5;
    const nameCell = appendCell("person-name", person.name, { row: String(gridRow), column: "1" });
    nameCell.style.setProperty("--person-color", staffColor(person));
    nameCell.style.borderLeft = `8px solid ${staffColor(person)}`;
    days.forEach((date, dayIndex) => {
      const iso = toIso(date);
      const explicit = state.entries[entryKey(person.name, iso)] || "";
      const holiday = holidayText(iso);
      const text = explicit || holiday;
      const classNames = [
        "assignment",
        `week-tone-${dayWeekIndexes[dayIndex] % 2}`,
        `day-tone-${dayIndex % 2}`,
        text ? "filled" : "empty",
        holiday ? "holiday" : "",
        iso === todayIso ? "today-cell" : "",
        canEdit() ? "" : "readonly",
      ].join(" ");
      const cell = appendCell(classNames, text, {
        row: String(gridRow),
        column: String(dayIndex + 2),
      });
      cell.style.setProperty("--person-color", staffColor(person));
      cell.dataset.person = person.name;
      cell.dataset.iso = iso;
      cell.dataset.dateIndex = String(dayIndex);
      cell.tabIndex = 0;
      cell.addEventListener("click", () => openCell(person.name, iso));
      cell.addEventListener("keydown", (event) => {
        if (event.key === "Enter") openCell(person.name, iso);
      });
    });
  });

}

function renderAdmin() {
  populateControls();
  if (state.view !== "admin") return;

  els.staffList.innerHTML = "";
  els.yearList.innerHTML = "";
  els.groupList.innerHTML = "";
  state.years.forEach((year) => {
    const row = document.createElement("article");
    row.className = "year-row";
    const label = document.createElement("strong");
    label.textContent = String(year);
    const status = document.createElement("span");
    status.textContent = state.holidayYears.includes(year) ? "Röda dagar visas" : "Röda dagar dolda";
    const holidayLabel = document.createElement("label");
    holidayLabel.className = "inline-check";
    const holidayCheckbox = document.createElement("input");
    holidayCheckbox.type = "checkbox";
    holidayCheckbox.checked = state.holidayYears.includes(year);
    holidayCheckbox.addEventListener("change", () => setHolidayVisibility(year, holidayCheckbox.checked));
    holidayLabel.append(holidayCheckbox, "Visa röda dagar");
    const selectButton = document.createElement("button");
    selectButton.className = String(year) === state.year ? "primary-button" : "ghost-button";
    selectButton.type = "button";
    selectButton.textContent = String(year) === state.year ? "Valt år" : "Välj";
    selectButton.addEventListener("click", () => {
      state.year = String(year);
      state.weekIndex = 0;
      saveState();
      renderAdmin();
    });
    const deleteButton = document.createElement("button");
    deleteButton.className = "ghost-button danger-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Ta bort";
    deleteButton.disabled = state.years.length <= 1;
    deleteButton.addEventListener("click", () => deleteYear(year));
    row.append(label, status, holidayLabel, selectButton, deleteButton);
    els.yearList.append(row);
  });

  state.staff.forEach((person, index) => {
    const row = document.createElement("article");
    row.className = "staff-row";
    row.dataset.id = person.id;
    row.style.setProperty("--person-color", staffColor(person));

    const moveGroup = document.createElement("div");
    moveGroup.className = "move-group";
    const upButton = document.createElement("button");
    upButton.className = "icon-button compact";
    upButton.type = "button";
    upButton.textContent = "↑";
    upButton.title = "Flytta upp";
    upButton.disabled = index === 0;
    upButton.addEventListener("click", () => moveStaff(person.id, -1));
    const downButton = document.createElement("button");
    downButton.className = "icon-button compact";
    downButton.type = "button";
    downButton.textContent = "↓";
    downButton.title = "Flytta ner";
    downButton.disabled = index === state.staff.length - 1;
    downButton.addEventListener("click", () => moveStaff(person.id, 1));
    moveGroup.append(upButton, downButton);

    const visibleLabel = document.createElement("label");
    visibleLabel.className = "staff-visible";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = person.visible;
    checkbox.addEventListener("change", () => {
      person.visible = checkbox.checked;
      saveState();
      renderAdmin();
    });
    visibleLabel.append(checkbox, "Syns i schema");

    const nameInput = document.createElement("input");
    nameInput.value = person.name;
    nameInput.setAttribute("aria-label", `Namn för ${person.name}`);
    nameInput.addEventListener("change", () => renameStaff(person.id, nameInput.value));

    const roleSelect = document.createElement("select");
    roleSelect.className = "staff-role";
    roleSelect.setAttribute("aria-label", `Yrkesgrupp för ${person.name}`);
    roleSelect.innerHTML = Object.keys(state.groups).map((role) => `<option value="${role}">${role}</option>`).join("");
    if (!state.groups[person.role]) person.role = Object.keys(state.groups)[0];
    roleSelect.value = person.role;
    roleSelect.addEventListener("change", () => {
      person.role = roleSelect.value;
      saveState();
      renderAdmin();
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "ghost-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Ta bort";
    deleteButton.addEventListener("click", () => deleteStaff(person.id));

    row.append(moveGroup, visibleLabel, roleSelect, nameInput, deleteButton);
    els.staffList.append(row);
  });

  Object.entries(state.groups).forEach(([groupName, color]) => {
    const row = document.createElement("article");
    row.className = "group-row";
    row.style.setProperty("--person-color", color);

    const colorInput = document.createElement("input");
    colorInput.className = "group-color";
    colorInput.type = "color";
    colorInput.value = color;
    colorInput.setAttribute("aria-label", `Färg för ${groupName}`);
    colorInput.addEventListener("input", () => updateGroupColor(groupName, colorInput.value));

    const nameInput = document.createElement("input");
    nameInput.value = groupName;
    nameInput.setAttribute("aria-label", `Namn för gruppen ${groupName}`);
    nameInput.addEventListener("change", () => renameGroup(groupName, nameInput.value));

    const count = document.createElement("span");
    count.className = "group-count";
    count.textContent = `${state.staff.filter((person) => person.role === groupName).length} personer`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "ghost-button danger-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Ta bort";
    deleteButton.disabled = Object.keys(state.groups).length <= 1;
    deleteButton.addEventListener("click", () => deleteGroup(groupName));

    row.append(colorInput, nameInput, count, deleteButton);
    els.groupList.append(row);
  });
}

function appendCell(className, text, placement) {
  const cell = document.createElement("div");
  cell.className = `grid-cell ${className}`;
  cell.style.gridRow = placement.row;
  cell.style.gridColumn = placement.column;
  if (placement.dataset) {
    Object.entries(placement.dataset).forEach(([key, value]) => {
      cell.dataset[key] = value;
    });
  }
  const span = document.createElement("span");
  span.className = "cell-text";
  span.textContent = text;
  cell.append(span);
  els.grid.append(cell);
  return cell;
}

function openCell(person, iso) {
  if (!canEdit()) return;
  state.activeCell = { person, iso };
  els.dialogPerson.textContent = person;
  els.dialogDate.textContent = new Date(`${iso}T12:00:00`).toLocaleDateString("sv-SE", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  els.cellText.value = state.entries[entryKey(person, iso)] || holidayText(iso);
  els.dialog.showModal();
}

function saveActiveCell() {
  if (!state.activeCell) return;
  const key = entryKey(state.activeCell.person, state.activeCell.iso);
  const value = els.cellText.value.trim();
  if (value) {
    state.entries[key] = value;
  } else {
    delete state.entries[key];
  }
  saveState();
  renderGrid();
}

function scrollToWeek(weekIndex) {
  const weekHead = els.grid.querySelector(`[data-week-index="${weekIndex}"]`);
  if (!weekHead) return;
  const left = Math.max(0, weekHead.offsetLeft - 190);
  els.plannerFrame.scrollTo({ left, behavior: "smooth" });
}

function scrollToDate(iso) {
  const dateHead = els.grid.querySelector(`.date-head[data-iso="${iso}"]`);
  if (!dateHead) return;
  const left = Math.max(0, dateHead.offsetLeft - 260);
  els.plannerFrame.scrollTo({ left, behavior: "smooth" });
}

function jumpToToday() {
  state.year = String(new Date().getFullYear());
  if (!state.years.includes(Number(state.year))) {
    state.years.push(Number(state.year));
    state.years.sort((a, b) => a - b);
  }
  const todayIso = toIso(new Date());
  const weekIndex = getWeekGroups(getYearDays(state.year)).findIndex((week) => {
    const start = new Date(`${week.iso}T12:00:00`);
    const end = addDays(start, 6);
    return todayIso >= toIso(start) && todayIso <= toIso(end);
  });
  state.weekIndex = Math.max(0, weekIndex);
  state.view = "planner";
  saveState();
  renderGrid();
  requestAnimationFrame(() => scrollToDate(todayIso));
}

function addStaff(name) {
  const cleanName = name.trim();
  if (!cleanName || state.staff.some((person) => person.name.toLowerCase() === cleanName.toLowerCase())) return;
  state.staff.push({
    id: crypto.randomUUID(),
    name: cleanName,
    visible: true,
    role: Object.keys(state.groups)[0],
  });
  saveState();
  renderAdmin();
}

function addGroup(name, color) {
  const cleanName = name.trim();
  if (!cleanName || state.groups[cleanName]) return;
  state.groups[cleanName] = color || "#073987";
  saveState();
  renderAdmin();
  renderGrid();
}

function updateGroupColor(groupName, color) {
  state.groups[groupName] = color;
  saveState();
  renderAdmin();
  renderGrid();
}

function renameGroup(oldName, nextName) {
  const cleanName = nextName.trim();
  if (!cleanName || cleanName === oldName || state.groups[cleanName]) {
    renderAdmin();
    return;
  }
  const entries = Object.entries(state.groups);
  state.groups = Object.fromEntries(entries.map(([name, color]) => [name === oldName ? cleanName : name, color]));
  state.staff.forEach((person) => {
    if (person.role === oldName) person.role = cleanName;
  });
  if (state.groupFilter === oldName) state.groupFilter = cleanName;
  saveState();
  renderAdmin();
  renderGrid();
}

function deleteGroup(groupName) {
  const groupNames = Object.keys(state.groups);
  if (groupNames.length <= 1) return;
  if (!confirm(`Ta bort gruppen ${groupName}? Användare i gruppen flyttas till en annan grupp.`)) return;
  const fallback = groupNames.find((name) => name !== groupName);
  delete state.groups[groupName];
  state.staff.forEach((person) => {
    if (person.role === groupName) person.role = fallback;
  });
  if (state.groupFilter === groupName) state.groupFilter = "Alla grupper";
  saveState();
  renderAdmin();
  renderGrid();
}

function addYear(yearValue) {
  const year = Number(yearValue);
  if (!Number.isInteger(year) || year < 2025 || year > 2100 || state.years.includes(year)) return;
  state.years.push(year);
  state.years.sort((a, b) => a - b);
  if (!state.holidayYears.includes(year)) state.holidayYears.push(year);
  state.year = String(year);
  state.weekIndex = 0;
  saveState();
  renderAdmin();
}

function deleteYear(year) {
  if (state.years.length <= 1) return;
  if (!confirm(`Ta bort ${year}? Planering som finns sparad på året tas också bort.`)) return;
  state.years = state.years.filter((item) => item !== year);
  state.holidayYears = state.holidayYears.filter((item) => item !== year);
  Object.keys(state.entries).forEach((key) => {
    const [entryYear] = key.split("|");
    if (Number(entryYear) === year) delete state.entries[key];
  });
  if (Number(state.year) === year) {
    state.year = String(state.years[0]);
    state.weekIndex = 0;
  }
  saveState();
  renderAdmin();
}

function setHolidayVisibility(year, visible) {
  if (visible && !state.holidayYears.includes(year)) state.holidayYears.push(year);
  if (!visible) state.holidayYears = state.holidayYears.filter((item) => item !== year);
  saveState();
  renderAdmin();
}

function moveStaff(id, direction) {
  const index = state.staff.findIndex((person) => person.id === id);
  const nextIndex = index + direction;
  if (index < 0 || nextIndex < 0 || nextIndex >= state.staff.length) return;
  const [person] = state.staff.splice(index, 1);
  state.staff.splice(nextIndex, 0, person);
  saveState();
  renderAdmin();
}

function renameStaff(id, nextName) {
  const person = state.staff.find((item) => item.id === id);
  const cleanName = nextName.trim();
  if (!person || !cleanName) {
    renderAdmin();
    return;
  }
  if (state.staff.some((item) => item.id !== id && item.name.toLowerCase() === cleanName.toLowerCase())) {
    renderAdmin();
    return;
  }
  const oldName = person.name;
  person.name = cleanName;
  Object.keys(state.entries).forEach((key) => {
    const [year, name, iso] = key.split("|");
    if (name === oldName) {
      state.entries[`${year}|${cleanName}|${iso}`] = state.entries[key];
      delete state.entries[key];
    }
  });
  saveState();
  renderAdmin();
}

function deleteStaff(id) {
  const person = state.staff.find((item) => item.id === id);
  if (!person) return;
  if (!confirm(`Ta bort ${person.name} från personalistan? Personens planering sparas inte i schemat efter borttagning.`)) return;
  state.staff = state.staff.filter((item) => item.id !== id);
  Object.keys(state.entries).forEach((key) => {
    const [, name] = key.split("|");
    if (name === person.name) delete state.entries[key];
  });
  saveState();
  renderAdmin();
}

function showView(view) {
  state.view = view === "admin" && !isAdmin() ? "planner" : view;
  saveState();
  renderGrid();
  renderAdmin();
}

function showAdminTab(tab) {
  state.adminTab = tab;
  saveState();
  renderAdmin();
}

function bindEvents() {
  els.role.addEventListener("change", () => {
    state.role = els.role.value;
    saveState();
    renderGrid();
    renderAdmin();
  });
  els.plannerView.addEventListener("click", () => showView("planner"));
  els.adminView.addEventListener("click", () => showView("admin"));
  els.adminYearsTab.addEventListener("click", () => showAdminTab("years"));
  els.adminUsersTab.addEventListener("click", () => showAdminTab("users"));
  els.adminGroupsTab.addEventListener("click", () => showAdminTab("groups"));
  els.year.addEventListener("change", () => {
    state.year = els.year.value;
    state.weekIndex = 0;
    saveState();
    renderGrid();
    requestAnimationFrame(() => els.plannerFrame.scrollTo({ left: 0 }));
  });
  els.week.addEventListener("change", () => {
    state.weekIndex = Number(els.week.value);
    state.view = "planner";
    saveState();
    renderGrid();
    requestAnimationFrame(() => scrollToWeek(state.weekIndex));
  });
  els.groupSort.addEventListener("change", () => {
    state.groupFilter = els.groupSort.value;
    saveState();
    renderGrid();
  });
  els.today.addEventListener("click", jumpToToday);
  els.addStaffForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addStaff(els.newStaffName.value);
    els.newStaffName.value = "";
  });
  els.addYearForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addYear(els.newYearInput.value);
    els.newYearInput.value = "";
  });
  els.addGroupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addGroup(els.newGroupName.value, els.newGroupColor.value);
    els.newGroupName.value = "";
  });
  els.dialog.addEventListener("close", () => {
    if (els.dialog.returnValue === "save") saveActiveCell();
  });
  els.clearCell.addEventListener("click", () => {
    els.cellText.value = "";
    saveActiveCell();
    els.dialog.close();
  });
}

loadState();
bindEvents();
renderGrid();
renderAdmin();

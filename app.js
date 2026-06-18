const STORAGE_KEY = "exit-caff-menu-v1";
const DEMO_PINS = {
  owner: "1234",
  developer: "2468"
};

const fallbackImages = {
  section: "assets/storefront.png",
  item: "assets/coffee.png"
};

const starterData = {
  sections: [
    { id: crypto.randomUUID(), name: "Hot Drinks", image: "assets/coffee.png" },
    { id: crypto.randomUUID(), name: "Cold Drinks", image: "assets/storefront.png" },
    { id: crypto.randomUUID(), name: "Food", image: "assets/logo.png" }
  ],
  items: []
};

starterData.items = [
  {
    id: crypto.randomUUID(),
    sectionId: starterData.sections[0].id,
    name: "Signature Exit Cappuccino",
    price: 120,
    time: 7,
    image: "assets/coffee.png",
    info: "A warm espresso base finished with silky milk foam and cafe-style latte art."
  },
  {
    id: crypto.randomUUID(),
    sectionId: starterData.sections[0].id,
    name: "Classic Latte",
    price: 130,
    time: 8,
    image: "assets/coffee.png",
    info: "Balanced espresso and steamed milk for a smooth, easy cup."
  },
  {
    id: crypto.randomUUID(),
    sectionId: starterData.sections[2].id,
    name: "Cafe Toast Plate",
    price: 160,
    time: 12,
    image: "assets/storefront.png",
    info: "A simple snack plate. Replace this sample with the cafe owner's real photo and ingredients."
  }
];

let data = loadData();
let activeSection = "all";
let activeSort = "featured";
let activeSortDirection = {
  price: "asc",
  time: "asc"
};
let currentRole = null;
let editingSectionId = null;
let editingItemId = null;

const qs = (selector) => document.querySelector(selector);
const qsa = (selector) => [...document.querySelectorAll(selector)];

const elements = {
  sectionStrip: qs("#sectionStrip"),
  menuGrid: qs("#menuGrid"),
  searchInput: qs("#searchInput"),
  activeTitle: qs("#activeTitle"),
  emptyState: qs("#emptyState"),
  todayCount: qs("#todayCount"),
  itemModal: qs("#itemModal"),
  itemDetails: qs("#itemDetails"),
  accessModal: qs("#accessModal"),
  loginPanel: qs("#loginPanel"),
  adminPanel: qs("#adminPanel"),
  loginForm: qs("#loginForm"),
  roleSelect: qs("#roleSelect"),
  pinInput: qs("#pinInput"),
  roleBadge: qs("#roleBadge"),
  sectionForm: qs("#sectionForm"),
  sectionFormTitle: qs("#sectionFormTitle"),
  sectionName: qs("#sectionName"),
  sectionImage: qs("#sectionImage"),
  sectionSubmit: qs("#sectionSubmit"),
  cancelSectionEdit: qs("#cancelSectionEdit"),
  sectionList: qs("#sectionList"),
  itemForm: qs("#itemForm"),
  itemFormTitle: qs("#itemFormTitle"),
  itemSection: qs("#itemSection"),
  itemImage: qs("#itemImage"),
  itemName: qs("#itemName"),
  itemPrice: qs("#itemPrice"),
  itemTime: qs("#itemTime"),
  itemInfo: qs("#itemInfo"),
  itemSubmit: qs("#itemSubmit"),
  cancelItemEdit: qs("#cancelItemEdit"),
  adminItemSearch: qs("#adminItemSearch"),
  itemList: qs("#itemList"),
  backendOutput: qs("#backendOutput")
};

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return structuredClone(starterData);
  }

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.sections) || !Array.isArray(parsed.items)) {
      throw new Error("Invalid menu format");
    }
    return parsed;
  } catch {
    return structuredClone(starterData);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function money(value) {
  return `₹${Number(value || 0).toFixed(0)}`;
}

function sectionName(id) {
  return data.sections.find((section) => section.id === id)?.name || "Unsectioned";
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getFilteredItems() {
  const term = elements.searchInput.value.trim().toLowerCase();
  let items = [...data.items];

  if (activeSection !== "all") {
    items = items.filter((item) => item.sectionId === activeSection);
  }

  if (term) {
    items = items.filter((item) => {
      const haystack = `${item.name} ${item.info || ""} ${sectionName(item.sectionId)}`.toLowerCase();
      return haystack.includes(term);
    });
  }

  if (activeSort === "price") {
    const direction = activeSortDirection.price === "asc" ? 1 : -1;
    items.sort((a, b) => (Number(a.price) - Number(b.price)) * direction);
  }

  if (activeSort === "time") {
    const direction = activeSortDirection.time === "asc" ? 1 : -1;
    items.sort((a, b) => (Number(a.time || 99) - Number(b.time || 99)) * direction);
  }

  return items;
}

function renderSortControls() {
  qsa(".chip").forEach((chip) => {
    const isActive = chip.dataset.sort === activeSort;
    const arrow = chip.querySelector(".sort-arrow");
    chip.classList.toggle("is-active", isActive);

    if (!arrow) return;
    if (!isActive || chip.dataset.sort === "featured") {
      arrow.textContent = "";
      chip.setAttribute("aria-label", chip.dataset.label);
      return;
    }

    const direction = activeSortDirection[chip.dataset.sort];
    arrow.textContent = direction === "asc" ? "↑" : "↓";
    chip.setAttribute("aria-label", `${chip.dataset.label} ${direction === "asc" ? "ascending" : "descending"}`);
  });
}

function renderSections() {
  const allButton = `
    <button class="section-card ${activeSection === "all" ? "is-active" : ""}" data-section="all" type="button">
      <img src="${fallbackImages.section}" alt="">
      <span>All Menu</span>
    </button>
  `;

  const cards = data.sections.map((section) => `
    <button class="section-card ${activeSection === section.id ? "is-active" : ""}" data-section="${section.id}" type="button">
      <img src="${escapeHtml(section.image || fallbackImages.section)}" alt="">
      <span>${escapeHtml(section.name)}</span>
    </button>
  `).join("");

  elements.sectionStrip.innerHTML = allButton + cards;

  qsa(".section-card").forEach((card) => {
    card.addEventListener("click", () => {
      activeSection = card.dataset.section;
      elements.activeTitle.textContent = activeSection === "all" ? "All Menu" : sectionName(activeSection);
      renderAll();
      qs("#menu").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function renderMenu() {
  const items = getFilteredItems();
  elements.todayCount.textContent = `${data.items.length} items ready`;
  elements.emptyState.hidden = items.length > 0;
  elements.menuGrid.innerHTML = items.map((item) => `
    <article class="menu-card" data-item="${item.id}" tabindex="0" role="button" aria-label="Open ${escapeHtml(item.name)} details">
      <img src="${escapeHtml(item.image || fallbackImages.item)}" alt="${escapeHtml(item.name)}">
      <div class="menu-card-body">
        <div class="meta-line">
          <span class="tag">${escapeHtml(sectionName(item.sectionId))}</span>
          <span>${item.time ? `${escapeHtml(item.time)} min` : "Ask staff"}</span>
        </div>
        <h3>${escapeHtml(item.name)}</h3>
        <div class="meta-line">
          <span class="price">${money(item.price)}</span>
          <span>Tap for details</span>
        </div>
      </div>
    </article>
  `).join("");

  qsa(".menu-card").forEach((card) => {
    const open = () => showItem(card.dataset.item);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });
}

function showItem(id) {
  const item = data.items.find((entry) => entry.id === id);
  if (!item) return;

  elements.itemDetails.innerHTML = `
    <div class="detail-grid">
      <img src="${escapeHtml(item.image || fallbackImages.item)}" alt="${escapeHtml(item.name)}">
      <div class="detail-copy">
        <p class="eyebrow">${escapeHtml(sectionName(item.sectionId))}</p>
        <h2>${escapeHtml(item.name)}</h2>
        <p class="lead">${escapeHtml(item.info || "Freshly prepared by Exit Caff. Ask the team for today's ingredient notes.")}</p>
        <p class="meta-line"><strong class="price">${money(item.price)}</strong><span>${item.time ? `${escapeHtml(item.time)} min preparation` : "Preparation time on request"}</span></p>
      </div>
    </div>
  `;
  elements.itemModal.showModal();
}

function renderAdmin() {
  const adminTerm = elements.adminItemSearch?.value.trim().toLowerCase() || "";
  const adminItems = data.items.filter((item) => {
    if (!adminTerm) return true;
    const haystack = `${item.name} ${sectionName(item.sectionId)} ${item.price} ${item.time || ""} ${item.info || ""}`.toLowerCase();
    return haystack.includes(adminTerm);
  });

  elements.itemSection.innerHTML = data.sections.map((section) => (
    `<option value="${section.id}">${escapeHtml(section.name)}</option>`
  )).join("");

  elements.sectionList.innerHTML = data.sections.map((section) => `
    <div class="list-row">
      <img src="${escapeHtml(section.image || fallbackImages.section)}" alt="">
      <div><strong>${escapeHtml(section.name)}</strong><br><span class="muted">${data.items.filter((item) => item.sectionId === section.id).length} items</span></div>
      <div class="row-actions">
        <button class="mini-button edit-button" data-edit-section="${section.id}" type="button">Edit</button>
        <button class="mini-button" data-delete-section="${section.id}" type="button">Delete</button>
      </div>
    </div>
  `).join("");

  elements.itemList.innerHTML = adminItems.map((item) => `
    <div class="list-row">
      <img src="${escapeHtml(item.image || fallbackImages.item)}" alt="">
      <div><strong>${escapeHtml(item.name)}</strong><br><span class="muted">${escapeHtml(sectionName(item.sectionId))} · ${money(item.price)}</span></div>
      <div class="row-actions">
        <button class="mini-button edit-button" data-edit-item="${item.id}" type="button">Edit</button>
        <button class="mini-button" data-delete-item="${item.id}" type="button">Delete</button>
      </div>
    </div>
  `).join("");

  if (!adminItems.length) {
    elements.itemList.innerHTML = `<div class="empty-state"><h3>No admin items found</h3><p>Try another menu search.</p></div>`;
  }

  qsa("[data-edit-section]").forEach((button) => {
    button.addEventListener("click", () => startSectionEdit(button.dataset.editSection));
  });

  qsa("[data-delete-section]").forEach((button) => {
    button.addEventListener("click", () => deleteSection(button.dataset.deleteSection));
  });

  qsa("[data-edit-item]").forEach((button) => {
    button.addEventListener("click", () => startItemEdit(button.dataset.editItem));
  });

  qsa("[data-delete-item]").forEach((button) => {
    button.addEventListener("click", () => deleteItem(button.dataset.deleteItem));
  });
}

function renderAll() {
  renderSections();
  renderMenu();
  renderAdmin();
  renderSortControls();
}

async function fileToDataUrl(input, fallback) {
  const file = input.files?.[0];
  if (!file) return fallback;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

async function handleSectionSubmit(event) {
  event.preventDefault();
  const name = elements.sectionName.value.trim();
  if (!name) return;

  if (editingSectionId) {
    const section = data.sections.find((entry) => entry.id === editingSectionId);
    if (!section) return;
    section.name = name;
    section.image = await fileToDataUrl(elements.sectionImage, section.image || fallbackImages.section);
    if (activeSection === section.id) {
      elements.activeTitle.textContent = section.name;
    }
  } else {
    const section = {
      id: crypto.randomUUID(),
      name,
      image: await fileToDataUrl(elements.sectionImage, fallbackImages.section)
    };
    data.sections.push(section);
    activeSection = section.id;
    elements.activeTitle.textContent = section.name;
  }

  saveData();
  resetSectionForm();
  renderAll();
}

async function handleItemSubmit(event) {
  event.preventDefault();

  if (editingItemId) {
    const item = data.items.find((entry) => entry.id === editingItemId);
    if (!item) return;
    item.sectionId = elements.itemSection.value;
    item.name = elements.itemName.value.trim();
    item.price = Number(elements.itemPrice.value);
    item.time = elements.itemTime.value ? Number(elements.itemTime.value) : "";
    item.image = await fileToDataUrl(elements.itemImage, item.image || fallbackImages.item);
    item.info = elements.itemInfo.value.trim();
  } else {
    const item = {
      id: crypto.randomUUID(),
      sectionId: elements.itemSection.value,
      name: elements.itemName.value.trim(),
      price: Number(elements.itemPrice.value),
      time: elements.itemTime.value ? Number(elements.itemTime.value) : "",
      image: await fileToDataUrl(elements.itemImage, fallbackImages.item),
      info: elements.itemInfo.value.trim()
    };
    data.items.unshift(item);
  }

  saveData();
  resetItemForm();
  renderAll();
}

function startSectionEdit(id) {
  const section = data.sections.find((entry) => entry.id === id);
  if (!section) return;
  editingSectionId = id;
  elements.sectionName.value = section.name;
  elements.sectionImage.value = "";
  elements.sectionFormTitle.textContent = "Edit section";
  elements.sectionSubmit.textContent = "Save Section";
  elements.cancelSectionEdit.hidden = false;
  elements.sectionName.focus();
}

function startItemEdit(id) {
  const item = data.items.find((entry) => entry.id === id);
  if (!item) return;
  editingItemId = id;
  elements.itemSection.value = item.sectionId;
  elements.itemName.value = item.name;
  elements.itemPrice.value = item.price;
  elements.itemTime.value = item.time || "";
  elements.itemInfo.value = item.info || "";
  elements.itemImage.value = "";
  elements.itemFormTitle.textContent = "Edit menu item";
  elements.itemSubmit.textContent = "Save Menu Item";
  elements.cancelItemEdit.hidden = false;
  elements.itemName.focus();
}

function resetSectionForm() {
  editingSectionId = null;
  elements.sectionForm.reset();
  elements.sectionFormTitle.textContent = "Create section";
  elements.sectionSubmit.textContent = "Create Section";
  elements.cancelSectionEdit.hidden = true;
}

function resetItemForm() {
  editingItemId = null;
  elements.itemForm.reset();
  elements.itemFormTitle.textContent = "Add menu item";
  elements.itemSubmit.textContent = "Add Menu Item";
  elements.cancelItemEdit.hidden = true;
}

function deleteSection(id) {
  const hasItems = data.items.some((item) => item.sectionId === id);
  if (hasItems && !confirm("This section has menu items. Delete the section and its items?")) {
    return;
  }

  data.sections = data.sections.filter((section) => section.id !== id);
  data.items = data.items.filter((item) => item.sectionId !== id);
  if (activeSection === id) {
    activeSection = "all";
    elements.activeTitle.textContent = "All Menu";
  }
  saveData();
  renderAll();
}

function deleteItem(id) {
  data.items = data.items.filter((item) => item.id !== id);
  saveData();
  renderAll();
}

function openAccess(role = null) {
  if (role) elements.roleSelect.value = role;
  elements.accessModal.showModal();
}

function unlock(role) {
  currentRole = role;
  elements.loginPanel.hidden = true;
  elements.adminPanel.hidden = false;
  elements.roleBadge.textContent = role === "developer" ? "Developer access" : "Staff access";
  qsa(".developer-only").forEach((node) => {
    node.hidden = role !== "developer";
  });
  switchTab("sections");
  renderAdmin();
}

function switchTab(tabName) {
  qsa(".tab").forEach((tab) => tab.classList.toggle("is-active", tab.dataset.tab === tabName));
  qsa(".admin-tab").forEach((tab) => tab.classList.remove("is-active"));
  qs(`#${tabName}Tab`).classList.add("is-active");
}

function resetLogin() {
  currentRole = null;
  elements.loginPanel.hidden = false;
  elements.adminPanel.hidden = true;
  elements.loginForm.reset();
}

function exportJson() {
  elements.backendOutput.textContent = JSON.stringify(data, null, 2);
}

function importJson(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed.sections) || !Array.isArray(parsed.items)) {
        throw new Error("JSON must include sections and items arrays.");
      }
      data = parsed;
      saveData();
      renderAll();
      elements.backendOutput.textContent = "Import complete.";
    } catch (error) {
      elements.backendOutput.textContent = `Import failed: ${error.message}`;
    }
  };
  reader.readAsText(file);
}

function bindEvents() {
  qs("#openAccess").addEventListener("click", () => openAccess());
  qs("#themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem("exit-caff-theme", document.body.classList.contains("dark") ? "dark" : "light");
  });

  elements.searchInput.addEventListener("input", renderMenu);
  elements.loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const role = elements.roleSelect.value;
    if (elements.pinInput.value === DEMO_PINS[role]) {
      unlock(role);
    } else {
      elements.pinInput.value = "";
      elements.pinInput.placeholder = "Wrong PIN, try again";
      elements.pinInput.focus();
    }
  });

  qsa("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });

  qsa(".chip").forEach((button) => {
    button.addEventListener("click", () => {
      const selectedSort = button.dataset.sort;
      if (selectedSort !== "featured" && activeSort === selectedSort) {
        activeSortDirection[selectedSort] = activeSortDirection[selectedSort] === "asc" ? "desc" : "asc";
      }
      activeSort = selectedSort;
      renderSortControls();
      renderMenu();
    });
  });

  qsa(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("developer-only") && currentRole !== "developer") return;
      switchTab(tab.dataset.tab);
    });
  });

  qs("#logoutButton").addEventListener("click", resetLogin);
  elements.sectionForm.addEventListener("submit", handleSectionSubmit);
  elements.itemForm.addEventListener("submit", handleItemSubmit);
  elements.cancelSectionEdit.addEventListener("click", resetSectionForm);
  elements.cancelItemEdit.addEventListener("click", resetItemForm);
  elements.adminItemSearch.addEventListener("input", renderAdmin);
  qs("#exportData").addEventListener("click", exportJson);
  qs("#importData").addEventListener("change", (event) => importJson(event.target.files?.[0]));
  qs("#resetData").addEventListener("click", () => {
    if (!confirm("Reset the demo menu to the original sample data?")) return;
    data = structuredClone(starterData);
    saveData();
    activeSection = "all";
    elements.activeTitle.textContent = "All Menu";
    renderAll();
    elements.backendOutput.textContent = "Demo data reset.";
  });
}

if (localStorage.getItem("exit-caff-theme") === "dark") {
  document.body.classList.add("dark");
}

bindEvents();
renderSortControls();
renderAll();


/* ABILYX PNG
   Local prototype — no server or backend connection.
*/

const STORAGE_KEY = "yelo.v1";

const defaultData = {
  profile: {
    name: "",
    location: "",
    disability: "",
    abilities: "",
    support: "",
    preferences: ""
  },
  requests: [],
  contacts: [],
  feedback: [],
  settings: {
    textSize: "1",
    contrast: false,
    motion: false
  }
};

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      ...defaultData,
      ...(saved || {}),
      profile: { ...defaultData.profile, ...(saved?.profile || {}) },
      settings: { ...defaultData.settings, ...(saved?.settings || {}) },
      requests: Array.isArray(saved?.requests) ? saved.requests : [],
      contacts: Array.isArray(saved?.contacts) ? saved.contacts : [],
      feedback: Array.isArray(saved?.feedback) ? saved.feedback : []
    };
  } catch {
    return structuredClone(defaultData);
  }
}

let data = loadData();
let pendingRequest = null;

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    alert("Unable to save. Your device storage may be full.");
    console.error(error);
    return false;
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function dateText(value) {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value || "");
  }
}

/* NAVIGATION */

function showPage(name) {
  const target = document.getElementById(name);
  if (!target) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  document.getElementById("navigation").classList.remove("open");

  window.scrollTo({
    top: 0,
    behavior: data.settings.motion ? "auto" : "smooth"
  });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

document.getElementById("menu-toggle").addEventListener("click", () => {
  document.getElementById("navigation").classList.toggle("open");
});

/* PROFILE */

function fillProfile() {
  const fields = {
    "profile-name": data.profile.name,
    "profile-location": data.profile.location,
    "profile-disability": data.profile.disability,
    "profile-abilities": data.profile.abilities,
    "profile-support": data.profile.support,
    "profile-preferences": data.profile.preferences
  };

  Object.entries(fields).forEach(([id, value]) => {
    document.getElementById(id).value = value || "";
  });
}

document.getElementById("profile-form").addEventListener("submit", event => {
  event.preventDefault();

  data.profile = {
    name: document.getElementById("profile-name").value.trim(),
    location: document.getElementById("profile-location").value.trim(),
    disability: document.getElementById("profile-disability").value.trim(),
    abilities: document.getElementById("profile-abilities").value.trim(),
    support: document.getElementById("profile-support").value.trim(),
    preferences: document.getElementById("profile-preferences").value.trim()
  };

  if (saveData()) {
    document.getElementById("profile-status").textContent =
      "Your profile has been saved on this device.";
  }
});

/* ASSISTANCE REQUESTS */

document.getElementById("assistance-form").addEventListener("submit", event => {
  event.preventDefault();

  pendingRequest = {
    id: uid(),
    type: document.getElementById("request-type").value,
    location: document.getElementById("request-location").value.trim(),
    description: document.getElementById("request-description").value.trim(),
    urgency: document.getElementById("request-urgency").value,
    createdAt: new Date().toISOString()
  };

  document.getElementById("request-review-content").innerHTML = `
    <p><strong>Type:</strong> ${escapeHTML(pendingRequest.type)}</p>
    <p><strong>Location:</strong> ${escapeHTML(pendingRequest.location)}</p>
    <p><strong>Priority:</strong> ${escapeHTML(pendingRequest.urgency)}</p>
    <p><strong>Description:</strong> ${escapeHTML(pendingRequest.description)}</p>
    <p><em>This request will only be saved on your device.</em></p>
  `;

  document.getElementById("request-review").classList.remove("hidden");
});

document.getElementById("request-confirm").addEventListener("click", () => {
  if (!pendingRequest) return;

  data.requests.unshift(pendingRequest);

  if (saveData()) {
    pendingRequest = null;
    document.getElementById("request-review").classList.add("hidden");
    document.getElementById("assistance-form").reset();
    renderRequests();
  }
});

document.getElementById("request-cancel").addEventListener("click", () => {
  pendingRequest = null;
  document.getElementById("request-review").classList.add("hidden");
});

function renderRequests() {
  const container = document.getElementById("requests-list");

  if (!data.requests.length) {
    container.innerHTML = "<p>No assistance requests saved yet.</p>";
    return;
  }

  container.innerHTML = data.requests.map(request => `
    <article class="list-item">
      <h3>${escapeHTML(request.type)}</h3>
      <p>${escapeHTML(request.description)}</p>
      <p><strong>Location:</strong> ${escapeHTML(request.location || "Not provided")}</p>
      <p><strong>Priority:</strong> ${escapeHTML(request.urgency)}</p>
      <p><strong>Date:</strong> ${escapeHTML(dateText(request.createdAt))}</p>
      <p><strong>Status:</strong> Saved locally on device</p>
      <div class="item-actions">
        <button class="danger" onclick="deleteRequest('${request.id}')">Delete</button>
      </div>
    </article>
  `).join("");
}

function deleteRequest(id) {
  if (!confirm("Delete this saved request?")) return;
  data.requests = data.requests.filter(item => item.id !== id);
  saveData();
  renderRequests();
}

/* TRUSTED CONTACTS */

document.getElementById("contact-form").addEventListener("submit", event => {
  event.preventDefault();

  const contact = {
    id: uid(),
    name: document.getElementById("contact-name").value.trim(),
    relationship: document.getElementById("contact-relationship").value.trim(),
    phone: document.getElementById("contact-phone").value.trim(),
    notes: document.getElementById("contact-notes").value.trim(),
    createdAt: new Date().toISOString()
  };

  data.contacts.unshift(contact);

  if (saveData()) {
    event.target.reset();
    renderContacts();
  }
});

function renderContacts() {
  const container = document.getElementById("contacts-list");

  if (!data.contacts.length) {
    container.innerHTML = "<p>No trusted contacts saved yet.</p>";
    return;
  }

  container.innerHTML = data.contacts.map(contact => `
    <article class="list-item">
      <h3>${escapeHTML(contact.name)}</h3>
      <p><strong>Relationship:</strong> ${escapeHTML(contact.relationship || "Not provided")}</p>
      <p><strong>Phone:</strong> ${escapeHTML(contact.phone || "Not provided")}</p>
      <p><strong>Notes:</strong> ${escapeHTML(contact.notes || "None")}</p>
      <div class="item-actions">
        ${contact.phone ? `
          <a href="tel:${encodeURIComponent(contact.phone)}">
            <button class="primary">Call Contact</button>
          </a>
        ` : ""}
        <button class="danger" onclick="deleteContact('${contact.id}')">Delete</button>
      </div>
    </article>
  `).join("");
}

function deleteContact(id) {
  if (!confirm("Delete this contact?")) return;
  data.contacts = data.contacts.filter(contact => contact.id !== id);
  saveData();
  renderContacts();
}

/* SERVICES DIRECTORY */

const services = [
  {
    id: "s1",
    name: "Disability Support Services",
    category: "Disability Support",
    location: "Papua New Guinea",
    description: "Explore disability support, inclusion, advocacy and community assistance options.",
    status: "Example listing — not verified",
    contact: "Search for local disability organisations"
  },
  {
    id: "s2",
    name: "Health and Wellbeing",
    category: "Health",
    location: "Papua New Guinea",
    description: "Explore healthcare, rehabilitation and wellbeing services.",
    status: "Example listing — not verified",
    contact: "Contact a local health facility"
  },
  {
    id: "s3",
    name: "Education and Learning",
    category: "Education",
    location: "Papua New Guinea",
    description: "Explore learning, skills development and educational support.",
    status: "Example listing — not verified",
    contact: "Contact the relevant education provider"
  },
  {
    id: "s4",
    name: "Employment Support",
    category: "Employment",
    location: "Papua New Guinea",
    description: "Explore job readiness, employment support and workplace inclusion.",
    status: "Example listing — not verified",
    contact: "Contact a local employment provider"
  },
  {
    id: "s5",
    name: "Community Programs",
    category: "Community",
    location: "Papua New Guinea",
    description: "Explore community programs, social activities and inclusion initiatives.",
    status: "Example listing — not verified",
    contact: "Check with local community organisations"
  },
  {
    id: "s6",
    name: "Accessibility Assistance",
    category: "Accessibility",
    location: "Papua New Guinea",
    description: "Explore accessibility information, accommodations and inclusive support.",
    status: "Example listing — not verified",
    contact: "Ask the relevant provider about accessibility"
  }
];

function renderServices() {
  const search = document.getElementById("service-search").value.toLowerCase();
  const category = document.getElementById("service-category").value;
  const container = document.getElementById("services-list");

  const filtered = services.filter(service => {
    const matchesSearch =
      `${service.name} ${service.category} ${service.description} ${service.location}`
        .toLowerCase().includes(search);

    return matchesSearch && (!category || service.category === category);
  });

  if (!filtered.length) {
    container.innerHTML = "<p>No matching services found.</p>";
    return;
  }

  container.innerHTML = filtered.map(service => `
    <article class="card">
      <h3>${escapeHTML(service.name)}</h3>
      <p><strong>Category:</strong> ${escapeHTML(service.category)}</p>
      <p>${escapeHTML(service.description)}</p>
      <p><small>${escapeHTML(service.status)}</small></p>
      <button class="primary" onclick="openService('${service.id}')">View Details</button>
    </article>
  `).join("");
}

function openService(id) {
  const service = services.find(item => item.id === id);
  if (!service) return;

  const detail = document.getElementById("service-detail");

  detail.innerHTML = `
    <h3>${escapeHTML(service.name)}</h3>
    <p><strong>Category:</strong> ${escapeHTML(service.category)}</p>
    <p><strong>Location:</strong> ${escapeHTML(service.location)}</p>
    <p>${escapeHTML(service.description)}</p>
    <p><strong>Contact guidance:</strong> ${escapeHTML(service.contact)}</p>
    <p><strong>Verification:</strong> ${escapeHTML(service.status)}</p>
    <button class="secondary" onclick="closeService()">Close Details</button>
  `;

  detail.classList.remove("hidden");
  detail.scrollIntoView({
    behavior: data.settings.motion ? "auto" : "smooth",
    block: "start"
  });
}

function closeService() {
  document.getElementById("service-detail").classList.add("hidden");
}

document.getElementById("service-search").addEventListener("input", renderServices);
document.getElementById("service-category").addEventListener("change", renderServices);

/* OPPORTUNITIES */

const opportunities = [
  {
    id: "o1",
    name: "Inclusive Employment",
    category: "Employment",
    location: "PNG",
    description: "Explore inclusive employment, workplace participation and job readiness.",
    details: "This is a sample opportunity category. Actual vacancies are not currently connected."
  },
  {
    id: "o2",
    name: "Skills Development",
    category: "Training",
    location: "PNG",
    description: "Explore training, digital skills and professional development.",
    details: "Look for training programs that match your interests and accessibility requirements."
  },
  {
    id: "o3",
    name: "Education Opportunities",
    category: "Education",
    location: "PNG",
    description: "Explore educational pathways, scholarships and further learning.",
    details: "Scholarships and courses are not live listings in this prototype."
  },
  {
    id: "o4",
    name: "Community Participation",
    category: "Community",
    location: "PNG",
    description: "Explore volunteering, social activities and community participation.",
    details: "Contact community organisations directly to check availability and accessibility."
  },
  {
    id: "o5",
    name: "Entrepreneurship",
    category: "Business",
    location: "PNG",
    description: "Explore business skills, entrepreneurship and self-employment.",
    details: "Explore small-business learning and opportunities that support your business goals."
  }
];

function renderOpportunities() {
  const search = document.getElementById("opportunity-search").value.toLowerCase();
  const category = document.getElementById("opportunity-category").value;
  const container = document.getElementById("opportunities-list");

  const filtered = opportunities.filter(opportunity => {
    const matchesSearch =
      `${opportunity.name} ${opportunity.category} ${opportunity.description}`
        .toLowerCase().includes(search);

    return matchesSearch && (!category || opportunity.category === category);
  });

  if (!filtered.length) {
    container.innerHTML = "<p>No matching opportunities found.</p>";
    return;
  }

  container.innerHTML = filtered.map(opportunity => `
    <article class="card">
      <h3>${escapeHTML(opportunity.name)}</h3>
      <p><strong>Category:</strong> ${escapeHTML(opportunity.category)}</p>
      <p>${escapeHTML(opportunity.description)}</p>
      <button class="primary" onclick="openOpportunity('${opportunity.id}')">View Details</button>
    </article>
  `).join("");
}

function openOpportunity(id) {
  const opportunity = opportunities.find(item => item.id === id);
  if (!opportunity) return;

  const detail = document.getElementById("opportunity-detail");

  detail.innerHTML = `
    <h3>${escapeHTML(opportunity.name)}</h3>
    <p><strong>Category:</strong> ${escapeHTML(opportunity.category)}</p>
    <p><strong>Location:</strong> ${escapeHTML(opportunity.location)}</p>
    <p>${escapeHTML(opportunity.description)}</p>
    <p>${escapeHTML(opportunity.details)}</p>
    <p><strong>Listing status:</strong> Sample information, not a live listing.</p>
    <button class="secondary" onclick="closeOpportunity()">Close Details</button>
  `;

  detail.classList.remove("hidden");
  detail.scrollIntoView({
    behavior: data.settings.motion ? "auto" : "smooth",
    block: "start"
  });
}

function closeOpportunity() {
  document.getElementById("opportunity-detail").classList.add("hidden");
}

document.getElementById("opportunity-search").addEventListener("input", renderOpportunities);
document.getElementById("opportunity-category").addEventListener("change", renderOpportunities);

/* ACCESSIBILITY SETTINGS */

function applySettings() {
  document.documentElement.style.setProperty("--scale", data.settings.textSize);

  document.body.classList.toggle("high-contrast", data.settings.contrast);

  document.documentElement.classList.toggle("reduce-motion", data.settings.motion);

  document.getElementById("text-size").value = data.settings.textSize;
  document.getElementById("contrast").checked = data.settings.contrast;
  document.getElementById("motion").checked = data.settings.motion;
}

document.getElementById("text-size").addEventListener("change", event => {
  data.settings.textSize = event.target.value;
  saveData();
  applySettings();
});

document.getElementById("contrast").addEventListener("change", event => {
  data.settings.contrast = event.target.checked;
  saveData();
  applySettings();
});

document.getElementById("motion").addEventListener("change", event => {
  data.settings.motion = event.target.checked;
  saveData();
  applySettings();
});

document.getElementById("reset-accessibility").addEventListener("click", () => {
  data.settings = { ...defaultData.settings };
  saveData();
  applySettings();
});

/* FEEDBACK */

document.getElementById("feedback-form").addEventListener("submit", event => {
  event.preventDefault();

  const feedback = {
    id: uid(),
    name: document.getElementById("feedback-name").value.trim(),
    category: document.getElementById("feedback-category").value,
    message: document.getElementById("feedback-message").value.trim(),
    createdAt: new Date().toISOString()
  };

  data.feedback.unshift(feedback);

  if (saveData()) {
    event.target.reset();
    renderFeedback();
  }
});

function renderFeedback() {
  const container = document.getElementById("feedback-list");

  if (!data.feedback.length) {
    container.innerHTML = "<p>No feedback saved yet.</p>";
    return;
  }

  container.innerHTML = data.feedback.map(item => `
    <article class="list-item">
      <h3>${escapeHTML(item.category)}</h3>
      <p>${escapeHTML(item.message)}</p>
      <p><strong>Name:</strong> ${escapeHTML(item.name || "Anonymous")}</p>
      <p><strong>Date:</strong> ${escapeHTML(dateText(item.createdAt))}</p>
      <div class="item-actions">
        <button class="danger" onclick="deleteFeedback('${item.id}')">Delete</button>
      </div>
    </article>
  `).join("");
}

function deleteFeedback(id) {
  if (!confirm("Delete this feedback?")) return;
  data.feedback = data.feedback.filter(item => item.id !== id);
  saveData();
  renderFeedback();
}

/* PRIVACY & DATA */

document.getElementById("export-data").addEventListener("click", () => {
  const exportObject = {
    application: "Abilyx PNG",
    exportDate: new Date().toISOString(),
    data: data
  };

  const blob = new Blob(
    [JSON.stringify(exportObject, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "abilyx-png-my-data.json";
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById("clear-data").addEventListener("click", () => {
  const confirmed = confirm(
    "WARNING: This will permanently delete your saved profile, contacts, requests, feedback and settings from this browser. Continue?"
  );

  if (!confirmed) return;

  localStorage.removeItem(STORAGE_KEY);
  data = structuredClone(defaultData);

  fillProfile();
  applySettings();
  renderRequests();
  renderContacts();
  renderFeedback();

  document.getElementById("assistance-form").reset();
  document.getElementById("contact-form").reset();
  document.getElementById("feedback-form").reset();

  document.getElementById("request-review").classList.add("hidden");
  document.getElementById("service-detail").classList.add("hidden");
  document.getElementById("opportunity-detail").classList.add("hidden");

  document.getElementById("privacy-status").textContent =
    "Your saved prototype data has been cleared from this browser.";
});

/* INITIALISE */

function initialiseApp() {
  fillProfile();
  applySettings();
  renderRequests();
  renderContacts();
  renderServices();
  renderOpportunities();
  renderFeedback();
  showPage("home");
}

initialiseApp();


/* =====================================================
   ADMITPRO - COLLEGE ADMISSION MANAGEMENT PORTAL
   HTML + CSS + JavaScript + Local Storage
===================================================== */

const STORAGE_KEY = "admitpro_data_v1";

const courses = [
    "B.Tech Computer Science",
    "B.Tech Electronics & Communication",
    "B.Tech Mechanical Engineering",
    "B.Tech Civil Engineering",
    "MBA (Business Administration)",
    "B.Sc Computer Science"
];

const statuses = [
    "Submitted", "Under Review", "Shortlisted",
    "Merit List", "Admitted", "Rejected"
];

const requiredDocuments = [
    "Passport Size Photo", "Signature", "10th Marksheet",
    "12th Marksheet", "Transfer Certificate", "Identity Proof"
];

const defaultData = {
    students: [],
    applications: [],
    users: [],
    loggedIn: false,
    darkMode: false,
    notifications: []
};

/* =====================================================
   TOAST NOTIFICATION SYSTEM
===================================================== */

function createToastContainer() {
    if (document.getElementById("toastContainer")) return;

    const container = document.createElement("div");
    container.id = "toastContainer";
    container.style.cssText = `
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 99999;
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: min(360px, calc(100vw - 32px));
        pointer-events: none;
    `;

    document.body.appendChild(container);

    if (!document.getElementById("toastStyles")) {
        const style = document.createElement("style");
        style.id = "toastStyles";
        style.textContent = `
            @keyframes toastSlideIn {
                from { opacity: 0; transform: translateY(15px); }
                to { opacity: 1; transform: translateY(0); }
            }
            @keyframes toastSlideOut {
                from { opacity: 1; transform: translateY(0); }
                to { opacity: 0; transform: translateY(12px); }
            }
            .admitpro-toast {
                display: flex;
                align-items: flex-start;
                gap: 12px;
                padding: 15px 17px;
                border-radius: 12px;
                background: var(--card, #ffffff);
                color: var(--text, #222222);
                box-shadow: 0 8px 28px rgba(0,0,0,.16);
                border-left: 4px solid #7c3aed;
                font-family: inherit;
                font-size: 13px;
                line-height: 1.5;
                pointer-events: auto;
                animation: toastSlideIn .25s ease;
                overflow-wrap: anywhere;
            }
            .admitpro-toast.success { border-left-color: #16a34a; }
            .admitpro-toast.error { border-left-color: #dc2626; }
            .admitpro-toast.info { border-left-color: #7c3aed; }
            .admitpro-toast.warning { border-left-color: #d97706; }
            .admitpro-toast-icon {
                font-size: 17px;
                line-height: 1.3;
            }
            .admitpro-toast-message { flex: 1; }
            .admitpro-toast-close {
                border: 0;
                background: transparent;
                color: inherit;
                cursor: pointer;
                font-size: 17px;
                opacity: .6;
                padding: 0;
                line-height: 1;
            }
            .admitpro-toast-close:hover { opacity: 1; }
            @media(max-width: 480px) {
                #toastContainer {
                    right: 12px !important;
                    bottom: 12px !important;
                    width: calc(100vw - 24px) !important;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

function showToast(message, type = "success", duration = 3500) {
    createToastContainer();

    const container = document.getElementById("toastContainer");
    if (!container) return;

    const icons = {
        success: "✓",
        error: "✕",
        info: "i",
        warning: "!"
    };

    const toast = document.createElement("div");
    toast.className = `admitpro-toast ${type}`;

    const icon = document.createElement("span");
    icon.className = "admitpro-toast-icon";
    icon.textContent = icons[type] || "✓";

    const messageElement = document.createElement("div");
    messageElement.className = "admitpro-toast-message";
    messageElement.textContent = message;

    const closeButton = document.createElement("button");
    closeButton.className = "admitpro-toast-close";
    closeButton.type = "button";
    closeButton.textContent = "×";
    closeButton.setAttribute("aria-label", "Close notification");

    toast.append(icon, messageElement, closeButton);
    container.appendChild(toast);

    let removeTimer;

    function removeToast() {
        clearTimeout(removeTimer);
        toast.style.animation = "toastSlideOut .2s ease forwards";
        setTimeout(() => toast.remove(), 200);
    }

    closeButton.addEventListener("click", removeToast);
    removeTimer = setTimeout(removeToast, duration);
}

/* =====================================================
   DATA MANAGEMENT
===================================================== */

function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (!saved || typeof saved !== "object") {
            return structuredClone(defaultData);
        }

        return {
            ...structuredClone(defaultData),
            ...saved,
            students: Array.isArray(saved.students) ? saved.students : [],
            applications: Array.isArray(saved.applications) ? saved.applications : [],
            users: Array.isArray(saved.users) ? saved.users : [],
            notifications: Array.isArray(saved.notifications) ? saved.notifications : []
        };
    } catch (error) {
        console.warn("AdmitPro data could not be loaded:", error);
        return structuredClone(defaultData);
    }
}

let data = loadData();
let currentPage = "dashboard";
let selectedApplicationId = null;
let applicationDraft = {};
let applicationStep = 1;

const pageAliases = {
    register: "register",
    "application-form": "application",
    "application-detail": "details",
    "merit-list": "merit"
};

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "—";

    return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function createId(prefix) {
    return prefix + Date.now().toString().slice(-8) +
        Math.floor(Math.random() * 90 + 10);
}

function addNotification(message) {
    data.notifications.unshift({
        id: createId("NOT"),
        message,
        date: new Date().toISOString(),
        read: false
    });

    data.notifications = data.notifications.slice(0, 30);
    saveData();
}

function getApplication(id) {
    return data.applications.find(app => app.id === id);
}

function getSelectedApplication() {
    return getApplication(selectedApplicationId);
}

/* =====================================================
   NAVIGATION
===================================================== */

const pageTitles = {
    dashboard: "Dashboard",
    registration: "Student Registration",
    application: "Application Form",
    applications: "Application Listing",
    details: "Application Details",
    documents: "Document Upload",
    review: "Application Review",
    merit: "Merit List",
    confirmation: "Admission Confirmation",
    reports: "Reports & Analytics",
    tracking: "Application Tracking",
    login: "Login",
    register: "Create Account"
};

function setPage(page) {
    currentPage = pageAliases[page] || page;
    renderPage();

    document.querySelectorAll(".nav-link").forEach(link => {
        const linkPage = pageAliases[link.dataset.page] || link.dataset.page;
        link.classList.toggle("active", linkPage === currentPage);
    });

    closeSidebar();
}

function renderPage() {
    const container = document.getElementById("pageContent");
    if (!container) return;

    const pages = {
        dashboard: renderDashboard,
        registration: renderRegistration,
        application: renderApplicationForm,
        applications: renderApplications,
        details: renderApplicationDetails,
        documents: renderDocuments,
        review: renderReview,
        merit: renderMeritList,
        confirmation: renderConfirmation,
        reports: renderReports,
        tracking: renderTracking,
        login: renderLogin,
        register: renderRegister
    };

    (pages[currentPage] || renderDashboard)(container);
    updateTopbar();
}

function updateTopbar() {
    const title = document.getElementById("pageTitle");
    if (title) title.textContent = pageTitles[currentPage] || "AdmitPro";
}

/* =====================================================
   COMMON COMPONENTS
===================================================== */

function pageHeading(title, subtitle, action = "") {
    return `
        <div class="page-heading">
            <div>
                <h1>${title}</h1>
                <p>${subtitle}</p>
            </div>
            ${action}
        </div>
    `;
}

function emptyState(icon, title, message) {
    return `
        <div class="empty-state">
            <div class="empty-icon">${icon}</div>
            <h3>${title}</h3>
            <p>${message}</p>
        </div>
    `;
}

function statusBadge(status) {
    const className = String(status || "").toLowerCase().replaceAll(" ", "-");
    return `<span class="status ${escapeHTML(className)}">${escapeHTML(status)}</span>`;
}

function applicationOptions(selected = "") {
    return data.applications.map(app => `
        <option value="${escapeHTML(app.id)}"
            ${app.id === selected ? "selected" : ""}>
            ${escapeHTML(app.id)} - ${escapeHTML(app.name)}
        </option>
    `).join("");
}

/* =====================================================
   DASHBOARD
===================================================== */

function renderDashboard(container) {
    const apps = data.applications;
    const total = apps.length;
    const count = status => apps.filter(app => app.status === status).length;

    const admitted = count("Admitted");
    const submitted = count("Submitted");
    const review = count("Under Review");
    const shortlisted = count("Shortlisted");

    const recent = [...apps]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

    container.innerHTML = `
        ${pageHeading(
            "Welcome to AdmitPro",
            "College Admission Management Dashboard",
            `<button class="btn" onclick="startNewApplication()">+ New Application</button>`
        )}

        <div class="stats-grid">
            <div class="stat-card">
                <div><h4>Total Applications</h4><h2>${total}</h2><p>All received applications</p></div>
                <div class="stat-icon">📋</div>
            </div>
            <div class="stat-card">
                <div><h4>Submitted</h4><h2>${submitted}</h2><p>Awaiting initial review</p></div>
                <div class="stat-icon">📨</div>
            </div>
            <div class="stat-card">
                <div><h4>Under Review</h4><h2>${review}</h2><p>Currently being reviewed</p></div>
                <div class="stat-icon">🔍</div>
            </div>
            <div class="stat-card">
                <div><h4>Admitted Students</h4><h2>${admitted}</h2><p>Successful admissions</p></div>
                <div class="stat-icon">🎓</div>
            </div>
        </div>

        <div class="dashboard-grid">
            <div class="panel">
                <h3>Recent Applications</h3>
                ${renderApplicationTable(recent)}
                <div style="margin-top:18px">
                    <button class="btn btn-light" onclick="setPage('applications')">View All Applications</button>
                </div>
            </div>

            <div class="panel">
                <h3>Application Overview</h3>
                ${statuses.map(status => {
                    const value = count(status);
                    const percentage = total ? value / total * 100 : 0;
                    return `
                        <div style="margin-bottom:19px">
                            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:8px">
                                <span>${status}</span><strong>${value}</strong>
                            </div>
                            <div class="progress-track">
                                <div class="progress-fill" style="width:${percentage}%"></div>
                            </div>
                        </div>
                    `;
                }).join("")}
            </div>
        </div>

        <div class="panel" style="margin-top:20px">
            <h3>Quick Actions</h3>
            <div class="action-row">
                <button class="btn" onclick="setPage('registration')">Register Student</button>
                <button class="btn btn-light" onclick="setPage('applications')">View Applications</button>
                <button class="btn btn-light" onclick="setPage('merit')">Merit List</button>
                <button class="btn btn-light" onclick="setPage('tracking')">Track Application</button>
                <button class="btn btn-light" onclick="setPage('reports')">Reports</button>
            </div>
        </div>

        <div class="panel">
            <h3>Admission Summary</h3>
            <p style="font-size:12px;color:var(--muted)">
                Registered students: <strong>${data.students.length}</strong>
                &nbsp; | &nbsp; Shortlisted: <strong>${shortlisted}</strong>
                &nbsp; | &nbsp; Rejected: <strong>${count("Rejected")}</strong>
            </p>
        </div>
    `;
}

/* =====================================================
   APPLICATION TABLE
===================================================== */

function renderApplicationTable(applications) {
    if (!applications.length) {
        return emptyState("📭", "No applications yet", "New student applications will appear here.");
    }

    return `
        <div class="table-wrapper">
            <table>
                <thead>
                    <tr>
                        <th>Application ID</th><th>Student Name</th><th>Course</th>
                        <th>Date</th><th>Status</th><th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${applications.map(app => `
                        <tr>
                            <td>${escapeHTML(app.id)}</td>
                            <td>${escapeHTML(app.name)}</td>
                            <td>${escapeHTML(app.course)}</td>
                            <td>${formatDate(app.date)}</td>
                            <td>${statusBadge(app.status)}</td>
                            <td>
                                <button class="btn btn-light" onclick="viewApplication('${escapeHTML(app.id)}')">View</button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

/* =====================================================
   STUDENT REGISTRATION
===================================================== */

function renderRegistration(container) {
    container.innerHTML = `
        ${pageHeading("Student Registration", "Create a student profile before submitting an application.")}

        <form class="form-card" id="registrationForm">
            <h3>Personal Information</h3>
            <div class="form-grid">
                <div class="form-group">
                    <label>Full Name *</label>
                    <input name="name" required placeholder="Enter student's full name">
                </div>
                <div class="form-group">
                    <label>Email Address *</label>
                    <input name="email" type="email" required placeholder="student@example.com">
                </div>
                <div class="form-group">
                    <label>Phone Number *</label>
                    <input name="phone" type="tel" required pattern="[0-9]{10}" maxlength="10" placeholder="10-digit mobile number">
                </div>
                <div class="form-group">
                    <label>Date of Birth *</label>
                    <input name="dob" type="date" required>
                </div>
                <div class="form-group">
                    <label>Gender</label>
                    <select name="gender">
                        <option value="">Select gender</option>
                        <option>Female</option><option>Male</option><option>Other</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Address</label>
                    <input name="address" placeholder="Enter residential address">
                </div>
            </div>
            <div class="form-actions">
                <button class="btn" type="submit">Register Student</button>
            </div>
        </form>
    `;

    document.getElementById("registrationForm").addEventListener("submit", event => {
        event.preventDefault();

        const student = Object.fromEntries(new FormData(event.target));
        const email = student.email.trim().toLowerCase();

        const exists = data.students.some(item => item.email.toLowerCase() === email);

        if (exists) {
            showToast("A student with this email is already registered.", "error");
            return;
        }

        student.id = createId("STU");
        student.email = email;
        student.registeredAt = new Date().toISOString();

        data.students.push(student);
        saveData();

        applicationDraft = { ...student, studentId: student.id };

        addNotification(`New student registered: ${student.name}`);

        showToast("Student registered successfully!", "success");

        applicationStep = 1;
        setPage("application");
    });
}

/* =====================================================
   MULTI-STEP APPLICATION FORM
===================================================== */

function startNewApplication() {
    applicationDraft = {};
    applicationStep = 1;
    setPage("application");
}

function renderApplicationForm(container) {
    const draft = applicationDraft;

    container.innerHTML = `
        ${pageHeading("Admission Application", "Complete the application in two simple steps.")}

        <div class="panel">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
                <strong>Step ${applicationStep} of 2</strong>
                <span style="font-size:11px;color:var(--muted)">
                    ${applicationStep === 1 ? "Personal Details" : "Academic Details"}
                </span>
            </div>
            <div class="progress-track" style="margin-top:12px">
                <div class="progress-fill" style="width:${applicationStep === 1 ? 50 : 100}%"></div>
            </div>
        </div>

        <form class="form-card" id="applicationForm">
            ${applicationStep === 1 ? `
                <h3>Personal Details</h3>
                <div class="form-grid">
                    <div class="form-group">
                        <label>Full Name *</label>
                        <input name="name" required value="${escapeHTML(draft.name || "")}" placeholder="Student full name">
                    </div>
                    <div class="form-group">
                        <label>Email *</label>
                        <input name="email" type="email" required value="${escapeHTML(draft.email || "")}" placeholder="Email address">
                    </div>
                    <div class="form-group">
                        <label>Phone Number *</label>
                        <input name="phone" required pattern="[0-9]{10}" maxlength="10" value="${escapeHTML(draft.phone || "")}" placeholder="10-digit phone number">
                    </div>
                    <div class="form-group">
                        <label>Date of Birth *</label>
                        <input name="dob" type="date" required value="${escapeHTML(draft.dob || "")}">
                    </div>
                    <div class="form-group">
                        <label>Gender</label>
                        <select name="gender">
                            <option value="">Select gender</option>
                            ${["Female", "Male", "Other"].map(g => `<option ${draft.gender === g ? "selected" : ""}>${g}</option>`).join("")}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Address</label>
                        <input name="address" value="${escapeHTML(draft.address || "")}" placeholder="Residential address">
                    </div>
                </div>
            ` : `
                <h3>Academic Details</h3>
                <div class="form-grid">
                    <div class="form-group">
                        <label>10th Percentage *</label>
                        <input name="tenth" type="number" min="0" max="100" step="0.01" required value="${escapeHTML(draft.tenth || "")}" placeholder="Example: 85.5">
                    </div>
                    <div class="form-group">
                        <label>12th Percentage *</label>
                        <input name="twelfth" type="number" min="0" max="100" step="0.01" required value="${escapeHTML(draft.twelfth || "")}" placeholder="Example: 90">
                    </div>
                    <div class="form-group">
                        <label>Entrance Exam Score</label>
                        <input name="entrance" type="number" min="0" max="100" step="0.01" value="${escapeHTML(draft.entrance ?? "0")}">
                    </div>
                    <div class="form-group">
                        <label>Course *</label>
                        <select name="course" required>
                            <option value="">Select course</option>
                            ${courses.map(course => `<option value="${escapeHTML(course)}" ${draft.course === course ? "selected" : ""}>${escapeHTML(course)}</option>`).join("")}
                        </select>
                    </div>
                    <div class="form-group full">
                        <label>Additional Information</label>
                        <textarea name="notes" placeholder="Additional details (optional)">${escapeHTML(draft.notes || "")}</textarea>
                    </div>
                </div>
                <div class="info-box">
                    Merit score demonstration formula:
                    20% of 10th marks + 50% of 12th marks + 30% of entrance score.
                </div>
            `}

            <div class="form-actions">
                ${applicationStep === 2 ? `
                    <button class="btn btn-outline" type="button" onclick="previousApplicationStep()">Back</button>
                    <button class="btn" type="submit">Submit Application</button>
                ` : `
                    <button class="btn" type="submit">Continue to Academic Details →</button>
                `}
            </div>
        </form>
    `;

    document.getElementById("applicationForm").addEventListener("submit", event => {
        event.preventDefault();

        const values = Object.fromEntries(new FormData(event.target));
        applicationDraft = { ...applicationDraft, ...values };

        if (applicationStep === 1) {
            applicationStep = 2;
            renderPage();
            return;
        }

        submitApplication();
    });
}

function previousApplicationStep() {
    applicationStep = 1;
    renderPage();
}

function submitApplication() {
    const existingStudent = data.students.find(
        student => student.email.toLowerCase() === String(applicationDraft.email).toLowerCase()
    );

    const application = {
        ...applicationDraft,
        id: createId("APP"),
        studentId: existingStudent?.id || applicationDraft.studentId || "",
        status: "Submitted",
        documents: {},
        reviewComment: "",
        date: new Date().toISOString().slice(0, 10),
        confirmed: false,
        meritScore: null
    };

    data.applications.push(application);
    saveData();

    addNotification(`New application submitted by ${application.name}`);

    const applicationId = application.id;
    applicationDraft = {};
    applicationStep = 1;

    showToast(`Application submitted successfully! ID: ${applicationId}`, "success", 5000);
    setPage("applications");
}

/* =====================================================
   APPLICATION LISTING, SEARCH & FILTER
===================================================== */

function renderApplications(container) {
    container.innerHTML = `
        ${pageHeading(
            "Application Listing",
            "Search, filter and manage student applications.",
            `<button class="btn" onclick="startNewApplication()">+ New Application</button>`
        )}

        <div class="panel">
            <div class="filter-bar">
                <input class="search-input" id="appSearch" placeholder="Search name, email or application ID...">
                <select id="statusFilter">
                    <option value="">All Statuses</option>
                    ${statuses.map(status => `<option value="${escapeHTML(status)}">${escapeHTML(status)}</option>`).join("")}
                </select>
                <select id="courseFilter">
                    <option value="">All Courses</option>
                    ${courses.map(course => `<option value="${escapeHTML(course)}">${escapeHTML(course)}</option>`).join("")}
                </select>
                <input type="date" id="dateFilter" title="Filter by application date">
            </div>
            <div id="applicationTable"></div>
            <p id="resultCount" style="font-size:11px;color:var(--muted);margin-top:12px"></p>
        </div>
    `;

    function filterApplications() {
        const search = document.getElementById("appSearch").value.toLowerCase();
        const status = document.getElementById("statusFilter").value;
        const course = document.getElementById("courseFilter").value;
        const date = document.getElementById("dateFilter").value;

        const filtered = data.applications.filter(app => {
            const matchesSearch =
                String(app.name || "").toLowerCase().includes(search) ||
                String(app.id || "").toLowerCase().includes(search) ||
                String(app.email || "").toLowerCase().includes(search);

            return matchesSearch &&
                (!status || app.status === status) &&
                (!course || app.course === course) &&
                (!date || app.date === date);
        });

        document.getElementById("applicationTable").innerHTML = renderApplicationTable(filtered);
        document.getElementById("resultCount").textContent =
            `Showing ${filtered.length} of ${data.applications.length} applications`;
    }

    ["appSearch", "statusFilter", "courseFilter", "dateFilter"].forEach(id => {
        document.getElementById(id).addEventListener("input", filterApplications);
        document.getElementById(id).addEventListener("change", filterApplications);
    });

    filterApplications();
}

/* =====================================================
   APPLICATION DETAILS
===================================================== */

function viewApplication(id) {
    selectedApplicationId = id;
    setPage("details");
}

function renderApplicationDetails(container) {
    const app = getSelectedApplication();

    if (!app) {
        container.innerHTML = `
            <div class="panel">
                ${emptyState("📄", "Application not found", "Select an application from the listing.")}
                <button class="btn" onclick="setPage('applications')">Back to Applications</button>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        ${pageHeading(
            "Application Details",
            `Application ID: ${escapeHTML(app.id)}`,
            `<button class="btn btn-outline" onclick="setPage('applications')">← Back</button>`
        )}

        <div class="stats-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
            <div class="stat-card">
                <div><h4>Application Status</h4><h2 style="font-size:17px">${escapeHTML(app.status)}</h2></div>
                <div class="stat-icon">📌</div>
            </div>
            <div class="stat-card">
                <div><h4>Application Date</h4><h2 style="font-size:17px">${formatDate(app.date)}</h2></div>
                <div class="stat-icon">📅</div>
            </div>
        </div>

        <div class="form-card">
            <h3>Personal Information</h3>
            <div class="form-grid">
                ${detailField("Full Name", app.name)}
                ${detailField("Email", app.email)}
                ${detailField("Phone", app.phone)}
                ${detailField("Date of Birth", app.dob)}
                ${detailField("Gender", app.gender)}
                ${detailField("Address", app.address)}
            </div>
        </div>

        <div class="form-card">
            <h3>Academic Information</h3>
            <div class="form-grid">
                ${detailField("10th Percentage", app.tenth + "%")}
                ${detailField("12th Percentage", app.twelfth + "%")}
                ${detailField("Entrance Score", app.entrance || "0")}
                ${detailField("Applied Course", app.course)}
                ${detailField("Additional Information", app.notes || "—")}
            </div>
        </div>

        <div class="form-card">
            <h3>Application Documents</h3>
            ${requiredDocuments.map(doc => `
                <p style="font-size:12px;margin:10px 0">
                    ${escapeHTML(doc)}:
                    <strong>${escapeHTML(app.documents?.[doc] || "Not uploaded")}</strong>
                </p>
            `).join("")}
            <button class="btn btn-light" onclick="openDocuments('${escapeHTML(app.id)}')">Manage Documents</button>
        </div>

        <div class="form-card">
            <h3>Review Information</h3>
            <p style="font-size:12px;margin-bottom:10px">Current status: ${statusBadge(app.status)}</p>
            <p style="font-size:12px;color:var(--muted)">Review comment: ${escapeHTML(app.reviewComment || "No review comments yet.")}</p>
            <div class="action-row" style="margin-top:18px">
                <button class="btn" onclick="openReview('${escapeHTML(app.id)}')">Review Application</button>
            </div>
        </div>
    `;
}

function detailField(label, value) {
    return `
        <div class="form-group">
            <label>${escapeHTML(label)}</label>
            <div style="padding:10px 0;font-size:12px;color:var(--text)">
                ${escapeHTML(value || "—")}
            </div>
        </div>
    `;
}

/* =====================================================
   DOCUMENT UPLOAD
===================================================== */

function openDocuments(id) {
    selectedApplicationId = id;
    setPage("documents");
}

function renderDocuments(container) {
    const selected = getSelectedApplication();

    container.innerHTML = `
        ${pageHeading("Document Management", "Upload and manage the six required admission documents.")}
        <div class="panel">
            <div class="form-group">
                <label>Select Application</label>
                <select id="documentApplication">
                    <option value="">Select an application</option>
                    ${applicationOptions(selected?.id)}
                </select>
            </div>
        </div>
        <div id="documentArea"></div>
    `;

    const selector = document.getElementById("documentApplication");
    if (selected) selector.value = selected.id;

    selector.addEventListener("change", () => {
        selectedApplicationId = selector.value || null;
        showDocumentFields();
    });

    function showDocumentFields() {
        const app = getSelectedApplication();
        const area = document.getElementById("documentArea");

        if (!app) {
            area.innerHTML = `<div class="panel">${emptyState("📁", "Select an application", "Choose an application to manage its documents.")}</div>`;
            return;
        }

        area.innerHTML = `
            <div class="form-card">
                <h3>Documents for ${escapeHTML(app.name)}</h3>
                <div class="form-grid">
                    ${requiredDocuments.map((doc, index) => `
                        <div class="document-card">
                            <div class="form-group">
                                <label>${index + 1}. ${escapeHTML(doc)} *</label>
                                <input type="file" accept="image/*,.pdf" data-document="${escapeHTML(doc)}">
                                <small>
                                    ${app.documents?.[doc] ? "Uploaded: " + escapeHTML(app.documents[doc]) : "No file uploaded"}
                                </small>
                            </div>
                        </div>
                    `).join("")}
                </div>
                <div class="info-box" style="margin-top:20px">
                    Demo note: this frontend stores document names only.
                    Actual file storage requires a backend or cloud storage service.
                </div>
            </div>
        `;

        area.querySelectorAll("input[type='file']").forEach(input => {
            input.addEventListener("change", () => {
                const file = input.files[0];
                if (!file) return;

                if (file.size > 5 * 1024 * 1024) {
                    showToast("Please choose a file smaller than 5 MB.", "error");
                    input.value = "";
                    return;
                }

                const documentName = input.dataset.document;
                app.documents = app.documents || {};
                app.documents[documentName] = file.name;

                saveData();
                addNotification(`${documentName} uploaded for ${app.name}`);

                showToast(`${documentName} recorded successfully.`, "success");
                showDocumentFields();
            });
        });
    }

    showDocumentFields();
}

/* =====================================================
   APPLICATION REVIEW
===================================================== */

function openReview(id) {
    selectedApplicationId = id;
    setPage("review");
}

function renderReview(container) {
    const selected = getSelectedApplication();

    container.innerHTML = `
        ${pageHeading("Application Review", "Review student applications and update their admission status.")}
        <div class="panel">
            <div class="form-group">
                <label>Select Application</label>
                <select id="reviewApplication">
                    <option value="">Select application</option>
                    ${applicationOptions(selected?.id)}
                </select>
            </div>
            <div id="reviewArea" style="margin-top:20px"></div>
        </div>
    `;

    const selector = document.getElementById("reviewApplication");
    if (selected) selector.value = selected.id;

    selector.addEventListener("change", () => {
        selectedApplicationId = selector.value || null;
        showReview();
    });

    function showReview() {
        const app = getSelectedApplication();
        const area = document.getElementById("reviewArea");

        if (!app) {
            area.innerHTML = emptyState("📝", "Select an application", "Choose an application to review.");
            return;
        }

        area.innerHTML = `
            <h3>${escapeHTML(app.name)}</h3>
            <p style="font-size:12px;color:var(--muted);margin:6px 0 15px">
                ${escapeHTML(app.id)} · ${escapeHTML(app.course)}
            </p>
            <div class="form-grid">
                ${detailField("10th Percentage", app.tenth + "%")}
                ${detailField("12th Percentage", app.twelfth + "%")}
                ${detailField("Entrance Score", app.entrance || "0")}
                ${detailField("Current Status", app.status)}
            </div>
            <div class="form-group" style="margin-top:15px">
                <label>Review Comments</label>
                <textarea id="reviewComment" placeholder="Enter review comments...">${escapeHTML(app.reviewComment || "")}</textarea>
            </div>
            <div class="info-box" style="margin-top:15px">
                Select the appropriate status after reviewing the application.
            </div>
            <div class="action-row">
                <button class="btn btn-light" onclick="updateApplicationStatus('${escapeHTML(app.id)}','Under Review')">Under Review</button>
                <button class="btn btn-light" onclick="updateApplicationStatus('${escapeHTML(app.id)}','Shortlisted')">Shortlist</button>
                <button class="btn" onclick="updateApplicationStatus('${escapeHTML(app.id)}','Merit List')">Merit List</button>
                <button class="btn btn-success" onclick="updateApplicationStatus('${escapeHTML(app.id)}','Admitted')">Approve / Admit</button>
                <button class="btn btn-danger" onclick="updateApplicationStatus('${escapeHTML(app.id)}','Rejected')">Reject</button>
            </div>
        `;
    }

    showReview();
}

function updateApplicationStatus(id, status) {
    const app = getApplication(id);
    if (!app) return;

    const comment = document.getElementById("reviewComment");
    app.reviewComment = comment ? comment.value.trim() : app.reviewComment;
    app.status = status;

    saveData();
    addNotification(`${app.name}'s application status changed to ${status}.`);

    showToast(`Application status updated to ${status}.`, "success");
    renderPage();
}

/* =====================================================
   MERIT LIST
===================================================== */

function calculateMeritScore(app) {
    const tenth = Number(app.tenth) || 0;
    const twelfth = Number(app.twelfth) || 0;
    const entrance = Number(app.entrance) || 0;

    return Number((tenth * 0.20 + twelfth * 0.50 + entrance * 0.30).toFixed(2));
}

function renderMeritList(container) {
    const ranked = data.applications
        .filter(app => app.status !== "Rejected")
        .map(app => ({ ...app, meritScore: calculateMeritScore(app) }))
        .sort((a, b) => b.meritScore - a.meritScore);

    container.innerHTML = `
        ${pageHeading(
            "Merit List Generation",
            "Rank eligible applicants using their academic and entrance scores.",
            `<button class="btn" onclick="generateMeritList()">Generate Merit List</button>`
        )}
        <div class="info-box">
            Demonstration formula: 20% of 10th marks +
            50% of 12th marks + 30% of entrance score.
            Actual admission criteria may differ by institution.
        </div>
        <div class="panel">
            <h3>Student Rankings</h3>
            ${ranked.length ? `
                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr><th>Rank</th><th>Student</th><th>Course</th><th>Merit Score</th><th>Status</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                            ${ranked.map((app, index) => `
                                <tr>
                                    <td><strong>#${index + 1}</strong></td>
                                    <td>${escapeHTML(app.name)}</td>
                                    <td>${escapeHTML(app.course)}</td>
                                    <td><strong>${app.meritScore}</strong></td>
                                    <td>${statusBadge(app.status)}</td>
                                    <td><button class="btn btn-light" onclick="viewApplication('${escapeHTML(app.id)}')">View</button></td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            ` : emptyState("🏆", "No applicants available", "Submit applications to generate a merit list.")}
        </div>
    `;
}

function generateMeritList() {
    if (!data.applications.length) {
        showToast("There are no applications to rank.", "warning");
        return;
    }

    data.applications.forEach(app => {
        app.meritScore = calculateMeritScore(app);

        if (["Submitted", "Under Review", "Shortlisted"].includes(app.status)) {
            app.status = "Merit List";
        }
    });

    saveData();
    addNotification("Merit list generated successfully.");

    showToast("Merit list generated successfully!", "success");
    renderPage();
}

/* =====================================================
   ADMISSION CONFIRMATION & LETTER
===================================================== */

function renderConfirmation(container) {
    const admitted = data.applications.filter(app => app.status === "Admitted");

    container.innerHTML = `
        ${pageHeading("Admission Confirmation", "Confirm admitted students and generate admission letters.")}
        <div class="panel">
            <h3>Admitted Students</h3>
            ${admitted.length ? `
                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr><th>Student</th><th>Application ID</th><th>Course</th><th>Confirmation</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                            ${admitted.map(app => `
                                <tr>
                                    <td>${escapeHTML(app.name)}</td>
                                    <td>${escapeHTML(app.id)}</td>
                                    <td>${escapeHTML(app.course)}</td>
                                    <td>
                                        ${statusBadge(app.confirmed ? "Admitted" : "Under Review")}
                                        <small>${app.confirmed ? "Confirmed" : "Pending"}</small>
                                    </td>
                                    <td>
                                        <button class="btn btn-light" onclick="generateAdmissionLetter('${escapeHTML(app.id)}')">View Letter</button>
                                    </td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            ` : emptyState("🎓", "No admitted students yet", "Approve applications to see them here.")}
        </div>
        <div id="admissionLetter"></div>
    `;
}

function generateAdmissionLetter(id) {
    const app = getApplication(id);

    if (!app || app.status !== "Admitted") {
        showToast("Only admitted students can receive an admission letter.", "error");
        return;
    }

    app.confirmed = true;
    saveData();

    const area = document.getElementById("admissionLetter");

    area.innerHTML = `
        <div class="form-card" id="printLetter" style="margin-top:20px;line-height:1.9;padding:35px">
            <div style="text-align:center">
                <h2 style="color:var(--primary)">ADMITPRO COLLEGE</h2>
                <p>OFFICE OF ADMISSIONS</p>
                <h3 style="margin-top:25px">ADMISSION CONFIRMATION LETTER</h3>
            </div>
            <p style="margin-top:25px">Date: ${new Date().toLocaleDateString("en-IN")}</p>
            <p>Dear <strong>${escapeHTML(app.name)}</strong>,</p>
            <p>Congratulations! We are pleased to inform you that your application has been accepted for admission.</p>
            <p><strong>Course:</strong> ${escapeHTML(app.course)}</p>
            <p><strong>Application ID:</strong> ${escapeHTML(app.id)}</p>
            <p>We welcome you to our institution. Please contact the admissions office for further enrollment instructions.</p>
            <p style="margin-top:35px">Regards,<br><strong>Admissions Office</strong><br>AdmitPro College</p>
            <button class="btn" onclick="window.print()">Print / Save as PDF</button>
        </div>
    `;

    addNotification(`Admission confirmed for ${app.name}.`);
    showToast("Admission confirmed. Letter generated!", "success");
}

/* =====================================================
   APPLICATION TRACKING
===================================================== */

function renderTracking(container) {
    container.innerHTML = `
        ${pageHeading(
            "Application Status Tracking",
            "Students can check their application status using their application ID and email."
        )}
        <div class="form-card">
            <form id="trackingForm">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Application ID *</label>
                        <input name="id" required placeholder="Example: APP12345678">
                    </div>
                    <div class="form-group">
                        <label>Registered Email *</label>
                        <input name="email" type="email" required placeholder="Enter registered email">
                    </div>
                </div>
                <div class="form-actions">
                    <button class="btn" type="submit">Track Application</button>
                </div>
            </form>
        </div>
        <div id="trackingResult"></div>
    `;

    document.getElementById("trackingForm").addEventListener("submit", event => {
        event.preventDefault();

        const form = Object.fromEntries(new FormData(event.target));
        const app = getApplication(form.id.trim());
        const result = document.getElementById("trackingResult");

        if (!app || app.email.toLowerCase() !== form.email.trim().toLowerCase()) {
            result.innerHTML = `
                <div class="panel">
                    ${emptyState("🔎", "Application not found", "Please check your application ID and email address.")}
                </div>
            `;
            showToast("Application not found. Please check your details.", "error");
            return;
        }

        result.innerHTML = `
            <div class="panel">
                <h3>Application Status</h3>
                <div class="form-grid">
                    ${detailField("Student Name", app.name)}
                    ${detailField("Application ID", app.id)}
                    ${detailField("Course", app.course)}
                    ${detailField("Submitted Date", formatDate(app.date))}
                </div>
                <div style="margin-top:20px">
                    <p style="font-size:12px;margin-bottom:10px">Current Status: ${statusBadge(app.status)}</p>
                    <p style="font-size:12px;color:var(--muted)">
                        ${escapeHTML(app.reviewComment || "No additional review comments are available.")}
                    </p>
                </div>
            </div>
        `;

        showToast("Application details found.", "success");
    });
}

/* =====================================================
   REPORTS & ANALYTICS
===================================================== */

function renderReports(container) {
    const apps = data.applications;
    const total = apps.length;
    const admitted = apps.filter(a => a.status === "Admitted").length;
    const rejected = apps.filter(a => a.status === "Rejected").length;
    const admissionRate = total ? Math.round(admitted / total * 100) : 0;
    const genderCount = gender => apps.filter(app => app.gender === gender).length;

    container.innerHTML = `
        ${pageHeading(
            "Reports & Analytics",
            "Admission statistics, course-wise and demographic reports.",
            `<div class="action-row">
                <button class="btn" onclick="exportCSV()">Export CSV</button>
                <button class="btn btn-light" onclick="window.print()">Print / Save PDF</button>
            </div>`
        )}

        <div class="stats-grid">
            <div class="stat-card"><div><h4>Total Applications</h4><h2>${total}</h2></div><div class="stat-icon">📋</div></div>
            <div class="stat-card"><div><h4>Admitted</h4><h2>${admitted}</h2></div><div class="stat-icon">🎓</div></div>
            <div class="stat-card"><div><h4>Rejected</h4><h2>${rejected}</h2></div><div class="stat-icon">❌</div></div>
            <div class="stat-card"><div><h4>Admission Rate</h4><h2>${admissionRate}%</h2></div><div class="stat-icon">📈</div></div>
        </div>

        <div class="panel">
            <h3>Course-wise Applications</h3>
            ${courses.map(course => {
                const count = apps.filter(app => app.course === course).length;
                const percentage = total ? count / total * 100 : 0;
                return `
                    <div style="margin-bottom:20px">
                        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:8px">
                            <span>${escapeHTML(course)}</span><strong>${count}</strong>
                        </div>
                        <div class="progress-track"><div class="progress-fill" style="width:${percentage}%"></div></div>
                    </div>
                `;
            }).join("")}
        </div>

        <div class="dashboard-grid">
            <div class="panel">
                <h3>Status-wise Report</h3>
                ${statuses.map(status => {
                    const count = apps.filter(app => app.status === status).length;
                    return `<p style="font-size:12px;margin:13px 0">${escapeHTML(status)}: <strong>${count}</strong></p>`;
                }).join("")}
            </div>
            <div class="panel">
                <h3>Gender-wise Applications</h3>
                <p style="font-size:12px;margin:13px 0">Female: <strong>${genderCount("Female")}</strong></p>
                <p style="font-size:12px;margin:13px 0">Male: <strong>${genderCount("Male")}</strong></p>
                <p style="font-size:12px;margin:13px 0">Other: <strong>${genderCount("Other")}</strong></p>
                <p style="font-size:12px;margin:13px 0">Not specified: <strong>${apps.filter(app => !app.gender).length}</strong></p>
            </div>
        </div>
    `;
}

function exportCSV() {
    const headers = [
        "Application ID", "Student Name", "Email", "Phone", "Gender",
        "Course", "10th Percentage", "12th Percentage", "Entrance Score",
        "Status", "Application Date"
    ];

    const rows = data.applications.map(app => [
        app.id, app.name, app.email, app.phone, app.gender,
        app.course, app.tenth, app.twelfth, app.entrance, app.status, app.date
    ]);

    const csv = [headers, ...rows].map(row =>
        row.map(value => '"' + String(value ?? "").replaceAll('"', '""') + '"').join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "AdmitPro_Admission_Report.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
    showToast("CSV report exported successfully.", "success");
}

/* =====================================================
   LOGIN
===================================================== */

function renderLogin(container) {
    container.innerHTML = `
        <div class="login-wrapper" style="min-height:65vh">
            <form class="login-card" id="loginForm">
                <div style="text-align:center;margin-bottom:22px">
                    <div class="brand-icon" style="margin:0 auto 12px">🎓</div>
                    <h2 style="font-size:22px;color:var(--primary)">AdmitPro</h2>
                    <small>College Admission Portal</small>
                </div>
                <h1>Welcome Back!</h1>
                <p>Sign in to manage admission applications.</p>
                <div class="form-group" style="margin-bottom:16px">
                    <label>Email Address</label>
                    <input name="email" type="email" required placeholder="Enter your email">
                </div>
                <div class="form-group" style="margin-bottom:20px">
                    <label>Password</label>
                    <input name="password" type="password" required placeholder="Enter password">
                </div>
                <button class="btn" style="width:100%" type="submit">Login</button>
                <p style="margin-top:18px;font-size:12px;text-align:center">
                    Don't have an account?
                    <a href="#" onclick="setPage('register');return false;" style="color:var(--primary);font-weight:bold">Create Account</a>
                </p>
                <p style="margin-top:12px;font-size:11px;text-align:center">
                    Admin Demo: admin@admitpro.com / admin123
                </p>
            </form>
        </div>
    `;

    document.getElementById("loginForm").addEventListener("submit", event => {
        event.preventDefault();

        const form = Object.fromEntries(new FormData(event.target));
        const email = form.email.trim().toLowerCase();

        const isAdmin = email === "admin@admitpro.com" && form.password === "admin123";

        const registeredUser = data.users.find(user =>
            user.email === email && user.password === form.password
        );

        if (isAdmin || registeredUser) {
            data.loggedIn = true;
            saveData();

            showToast("Login successful! Welcome to AdmitPro.", "success");
            setPage("dashboard");
        } else {
            showToast("Invalid email or password. Please register first.", "error");
        }
    });
}

/* =====================================================
   USER REGISTRATION
===================================================== */

function renderRegister(container) {
    container.innerHTML = `
        <div class="login-wrapper" style="min-height:65vh">
            <form class="login-card" id="registerForm">
                <div style="text-align:center;margin-bottom:20px">
                    <div class="brand-icon" style="margin:0 auto 12px">🎓</div>
                    <h2 style="font-size:22px;color:var(--primary)">AdmitPro</h2>
                    <small>Create your account</small>
                </div>
                <h1>Create Account</h1>
                <p>Register to access the admission portal.</p>
                <div class="form-group" style="margin-bottom:14px">
                    <label>Full Name *</label>
                    <input name="name" type="text" required placeholder="Enter your full name">
                </div>
                <div class="form-group" style="margin-bottom:14px">
                    <label>Email Address *</label>
                    <input name="email" type="email" required placeholder="Enter your email">
                </div>
                <div class="form-group" style="margin-bottom:14px">
                    <label>Password *</label>
                    <input name="password" type="password" required minlength="6" placeholder="Minimum 6 characters">
                </div>
                <div class="form-group" style="margin-bottom:20px">
                    <label>Confirm Password *</label>
                    <input name="confirmPassword" type="password" required minlength="6" placeholder="Re-enter your password">
                </div>
                <button class="btn" style="width:100%" type="submit">Create Account</button>
                <p style="margin-top:18px;font-size:12px;text-align:center">
                    Already have an account?
                    <a href="#" onclick="setPage('login');return false;" style="color:var(--primary);font-weight:bold">Login</a>
                </p>
            </form>
        </div>
    `;

    document.getElementById("registerForm").addEventListener("submit", event => {
        event.preventDefault();

        const form = Object.fromEntries(new FormData(event.target));
        const name = form.name.trim();
        const email = form.email.trim().toLowerCase();
        const password = form.password;

        if (password.length < 6) {
            showToast("Password must contain at least 6 characters.", "error");
            return;
        }

        if (password !== form.confirmPassword) {
            showToast("Passwords do not match. Please try again.", "error");
            return;
        }

        if (email === "admin@admitpro.com") {
            showToast("This email is reserved for the administrator.", "error");
            return;
        }

        const exists = data.users.some(user => user.email === email);

        if (exists) {
            showToast("An account with this email already exists.", "error");
            return;
        }

        data.users.push({
            id: createId("USR"),
            name,
            email,
            password,
            createdAt: new Date().toISOString()
        });

        saveData();

        showToast("Account created successfully! Please login.", "success");
        setPage("login");
    });
}

/* =====================================================
   DARK MODE
===================================================== */

function toggleDarkMode() {
    data.darkMode = !data.darkMode;
    document.body.classList.toggle("dark-mode", data.darkMode);

    const icon = document.querySelector("#darkModeToggle i");

    if (icon) {
        icon.className = data.darkMode ? "fa-solid fa-sun" : "fa-solid fa-moon";
    }

    saveData();
    showToast(data.darkMode ? "Dark mode enabled." : "Light mode enabled.", "info");
}

/* =====================================================
   NOTIFICATIONS
===================================================== */

function showNotifications() {
    if (!data.notifications.length) {
        showToast("No notifications yet.", "info");
        return;
    }

    const messages = data.notifications.slice(0, 8).map(item => {
        item.read = true;
        return item.message;
    });

    saveData();

    showToast(messages.join(" • "), "info", 6000);
}

/* =====================================================
   LOGOUT
===================================================== */

function logout() {
    data.loggedIn = false;
    saveData();

    showToast("You have been logged out successfully.", "success");
    setPage("login");
}

/* =====================================================
   MOBILE SIDEBAR
===================================================== */

function openSidebar() {
    document.querySelector(".sidebar")?.classList.add("open");
    document.querySelector(".sidebar-overlay")?.classList.add("active");
}

function closeSidebar() {
    document.querySelector(".sidebar")?.classList.remove("open");
    document.querySelector(".sidebar-overlay")?.classList.remove("active");
}

/* =====================================================
   INITIALIZATION
===================================================== */

function initializeApp() {
    createToastContainer();

    // Restore saved dark mode
    document.body.classList.toggle("dark-mode", data.darkMode);

    const darkIcon = document.querySelector("#darkModeToggle i");

    if (darkIcon) {
        darkIcon.className = data.darkMode ? "fa-solid fa-sun" : "fa-solid fa-moon";
    }

    // Sidebar navigation
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();

            const requestedPage = link.dataset.page;
            if (requestedPage) setPage(requestedPage);
        });
    });

    // Mobile sidebar controls
    document.getElementById("mobileMenu")?.addEventListener("click", openSidebar);
    document.getElementById("sidebarClose")?.addEventListener("click", closeSidebar);
    document.querySelector(".sidebar-overlay")?.addEventListener("click", closeSidebar);

    // Dark mode button
    document.getElementById("darkModeToggle")?.addEventListener("click", toggleDarkMode);

    // Logout button
    document.getElementById("logoutButton")?.addEventListener("click", logout);

    // Notification button
    document.getElementById("notificationBtn")?.addEventListener("click", showNotifications);

    // Initial page
    setPage(data.loggedIn ? "dashboard" : "login");
}

document.addEventListener("DOMContentLoaded", initializeApp);

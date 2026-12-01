// ==========================================
// FIREBASE IMPORTS
// ==========================================

// Import Firebase configuration
import { auth, db } from "./firebase-config.js";

// Import Firebase Authentication functions
import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// Import Firebase Realtime Database functions
import {
    ref,
    push,
    update,
    remove,
    onValue
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";


// ==========================================
// ADMINISTRATOR AUTHORIZATION
// ==========================================

// UID of approved manually created administrator account
const ADMIN_UID = "n59rUaCO3fVxwpTm7TqRzpjKXLW2";


// ==========================================
// GET HTML ELEMENTS
// ==========================================

// Login elements
const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");
const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");
const userEmail = document.getElementById("userEmail");
const logoutBtn = document.getElementById("logoutBtn");

// Volunteer management elements
// These IDs will be added to LogIn.html
const volunteerForm = document.getElementById("volunteerForm");
const volunteerRows = document.getElementById("volunteerRows");
const crudMessage = document.getElementById("crudMessage");
const cancelEditBtn = document.getElementById("cancelEditBtn");


// ==========================================
// VOLUNTEER DATABASE REFERENCES
// ==========================================

const volunteersRef = ref(db, "volunteers");

const volunteerFields = [
    "fullName",
    "email",
    "phoneNumber",
    "availability",
    "preferredRole",
    "status"
];

let editingId = null;
let volunteerData = {};
let unsubscribeVolunteers = null;


// ==========================================
// ADMINISTRATOR LOGIN
// ==========================================

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get login information
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {

        // Sign in using Firebase Authentication
        await signInWithEmailAndPassword(auth, email, password);

    } catch (error) {

        // Display login error
        authMessage.textContent = error.message;

    }

});


// ==========================================
// MONITOR AUTHENTICATION STATUS
// ==========================================

onAuthStateChanged(auth, function(user) {

    if (user && user.uid === ADMIN_UID) {

        // Administrator successfully authenticated
        authMessage.textContent = "Login successful!";

        userEmail.textContent = user.email;

        authSection.hidden = true;
        dashboardSection.hidden = false;

        // Start reading volunteer records
        startVolunteerListener();

    } else {

        // Hide dashboard from unauthorized users
        authSection.hidden = false;
        dashboardSection.hidden = true;

        // Stop database listener if user is not an administrator
        if (unsubscribeVolunteers) {
            unsubscribeVolunteers();
            unsubscribeVolunteers = null;
        }

        if (user) {

            authMessage.textContent =
                "Access denied. Administrator account required.";

            signOut(auth);

        }

    }

});


// ==========================================
// READ VOLUNTEER RECORDS
// ==========================================

function startVolunteerListener() {

    // Prevent duplicate database listeners
    if (unsubscribeVolunteers) {
        return;
    }

    unsubscribeVolunteers = onValue(
        volunteersRef,

        function(snapshot) {

            // Get volunteer records
            volunteerData = snapshot.val() || {};

            // Display records in the table
            displayVolunteers();

        },

        function(error) {

            console.error("Database read error:", error);

            if (crudMessage) {
                crudMessage.textContent =
                    "Unable to load volunteer records. Please check database permissions.";
            }

        }
    );

}


// ==========================================
// DISPLAY VOLUNTEERS
// ==========================================

function displayVolunteers() {

    // The table will be added to LogIn.html
    if (!volunteerRows) {
        return;
    }

    volunteerRows.innerHTML = "";

    const entries = Object.entries(volunteerData);

    if (entries.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "No volunteer records found.";

        row.appendChild(cell);
        volunteerRows.appendChild(row);

        return;
    }

    entries.forEach(([key, volunteer]) => {

        const row = document.createElement("tr");

        // Display volunteer information
        volunteerFields.forEach((field) => {

            const cell = document.createElement("td");

            cell.textContent = volunteer[field] ?? "";

            row.appendChild(cell);

        });

        // Create Edit button
        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "btn btn-sm btn-warning me-2";
        editButton.dataset.action = "edit";
        editButton.dataset.id = key;

        // Create Delete button
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "btn btn-sm btn-danger";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = key;

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);

        volunteerRows.appendChild(row);

    });

}


// ==========================================
// CREATE AND UPDATE VOLUNTEERS
// ==========================================

if (volunteerForm) {

    volunteerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        // Get volunteer information from the form
        const volunteer = {};

        volunteerFields.forEach((field) => {

            volunteer[field] =
                document.getElementById(field).value.trim();

        });

        // Check required information
        if (volunteerFields.some((field) => !volunteer[field])) {

            if (crudMessage) {
                crudMessage.textContent =
                    "Please complete all volunteer fields.";
            }

            return;

        }

        try {

            if (editingId) {

                // UPDATE existing volunteer
                await update(
                    ref(db, "volunteers/" + editingId),
                    volunteer
                );

                if (crudMessage) {
                    crudMessage.textContent =
                        "Volunteer updated successfully!";
                }

            } else {

                // CREATE new volunteer
                const newVolunteerRef = push(volunteersRef);

                await update(newVolunteerRef, {
                    ...volunteer,
                    createdAt: new Date().toISOString()
                });

                if (crudMessage) {
                    crudMessage.textContent =
                        "Volunteer added successfully!";
                }

            }

            // Reset form after successful operation
            resetVolunteerForm();

        } catch (error) {

            console.error("Volunteer save error:", error);

            if (crudMessage) {
                crudMessage.textContent =
                    "Unable to save volunteer. Please check your permissions and try again.";
            }

        }

    });

}


// ==========================================
// EDIT AND DELETE VOLUNTEERS
// ==========================================

// Handle table button clicks
if (volunteerRows) {

    volunteerRows.addEventListener("click", async function(event) {

        const button = event.target.closest("button[data-action]");

        if (!button) {
            return;
        }

        const key = button.dataset.id;
        const action = button.dataset.action;

        if (action === "edit") {

            editVolunteer(key);

        } else if (action === "delete") {

            await deleteVolunteer(key);

        }

    });

}


// ==========================================
// EDIT VOLUNTEER
// ==========================================

function editVolunteer(key) {

    const volunteer = volunteerData[key];

    if (!volunteer || !volunteerForm) {
        return;
    }

    editingId = key;

    // Fill form with existing volunteer information
    volunteerFields.forEach((field) => {

        document.getElementById(field).value =
            volunteer[field] ?? "";

    });

    if (crudMessage) {
        crudMessage.textContent =
            "Editing volunteer information.";
    }

}


// ==========================================
// DELETE VOLUNTEER
// ==========================================

async function deleteVolunteer(key) {

    const confirmed = confirm(
        "Are you sure you want to delete this volunteer?"
    );

    if (!confirmed) {
        return;
    }

    try {

        await remove(ref(db, "volunteers/" + key));

        if (crudMessage) {
            crudMessage.textContent =
                "Volunteer deleted successfully!";
        }

        // Clear form if the deleted record was being edited
        if (editingId === key) {
            resetVolunteerForm();
        }

    } catch (error) {

        console.error("Volunteer deletion error:", error);

        if (crudMessage) {
            crudMessage.textContent =
                "Unable to delete volunteer. Please try again.";
        }

    }

}


// ==========================================
// RESET VOLUNTEER FORM
// ==========================================

function resetVolunteerForm() {

    if (volunteerForm) {
        volunteerForm.reset();
    }

    editingId = null;

}


// ==========================================
// CANCEL EDITING
// ==========================================

if (cancelEditBtn) {

    cancelEditBtn.addEventListener("click", function() {

        resetVolunteerForm();

        if (crudMessage) {
            crudMessage.textContent = "";
        }

    });

}


// ==========================================
// ADMINISTRATOR LOGOUT
// ==========================================

logoutBtn.addEventListener("click", async function() {

    try {

        await signOut(auth);

    } catch (error) {

        authMessage.textContent = error.message;

    }

});

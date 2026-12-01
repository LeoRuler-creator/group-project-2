import { auth } from "./firebase-config.js";

import { saveVolunteer } from "./database.js";

// Import Firebase Authentication
import {
    createUserWithEmailAndPassword,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// Get registration form elements
const registerForm = document.getElementById("registerForm");
const authMessage = document.getElementById("authMessage");

// Registration Form
registerForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get input values
    const name = document.getElementById("userName").value.trim();
    const email = document.getElementById("userEmail").value.trim();
    const password = document.getElementById("userPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const phone = document.getElementById("userPhone").value.trim();
    const availability = document.getElementById("availability").value;
    const preferredRole = document.getElementById("preferredRole").value;
    
    
    // Check required information
    if (!name || !email || !phone || !availability || !preferredRole) {
        authMessage.textContent = "Please complete all required fields.";
        return;
    }

    // Check if passwords match
    if (password !== confirmPassword) {
        authMessage.textContent = "Passwords do not match.";
        return;
    }

    // Check password length
    if (password.length < 8) {
        authMessage.textContent = "Password must contain at least 8 characters.";
        return;
    }

    // Check phone number
    if (!/^[0-9]{10}$/.test(phone)) {
        authMessage.textContent = "Please enter a valid 10-digit phone number.";
        return;
    }

    try {
        // Create Firebase account
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

        // Save volunteer name to Firebase profile
        await updateProfile(userCredential.user, {
            displayName: name
        });

        // Save volunteer information to database
        await saveVolunteer(
            userCredential.user.uid,
            name,
            email,
            phone,
            availability,
            preferredRole
        );

        authMessage.textContent = "Account created successfully!";

        // Clear registration form
        registerForm.reset();

    } catch (error) {

        // Handle database permission errors
        if (error.message === "You do not have permission to save this volunteer record.") {
            authMessage.textContent = error.message;

        } else if (error.message === "Network error. Please check your connection and try again.") {
            authMessage.textContent = error.message;

        } else {
            // Handle Firebase Authentication errors
            switch (error.code) {
                case "auth/email-already-in-use":
                    authMessage.textContent = "Email is already in use.";
                    break;
                case "auth/invalid-email":
                    authMessage.textContent = "Please enter a valid email address.";
                    break;
                case "auth/weak-password":
                    authMessage.textContent = "Password is too weak.";
                    break;
                default:
                    authMessage.textContent = "An error occurred. Please try again.";
                
                case "auth/network-request-failed":
                    authMessage.textContent = "Network error. Please try again.";
                    break;
            }
        }
    }
});

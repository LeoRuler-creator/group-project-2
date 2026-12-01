import { db } from "./firebase-config.js";

import {
    ref,
    set
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";


// Save volunteer information
export async function saveVolunteer(
    userId,
    name,
    email,
    phone,
    availability,
    preferredRole
) {

    // Create a reference using the volunteer's unique ID
    const volunteerRef = ref(db, "volunteers/" + userId);

    try {

        // Save volunteer information
        await set(volunteerRef, {
            userId: userId,
            fullName: name,
            email: email,
            phoneNumber: phone,
            availability: availability,
            preferredRole: preferredRole,
            status: "Pending",
            createdAt: new Date().toISOString()
        });

    } catch (error) {

        // Display a meaningful database error
        console.error("Database error:", error);

        if (error.code === "PERMISSION_DENIED") {
            throw new Error("You do not have permission to save this volunteer record.");
        }

        if (error.code === "NETWORK_ERROR") {
            throw new Error("Network error. Please check your connection and try again.");
        }

        throw new Error("Unable to save volunteer information. Please try again.");
    }
}


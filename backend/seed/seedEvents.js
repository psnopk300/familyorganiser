const FamilyOrganiser = require('../models/foModel');

const db = new FamilyOrganiser('./data/events.db');

async function seedEvents() {
    const all = await db.getAllEvents();
    if (all.length > 0) {
        console.log(`Database already has ${all.length} events. Skipping seeding.`);
        return;
    }

    console.log("Seeding database with default events...");

    db.addEvent(
        "Gym",
        "2025-09-16",
        "16:15",
        "17:00",
        "Sports Centre",
        "Sports kit, towel, water bottle",
        "Admin1",
        "family_1"
    );

    db.addEvent(
        "Dentist Appointment",
        "2025-09-18",
        "14:00",
        "14:30",
        "Smile Dental Clinic",
        "Appointment card, toothbrush",
        "Admin1",
        "family_1"
    );

    console.log("Seeding complete ✅");
}

seedEvents();


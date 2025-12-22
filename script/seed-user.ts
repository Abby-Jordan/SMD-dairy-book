import { storage } from "../server/storage";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";

async function seed() {
    const email = process.env.SEED_USER_EMAIL || "admin@example.com";
    const password = process.env.SEED_USER_PASSWORD || "password123";
    const name = process.env.SEED_USER_NAME || "Administrator";

    console.log(`Checking for existing user with email: ${email}`);

    try {
        const existing = await storage.getUserByEmail(email);
        if (existing) {
            console.log("User already exists. Skipping seed.");
            process.exit(0);
        }

        console.log(`Creating user: ${name} (${email})`);
        await storage.createUser({
            email,
            password,
            name,
        });

        console.log("User created successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Failed to seed user:", error);
        process.exit(1);
    }
}

seed();

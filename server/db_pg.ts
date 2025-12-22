import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
    console.warn("DATABASE_URL is not set. Postgres connection will not be established.");
}

export const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL || "postgres://user:pass@localhost:5432/db",
    ssl: process.env.DATABASE_URL ? {
        rejectUnauthorized: false
    } : false,
});

export const db = drizzle(pool, { schema });

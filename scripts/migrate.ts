import { defaultDataDir, openDb } from "../src/core/db/client.ts";
import { migrateDb } from "../src/core/db/migrate.ts";

const db = openDb(defaultDataDir());
migrateDb(db);
db.$client.close();
console.log("The database is up to date.");

import { rmSync } from "node:fs";
import { uploadsDir, type AppData } from "../db/client.ts";
import { cvFiles, jobs, profileDraft, profileDraftFiles, profileVersionFiles, profileVersions } from "../db/schema.ts";
import { isExtracting } from "../profile/upload.ts";

/** Every app table, with the tables that point to others first. Add each new table here. */
const TABLES = [jobs, profileDraftFiles, profileDraft, profileVersionFiles, profileVersions, cvFiles];

/** Deletes everything the app stored, also from the free space of the database file. That file and files the app did not write stay. */
export function resetAllData({ db, dataDir }: AppData): { ok: true } | { ok: false; message: string } {
  if (isExtracting()) return { ok: false, message: "An extraction is running. Wait until it ends, then reset. Nothing was deleted." };
  try {
    rmSync(uploadsDir(dataDir), { recursive: true, force: true });
    db.transaction((tx) => {
      for (const table of TABLES) tx.delete(table).run();
    });
    eraseDeletedRows(db);
    return { ok: true };
  } catch (error) {
    console.error("[app-data] the reset failed:", error);
    return { ok: false, message: "The reset did not finish. Run it again to delete the rest." };
  }
}

/** SQLite keeps the content of deleted rows in its files. This rewrites the database without them and empties the write-ahead log. */
function eraseDeletedRows({ $client }: AppData["db"]): void {
  $client.exec("vacuum");
  const [{ busy }] = $client.pragma("wal_checkpoint(truncate)") as [{ busy: number }];
  if (busy) throw new Error("another process is using the database");
}

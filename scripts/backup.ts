import "dotenv/config";

import { google } from "googleapis";
import { exportDataToCSV } from "./exportAssetCSV";
import { Readable } from "stream";
import fs from "fs/promises";
import path from "path";

const keyPath = path.join("scripts", "google.json");

if (!(await fs.stat(keyPath).catch(() => false))) {
  const b64 = process.env.GOOGLE_SERVICE_ACCOUNT;
  if (!b64) throw new Error("Missing GOOGLE_SERVICE_ACCOUNT_B64 in .env");

  const jsonString = Buffer.from(b64, "base64").toString("utf-8");
  await fs.writeFile(keyPath, jsonString);
}

const auth = new google.auth.GoogleAuth({
  keyFile: keyPath,
  scopes: ["https://www.googleapis.com/auth/drive.file"],
});

(async () => {
  try {
    const authClient = await auth.getClient();
    const drive = google.drive({ version: "v3", auth: authClient as any });

    const csvData = await exportDataToCSV();
    const date = new Date().toISOString().split("T")[0];
    const fileName = `backup-${date}.csv`;

    const fileMetadata = {
      name: fileName,
      parents: [process.env.DRIVE_BACKUP_FOLDER_ID],
    };

    const media = {
      mimeType: "text/csv",
      body: Readable.from([csvData]),
    };

    const res = await drive.files.create({
      requestBody: fileMetadata,
      media,
      fields: "id, name, webViewLink",
    });

    console.log("✅ Uploaded to Google Drive:", res.data.webViewLink);
  } catch (err) {
    console.error("❌ Google Drive upload failed:", err);
    process.exit(1);
  }
})();

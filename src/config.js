import fs from "node:fs";
import path from "node:path";

function loadDotEnv() {
  try {
    for (const line of fs.readFileSync(".env", "utf8").split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#") || !t.includes("=")) continue;
      const i = t.indexOf("=");
      const k = t.slice(0, i).trim();
      if (process.env[k] === undefined) process.env[k] = t.slice(i + 1).trim();
    }
  } catch { /* no .env */ }
}

loadDotEnv();

const dataDir = process.env.DATA_DIR || "data";
fs.mkdirSync(dataDir, { recursive: true });

export const config = {
  port: parseInt(process.env.PORT || "8800", 10),
  passcode: process.env.ADMIN_PASSCODE || "open-the-clinic",
  secret: process.env.APP_SECRET || "telehealth-dev-secret-change-me",
  vaultKey: process.env.VAULT_KEY || "",
  dataDir,
  dbPath: path.join(dataDir, "telehealth.db"),
};

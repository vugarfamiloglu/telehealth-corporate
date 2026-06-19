import { config } from "./config.js";
import { initVault } from "./vault.js";
import { initDb } from "./db.js";
import { runSeed } from "./seed.js";
import { createServer } from "./server.js";
import { log } from "./logbus.js";

initVault();
initDb();
runSeed();

const server = createServer();
server.listen(config.port, () => {
  log("info", "server", `TeleHealth Corporate online on :${config.port}`);
  console.log(`\n  TeleHealth Corporate  ->  http://localhost:${config.port}\n  passcode: ${config.passcode}\n`);
});

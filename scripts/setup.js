import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const npmCli = process.env.npm_execpath;
const services = ["server", "client"];

function isPortInUse(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        resolve(true);
      } else {
        reject(error);
      }
    });
    server.once("listening", () => {
      server.close((error) => (error ? reject(error) : resolve(false)));
    });
    server.listen(port, "127.0.0.1");
  });
}

async function install(service) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [npmCli, "ci", "--prefix", path.join(projectRoot, service)],
      {
        cwd: projectRoot,
        stdio: "inherit",
      }
    );

    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `Installing ${service} dependencies failed (${signal || `exit ${code}`}).`
          )
        );
      }
    });
  });
}

try {
  if (!npmCli) {
    throw new Error("Run setup using `npm run setup`.");
  }

  const occupiedPorts = [];
  for (const port of [5000, 5173]) {
    if (await isPortInUse(port)) occupiedPorts.push(port);
  }

  if (occupiedPorts.length > 0) {
    throw new Error(
      `LibTrack port(s) ${occupiedPorts.join(", ")} are in use. Stop running LibTrack terminals with Ctrl+C, then retry npm run setup.`
    );
  }

  for (const service of services) {
    await install(service);
  }
} catch (error) {
  console.error("LibTrack setup failed:", error.message);
  process.exitCode = 1;
}

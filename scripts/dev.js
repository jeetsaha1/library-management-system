import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const serverRoot = path.join(projectRoot, "server");
const clientRoot = path.join(projectRoot, "client");
const node = process.execPath;
const children = new Set();
const requiredDependencies = [
  path.join(serverRoot, "node_modules", "mongoose", "package.json"),
  path.join(serverRoot, "node_modules", "express", "package.json"),
  path.join(serverRoot, "node_modules", "dotenv", "package.json"),
  path.join(serverRoot, "node_modules", "jsonwebtoken", "package.json"),
  path.join(serverRoot, "node_modules", "bcryptjs", "package.json"),
  path.join(clientRoot, "node_modules", "vite", "bin", "vite.js"),
  path.join(clientRoot, "node_modules", "react", "package.json"),
];

function runNode(args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(node, args, { cwd, stdio: "inherit" });

    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `${path.basename(args[0])} failed (${signal || `exit ${code}`}).`
          )
        );
      }
    });
  });
}

function startNode(args, cwd, label) {
  const child = spawn(node, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, FORCE_COLOR: "1" },
  });

  children.add(child);
  child.once("error", (error) => {
    console.error(`${label} failed to start:`, error.message);
    stopChildren(1);
  });
  child.once("exit", (code, signal) => {
    children.delete(child);
    if (!stopping) {
      console.error(`${label} stopped (${signal || `exit ${code}`}).`);
      stopChildren(code || 1);
    }
  });
  return child;
}

let stopping = false;

function stopChildren(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    child.kill("SIGTERM");
  }
  setTimeout(() => process.exit(exitCode), 500);
}

process.once("SIGINT", () => stopChildren(0));
process.once("SIGTERM", () => stopChildren(0));

const missingDependencies = requiredDependencies.filter(
  (dependency) => !existsSync(dependency)
);

if (missingDependencies.length > 0) {
  console.error(
    "LibTrack dependencies are missing or incomplete. Stop any running LibTrack terminals, then run `npm run setup` and retry `npm run dev`."
  );
  process.exitCode = 1;
} else {
  try {
    await runNode(["src/scripts/seedAdmin.js"], serverRoot);
    await runNode(["src/scripts/seedCatalogue.js"], serverRoot);

    console.log("Starting LibTrack API and web client. Press Ctrl+C to stop.");
    startNode(["src/server.js"], serverRoot, "API server");
    startNode(
      ["node_modules/vite/bin/vite.js", "--host", "0.0.0.0"],
      clientRoot,
      "Web client"
    );
  } catch (error) {
    console.error("LibTrack could not start:", error.message);
    process.exitCode = 1;
  }
}

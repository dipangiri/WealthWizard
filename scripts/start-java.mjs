import { spawn } from "node:child_process";
import { delimiter, resolve } from "node:path";

const classpath = [resolve("java-backend/out"), resolve("java-backend/lib/h2.jar")].join(delimiter);
const child = spawn("java", ["-cp", classpath, "App"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

child.on("exit", (code) => process.exit(code ?? 0));

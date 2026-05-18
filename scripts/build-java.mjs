import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import https from "node:https";

const h2Version = "2.3.232";
const h2Path = resolve("java-backend/lib/h2.jar");
const h2Url = `https://repo1.maven.org/maven2/com/h2database/h2/${h2Version}/h2-${h2Version}.jar`;

function download(url, target) {
  mkdirSync(dirname(target), { recursive: true });
  return new Promise((resolvePromise, reject) => {
    const file = createWriteStream(target);
    https
      .get(url, (response) => {
        if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          file.close();
          download(response.headers.location, target).then(resolvePromise, reject);
          return;
        }
        if (response.statusCode !== 200) {
          reject(new Error(`Failed to download ${url}: ${response.statusCode}`));
          return;
        }
        response.pipe(file);
        file.on("finish", () => file.close(resolvePromise));
      })
      .on("error", reject);
  });
}

if (!existsSync(h2Path)) {
  console.log(`Downloading H2 ${h2Version}...`);
  await download(h2Url, h2Path);
}

mkdirSync("java-backend/out", { recursive: true });
const javac = spawnSync("javac", ["-d", "java-backend/out", "java-backend/src/App.java"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (javac.status !== 0) {
  process.exit(javac.status ?? 1);
}

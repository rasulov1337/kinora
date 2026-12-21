import { URL } from "node:url";
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { join, relative, sep } from "node:path";

export const offlineApp = {
  name: "kinora-offline",
  apply: "build",
  async writeBundle({ dir }) {
    const worker = stripTypeScriptTypes(
      await readFile(new URL("./worker.ts", import.meta.url), "utf8"),
    );
    // Include public files as well as Vite's code-split chunks.
    const files = await readdir(dir, { recursive: true, withFileTypes: true });
    const assets = files
      .filter((file) => file.isFile())
      .map((file) =>
        relative(dir, join(file.parentPath, file.name)).split(sep).join("/"),
      )
      .filter(
        (path) =>
          path !== "sw.js" && path !== "robots.txt" && !path.endsWith(".map"),
      )
      .sort();
    const hash = createHash("sha256").update(worker);
    for (const path of assets) {
      hash.update(path).update(await readFile(join(dir, path)));
    }
    await writeFile(
      join(dir, "sw.js"),
      `const revision = "${hash.digest("hex")}";\nconst assets = ${JSON.stringify(assets)};\n${worker}`,
    );
  },
};

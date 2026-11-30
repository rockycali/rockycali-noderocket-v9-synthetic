import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const manifestUrl = new URL("./noderocket-release.json", import.meta.url);

async function readReleaseRevision() {
  try {
    const manifest = JSON.parse(await readFile(manifestUrl, "utf8"));
    if (
      manifest === null ||
      typeof manifest !== "object" ||
      Object.keys(manifest).length !== 3 ||
      manifest.schema !== "noderocket.managed-node-release-manifest" ||
      manifest.version !== 1 ||
      typeof manifest.sourceRevision !== "string" ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(manifest.sourceRevision)
    ) {
      return null;
    }
    return manifest.sourceRevision;
  } catch {
    return null;
  }
}

const revision = await readReleaseRevision();
const port = Number(process.env.PORT ?? "3000");
if (!Number.isInteger(port) || port < 0 || port > 65_535) {
  throw new Error("Invalid synthetic fixture port.");
}

const server = createServer((request, response) => {
  if (request.method !== "GET" || request.url !== "/health/revision") {
    response.writeHead(404).end();
    return;
  }

  const healthy = revision !== null;
  response.writeHead(healthy ? 200 : 503, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(
    healthy ? { status: "healthy", revision } : { status: "unavailable" },
  ));
});

server.listen(port, "127.0.0.1", () => {
  process.stdout.write(JSON.stringify({ port: server.address().port }) + "\n");
});

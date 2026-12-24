// tasks-api: a tiny Node.js API with no dependencies, ready for Kubernetes.
import http from "node:http";
import os from "node:os";

const PORT = Number(process.env.PORT ?? 3000);
const VERSION = process.env.APP_VERSION ?? "dev";
const POD = os.hostname();   // inside Kubernetes, this is the pod's name

const tasks = [
  { id: 1, title: "Write the API", done: true },
  { id: 2, title: "Deploy it to Kubernetes", done: false },
];

// Pretend the app needs 3 seconds to warm up before it can take traffic.
let ready = false;
setTimeout(() => { ready = true; }, 3000);

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body) + "\n");
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  console.log(`${req.method} ${pathname}`);

  if (req.method === "GET" && pathname === "/") {
    return send(res, 200, { app: "tasks-api", version: VERSION, pod: POD });
  }
  if (req.method === "GET" && pathname === "/healthz") {
    return send(res, 200, { status: "ok" });             // liveness: the process works
  }
  if (req.method === "GET" && pathname === "/readyz") {
    return send(res, ready ? 200 : 503, { ready });       // readiness: send me traffic?
  }
  if (req.method === "GET" && pathname === "/tasks") {
    return send(res, 200, { pod: POD, tasks });
  }
  if (req.method === "POST" && pathname === "/tasks") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const { title } = JSON.parse(body);
        if (typeof title !== "string" || title.trim() === "") {
          return send(res, 400, { error: "title is required" });
        }
        const task = { id: tasks.length + 1, title: title.trim(), done: false };
        tasks.push(task);
        send(res, 201, { pod: POD, task });
      } catch {
        send(res, 400, { error: "body must be JSON" });
      }
    });
    return;
  }
  if (req.method === "POST" && pathname === "/crash") {
    send(res, 500, { pod: POD, message: "crashing on purpose" });
    console.error("Simulated crash!");
    return setTimeout(() => process.exit(1), 100);
  }
  send(res, 404, { error: "not found" });
});

server.listen(PORT, () => {
  console.log(`tasks-api ${VERSION} listening on port ${PORT} (pod ${POD})`);
});

// Kubernetes sends SIGTERM before it stops a pod: finish open requests, then exit.
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down");
  server.close(() => process.exit(0));
});

import { Worker } from "worker_threads";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { all, audit, insert, one, run } from "../db.js";
import { listenerEnabled, listenerHost } from "../config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const workerPath = join(__dirname, "worker.js");

const workers = new Map();
let started = false;
let writeChain = Promise.resolve();

const severityWeight = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

function serializePorts(rows) {
  return JSON.stringify(rows.map((row) => Number(row.destination_port)));
}

function queue(task) {
  writeChain = writeChain.then(task).catch((error) => {
    console.error("Ошибка обработки события слушателя:", error);
  });
  return writeChain;
}

export async function startListenerManager() {
  if (!listenerEnabled) {
    console.log("Decoy listener disabled by LISTENER_ENABLED=false");
    return;
  }

  started = true;
  await reloadListeners(null, "STARTUP");
}

export async function stopListenerManager() {
  for (const entry of workers.values()) {
    entry.worker.postMessage({ type: "shutdown" });
  }

  workers.clear();
  started = false;
}

export async function reloadListeners(user = null, action = "RELOAD") {
  if (!listenerEnabled) {
    return [];
  }

  for (const entry of workers.values()) {
    entry.worker.postMessage({ type: "shutdown" });
  }
  workers.clear();

  const services = await all(
    "SELECT * FROM decoy_services WHERE enabled = TRUE ORDER BY listen_port ASC",
  );

  for (const service of services) {
    spawnWorker(service);
  }

  await audit(user, "decoy_services", null, action, null, {
    active_ports: services.map((service) => service.listen_port),
  });

  return listenerStatus();
}

export function listenerStatus() {
  return Array.from(workers.values()).map((entry) => ({
    service_id: entry.service.id,
    name: entry.service.name,
    service_type: entry.service.service_type,
    listen_port: entry.service.listen_port,
    risk_level: entry.service.risk_level,
    state: entry.state,
    message: entry.message,
    started_at: entry.startedAt,
  }));
}

function spawnWorker(service) {
  const worker = new Worker(workerPath, {
    workerData: {
      host: listenerHost,
      service,
    },
  });

  const entry = {
    worker,
    service,
    state: "starting",
    message: "Запуск слушателя",
    startedAt: null,
  };
  workers.set(service.id, entry);

  worker.on("message", (message) => {
    handleWorkerMessage(entry, message);
  });

  worker.on("error", (error) => {
    entry.state = "error";
    entry.message = error.message;
    queue(() =>
      run("UPDATE decoy_services SET last_error = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
        error.message,
        service.id,
      ]),
    );
  });

  worker.on("exit", (code) => {
    if (workers.get(service.id)?.worker === worker && code !== 0) {
      entry.state = "stopped";
      entry.message = `Поток завершен с кодом ${code}`;
    }
  });
}

function handleWorkerMessage(entry, message) {
  if (message.type === "listening") {
    entry.state = "listening";
    entry.message = "Порт ожидает подключения";
    entry.startedAt = new Date().toISOString();
    queue(() =>
      run(
        "UPDATE decoy_services SET last_started_at = CURRENT_TIMESTAMP, last_error = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [entry.service.id],
      ),
    );
    return;
  }

  if (message.type === "error") {
    entry.state = "error";
    entry.message = message.message;
    queue(() =>
      run("UPDATE decoy_services SET last_error = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
        message.message,
        entry.service.id,
      ]),
    );
    return;
  }

  if (message.type === "event") {
    queue(() => recordScanEvent(message));
  }
}

async function recordScanEvent(event) {
  const eventId = await insert(
    `INSERT INTO scan_events
     (service_id, source_ip, source_port, destination_port, service_type, protocol,
      event_type, risk_level, payload_preview, bytes_received, bytes_sent)
     VALUES (?, ?, ?, ?, ?, 'tcp', ?, ?, ?, ?, ?)`,
    [
      event.serviceId,
      event.sourceIp,
      event.sourcePort,
      event.port,
      event.serviceType,
      event.eventType,
      event.riskLevel,
      event.payloadPreview,
      event.bytesReceived || 0,
      event.bytesSent || 0,
    ],
  );

  if (event.eventType === "connection" || event.eventType === "payload") {
    await evaluateRules(event.sourceIp, eventId);
  }
}

async function evaluateRules(sourceIp, eventId) {
  const rules = await all(
    "SELECT * FROM detection_rules WHERE enabled = TRUE ORDER BY severity DESC, min_distinct_ports DESC, min_attempts DESC",
  );

  for (const rule of rules) {
    const stats = await one(
      `SELECT
         COUNT(*)::int AS attempt_count,
         COUNT(DISTINCT destination_port)::int AS distinct_ports,
         MIN(created_at) AS first_seen_at,
         MAX(created_at) AS last_seen_at
       FROM scan_events
       WHERE source_ip = ?
         AND created_at >= CURRENT_TIMESTAMP - (?::int * INTERVAL '1 second')`,
      [sourceIp, rule.window_seconds],
    );

    if (
      Number(stats.attempt_count) < rule.min_attempts ||
      Number(stats.distinct_ports) < rule.min_distinct_ports
    ) {
      continue;
    }

    const ports = await all(
      `SELECT DISTINCT destination_port
       FROM scan_events
       WHERE source_ip = ?
         AND created_at >= CURRENT_TIMESTAMP - (?::int * INTERVAL '1 second')
       ORDER BY destination_port ASC`,
      [sourceIp, rule.window_seconds],
    );

    const matchedPorts = serializePorts(ports);
    const summary = `IP ${sourceIp} выполнил ${stats.attempt_count} подключений к ${stats.distinct_ports} различным портам за ${rule.window_seconds} сек.`;
    const existing = await one(
      "SELECT * FROM scan_alerts WHERE source_ip = ? AND rule_id = ? AND status != 'closed' ORDER BY id DESC LIMIT 1",
      [sourceIp, rule.id],
    );

    if (existing) {
      const severity =
        severityWeight[rule.severity] > severityWeight[existing.severity]
          ? rule.severity
          : existing.severity;
      await run(
        `UPDATE scan_alerts
         SET severity = ?, attempt_count = ?, distinct_ports = ?, matched_ports = ?,
             first_seen_at = ?, last_seen_at = ?, summary = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          severity,
          stats.attempt_count,
          stats.distinct_ports,
          matchedPorts,
          stats.first_seen_at,
          stats.last_seen_at,
          summary,
          existing.id,
        ],
      );
      return;
    }

    const alertId = await insert(
      `INSERT INTO scan_alerts
       (source_ip, rule_id, severity, status, attempt_count, distinct_ports,
        matched_ports, first_seen_at, last_seen_at, summary)
       VALUES (?, ?, ?, 'open', ?, ?, ?, ?, ?, ?)`,
      [
        sourceIp,
        rule.id,
        rule.severity,
        stats.attempt_count,
        stats.distinct_ports,
        matchedPorts,
        stats.first_seen_at,
        stats.last_seen_at,
        summary,
      ],
    );

    await audit(null, "scan_alerts", alertId, "ALERT", { source_event_id: eventId }, {
      source_ip: sourceIp,
      rule: rule.name,
      severity: rule.severity,
    });
    return;
  }
}

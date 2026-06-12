import net from "net";
import { parentPort, workerData } from "worker_threads";

const { service, host } = workerData;
let server;

function normalizeIp(value) {
  if (!value) {
    return "unknown";
  }

  return value.replace(/^::ffff:/, "");
}

function previewPayload(buffer) {
  const text = buffer.toString("utf8", 0, Math.min(buffer.length, 120));
  return text.replace(/[^\x20-\x7EА-Яа-яЁё\r\n\t]/g, ".");
}

function post(message) {
  parentPort?.postMessage({
    serviceId: service.id,
    port: service.listen_port,
    serviceType: service.service_type,
    riskLevel: service.risk_level,
    ...message,
  });
}

function start() {
  server = net.createServer((socket) => {
    const sourceIp = normalizeIp(socket.remoteAddress);
    const sourcePort = socket.remotePort || 0;
    const banner = service.banner || "";
    const bannerBytes = Buffer.byteLength(banner);

    post({
      type: "event",
      eventType: "connection",
      sourceIp,
      sourcePort,
      bytesReceived: 0,
      bytesSent: bannerBytes,
      payloadPreview: null,
    });

    if (banner) {
      setTimeout(() => {
        if (!socket.destroyed) {
          socket.write(banner);
        }
      }, service.response_delay_ms || 0);
    }

    socket.once("data", (chunk) => {
      post({
        type: "event",
        eventType: "payload",
        sourceIp,
        sourcePort,
        bytesReceived: chunk.length,
        bytesSent: bannerBytes,
        payloadPreview: previewPayload(chunk),
      });
    });

    socket.on("error", (error) => {
      post({
        type: "event",
        eventType: "error",
        sourceIp,
        sourcePort,
        bytesReceived: 0,
        bytesSent: 0,
        payloadPreview: error.message,
      });
    });

    setTimeout(() => {
      if (!socket.destroyed) {
        socket.end();
      }
    }, Math.max(1200, (service.response_delay_ms || 0) + 900));
  });

  server.on("error", (error) => {
    post({ type: "error", message: error.message });
  });

  server.listen(service.listen_port, host, () => {
    post({ type: "listening" });
  });
}

parentPort?.on("message", (message) => {
  if (message?.type === "shutdown") {
    if (server) {
      server.close(() => process.exit(0));
    } else {
      process.exit(0);
    }
  }
});

start();

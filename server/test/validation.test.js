import assert from "node:assert/strict";
import test from "node:test";
import {
  registerSchema,
  ruleSchema,
  serviceSchema,
  userUpdateSchema,
} from "../src/validation.js";

test("service schema accepts a valid decoy service", () => {
  const parsed = serviceSchema.parse({
    name: "SSH-приманка",
    service_type: "ssh",
    protocol: "tcp",
    listen_port: "2222",
    enabled: true,
    risk_level: "high",
    banner: "SSH-2.0-OpenSSH_7.2p2 Ubuntu-4ubuntu2.10",
    response_delay_ms: "120",
    notes: "Имитирует старый SSH-сервер.",
  });

  assert.equal(parsed.listen_port, 2222);
  assert.equal(parsed.response_delay_ms, 120);
});

test("rule schema rejects short windows", () => {
  const result = ruleSchema.safeParse({
    name: "Сканирование",
    window_seconds: 5,
    min_attempts: 1,
    min_distinct_ports: 1,
    severity: "high",
    enabled: true,
    description: "Проверка правила.",
  });

  assert.equal(result.success, false);
});

test("register schema requires proper credentials", () => {
  assert.equal(
    registerSchema.safeParse({
      username: "operator1",
      email: "operator1@example.com",
      password: "secret123",
    }).success,
    true,
  );

  assert.equal(
    registerSchema.safeParse({
      username: "bad user",
      email: "bad",
      password: "123",
    }).success,
    false,
  );
});

test("user update schema parses active flags", () => {
  const parsed = userUpdateSchema.parse({
    role: "coordinator",
    is_active: "true",
  });

  assert.equal(parsed.role, "coordinator");
  assert.equal(parsed.is_active, true);
});

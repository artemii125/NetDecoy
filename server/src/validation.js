import { z } from "zod";

export const roles = ["admin", "coordinator", "operator"];
export const serviceTypes = ["ssh", "ftp", "telnet", "http", "https", "rdp", "smb", "custom"];
export const riskLevels = ["low", "medium", "high", "critical"];
export const alertStatuses = ["open", "acknowledged", "closed"];

const text = (min, max) => z.string().trim().min(min).max(max);
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => value || null);

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Логин должен быть не короче 3 символов")
    .max(40, "Логин слишком длинный")
    .regex(/^[A-Za-zА-Яа-яЁё0-9_.-]+$/, "Логин содержит недопустимые символы"),
  email: z.string().trim().email("Некорректный email").max(120),
  password: z.string().min(6, "Пароль должен содержать минимум 6 символов").max(100),
});

export const loginSchema = z.object({
  identity: z.string().trim().min(1, "Укажите логин или email"),
  password: z.string().min(1, "Укажите пароль"),
});

export const serviceSchema = z.object({
  name: text(3, 120),
  service_type: z.enum(serviceTypes),
  protocol: z.enum(["tcp"]).default("tcp"),
  listen_port: z.coerce.number().int().min(1).max(65535),
  enabled: z.coerce.boolean().default(true),
  risk_level: z.enum(riskLevels),
  banner: optionalText(1000),
  response_delay_ms: z.coerce.number().int().min(0).max(10000).default(150),
  notes: optionalText(2000),
});

export const ruleSchema = z.object({
  name: text(3, 120),
  window_seconds: z.coerce.number().int().min(10).max(86400),
  min_attempts: z.coerce.number().int().min(1).max(10000),
  min_distinct_ports: z.coerce.number().int().min(1).max(65535),
  severity: z.enum(riskLevels),
  enabled: z.coerce.boolean().default(true),
  description: optionalText(2000),
});

export const alertUpdateSchema = z.object({
  status: z.enum(alertStatuses),
});

export const userUpdateSchema = z.object({
  role: z.enum(roles),
  is_active: z.coerce.boolean(),
});

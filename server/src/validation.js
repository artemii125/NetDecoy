import { z } from 'zod';

export const roles = ['admin', 'coordinator', 'operator'];
export const accessTypes = ['internal', 'external'];
export const riskLevels = ['low', 'medium', 'high', 'critical'];
export const eventStatuses = ['planned', 'active', 'completed', 'cancelled'];
export const zoneTypes = ['perimeter', 'entry', 'stage', 'backstage', 'evacuation', 'medical', 'parking'];
export const zoneStatuses = ['ready', 'limited', 'closed'];
export const incidentSeverities = ['low', 'medium', 'high', 'critical'];
export const incidentStatuses = ['new', 'in_progress', 'resolved', 'false_alarm'];
export const personnelStatuses = ['scheduled', 'on_shift', 'standby', 'off_shift'];

const optionalText = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((value) => value || null);

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(40),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(120)
});

export const loginSchema = z.object({
  identity: z.string().trim().min(3).max(120),
  password: z.string().min(6).max(120)
});

export const eventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.string().trim().min(2).max(80),
  venue: z.string().trim().min(2).max(140),
  address: z.string().trim().min(5).max(220),
  starts_at: z.string().trim().min(10).max(40),
  ends_at: z.string().trim().min(10).max(40),
  expected_attendance: z.coerce.number().int().min(1).max(500000),
  access_type: z.enum(accessTypes),
  risk_level: z.enum(riskLevels),
  status: z.enum(eventStatuses),
  description: z.string().trim().min(10).max(2000)
});

export const zoneSchema = z.object({
  event_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  zone_type: z.enum(zoneTypes),
  capacity: z.coerce.number().int().min(0).max(500000),
  responsible_unit: z.string().trim().min(2).max(120),
  status: z.enum(zoneStatuses),
  notes: optionalText
});

export const incidentSchema = z.object({
  event_id: z.coerce.number().int().positive(),
  zone_id: z.coerce.number().int().positive().optional().nullable(),
  title: z.string().trim().min(3).max(160),
  incident_type: z.string().trim().min(2).max(80),
  severity: z.enum(incidentSeverities),
  status: z.enum(incidentStatuses),
  reported_at: z.string().trim().min(10).max(40),
  description: z.string().trim().min(10).max(2000),
  response_summary: optionalText,
  assigned_to: z.coerce.number().int().positive().optional().nullable()
});

export const personnelSchema = z.object({
  event_id: z.coerce.number().int().positive(),
  full_name: z.string().trim().min(3).max(120),
  role: z.string().trim().min(2).max(80),
  unit: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(5).max(40),
  shift_start: z.string().trim().min(10).max(40),
  shift_end: z.string().trim().min(10).max(40),
  status: z.enum(personnelStatuses)
});

import {
  alertStatusLabel,
  eventTypeLabel,
  listenerStateLabel,
  riskLabel,
  roleName,
  serviceTypeLabel,
} from "../utils/format.js";

const labels = {
  risk: riskLabel,
  serviceType: serviceTypeLabel,
  alertStatus: alertStatusLabel,
  listenerState: listenerStateLabel,
  eventType: eventTypeLabel,
  role: roleName,
  binary: (value) => (isPositive(value) ? "Включено" : "Отключено"),
  enabled: (value) => (isPositive(value) ? "Включено" : "Отключено"),
  disabled: () => "Отключено",
  userState: (value) => (isPositive(value) ? "Активен" : "Отключен"),
  active: () => "Активен",
  inactive: () => "Отключен",
  severity: riskLabel,
};

function isPositive(value) {
  return value === true || value === "true" || value === "enabled" || value === "active";
}

export default function StatusBadge({ value, kind = "severity" }) {
  const label = labels[kind]?.(value) || value;
  const valueKey = String(value).replace(/\s+/g, "_");
  const classes = ["badge", `badge-${valueKey}`];

  if (
    ["binary", "enabled", "userState", "active"].includes(kind) &&
    isPositive(value)
  ) {
    classes.push("badge-low");
  } else if (["binary", "enabled", "userState", "active", "disabled", "inactive"].includes(kind)) {
    classes.push("badge-closed");
  }

  return <span className={classes.join(" ")}>{label}</span>;
}

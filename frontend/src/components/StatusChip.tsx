import { Chip } from "@mui/material";
import type { EventStatus } from "../api/types";

const MAP: Record<EventStatus, { label: string; color: "default" | "success" | "error" }> = {
  DRAFT: { label: "Draft", color: "default" },
  PUBLISHED: { label: "Published", color: "success" },
  CANCELLED: { label: "Cancelled", color: "error" },
};

export function StatusChip({ status }: { status: EventStatus }) {
  const s = MAP[status];
  return <Chip size="small" label={s.label} color={s.color} variant={status === "DRAFT" ? "outlined" : "filled"} />;
}

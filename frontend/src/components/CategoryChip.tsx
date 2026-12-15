import { Chip, type ChipProps } from "@mui/material";
import { alpha } from "@mui/material/styles";
import type { EventCategory } from "../api/types";
import { CATEGORY_LABELS } from "../lib/format";
import { CATEGORY_STYLE } from "./categoryStyle";

export function CategoryChip({ category, solid = false, ...props }: { category: EventCategory; solid?: boolean } & Omit<ChipProps, "label">) {
  const { color, Icon } = CATEGORY_STYLE[category];
  return (
    <Chip
      icon={<Icon />}
      label={CATEGORY_LABELS[category]}
      size="small"
      {...props}
      sx={{
        color: solid ? "#fff" : color,
        bgcolor: solid ? alpha("#020617", 0.55) : alpha(color, 0.14),
        backdropFilter: solid ? "blur(6px)" : undefined,
        border: "1px solid",
        borderColor: solid ? "rgba(255,255,255,0.18)" : alpha(color, 0.3),
        "& .MuiChip-icon": { color: "inherit", fontSize: 16 },
        ...props.sx,
      }}
    />
  );
}

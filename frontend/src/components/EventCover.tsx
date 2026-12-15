import { useState } from "react";
import { Box } from "@mui/material";
import type { EventItem } from "../api/types";
import { CATEGORY_STYLE } from "./categoryStyle";

/** The organiser's cover image, or a category-coloured artwork when there is none or it fails to load. */
export function EventCover({
  event,
  height,
  zoomOnHover = false,
}: {
  event: Pick<EventItem, "coverImageUrl" | "category" | "title">;
  height: number | Record<string, number>;
  zoomOnHover?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const zoom = zoomOnHover ? { transition: "transform .6s ease", ".MuiCard-root:hover &": { transform: "scale(1.06)" } } : {};
  if (event.coverImageUrl && !failed) {
    return (
      <Box sx={{ height, overflow: "hidden", bgcolor: "action.hover" }}>
        <Box
          component="img"
          src={event.coverImageUrl}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block", ...zoom }}
        />
      </Box>
    );
  }
  const { gradient, Icon } = CATEGORY_STYLE[event.category];
  return (
    <Box aria-hidden sx={{ height, overflow: "hidden", position: "relative", background: gradient }}>
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(circle at 85% 15%, rgba(255,255,255,0.28) 0, transparent 35%), radial-gradient(circle at 10% 110%, rgba(2,6,23,0.45) 0, transparent 50%)",
          ...zoom,
        }}
      />
      <Icon sx={{ position: "absolute", right: "-4%", bottom: "-18%", fontSize: 180, color: "rgba(255,255,255,0.16)", transform: "rotate(-12deg)" }} />
      <Icon sx={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", fontSize: 52, color: "rgba(255,255,255,0.92)" }} />
    </Box>
  );
}

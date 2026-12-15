import { Box, Stack, Typography } from "@mui/material";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import { Link as RouterLink } from "react-router-dom";
import { brand, brandGradient } from "../theme";

/** The EventHub mark and wordmark, linking home. */
export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Stack
      component={RouterLink}
      to="/"
      onClick={onClick}
      direction="row"
      spacing={1}
      sx={{ alignItems: "center", textDecoration: "none", color: "text.primary", mr: 2, flexShrink: 0 }}
    >
      <Box
        aria-hidden
        sx={{
          width: 34,
          height: 34,
          borderRadius: "10px",
          display: "grid",
          placeItems: "center",
          backgroundImage: brandGradient,
          boxShadow: `0 6px 18px -6px ${brand.primary}`,
          color: "#fff",
          transform: "rotate(-6deg)",
        }}
      >
        <ConfirmationNumberIcon sx={{ fontSize: 20 }} />
      </Box>
      <Typography variant="h6" component="span" sx={{ fontWeight: 800, letterSpacing: "-0.03em" }}>
        Event
        <Box component="span" sx={{ background: `linear-gradient(90deg, ${brand.cyan}, ${brand.primary})`, backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent" }}>
          Hub
        </Box>
      </Typography>
    </Stack>
  );
}

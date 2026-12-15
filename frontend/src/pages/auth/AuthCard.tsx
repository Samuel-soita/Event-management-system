import type { ReactNode } from "react";
import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import { useDocumentTitle } from "../../lib/useDocumentTitle";
import { brand, brandGradient } from "../../theme";

const POINTS = ["Free registration for every event", "QR tickets in your account and inbox", "Reminders before your events start", "Host your own events and check guests in"];

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  useDocumentTitle(title);
  return (
    <Card sx={{ maxWidth: 980, mx: "auto", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1.1fr" }, overflow: "hidden", borderRadius: "26px" }}>
      <Box
        aria-hidden
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          justifyContent: "space-between",
          p: 5,
          color: "#fff",
          backgroundImage: `radial-gradient(360px 260px at 100% 0%, ${alpha(brand.pink, 0.5)}, transparent 70%), radial-gradient(300px 260px at 0% 100%, ${alpha(brand.cyan, 0.35)}, transparent 70%), ${brandGradient}`,
        }}
      >
        <Box>
          <Typography variant="overline" sx={{ opacity: 0.85 }}>
            EventHub
          </Typography>
          <Typography variant="h4" component="p" sx={{ mt: 1, lineHeight: 1.15 }}>
            Every great event starts with a ticket.
          </Typography>
        </Box>
        <Stack spacing={1.5} sx={{ mt: 6 }}>
          {POINTS.map((p) => (
            <Stack key={p} direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <CheckCircleRoundedIcon sx={{ color: brand.cyan }} />
              <Typography sx={{ fontWeight: 600 }}>{p}</Typography>
            </Stack>
          ))}
        </Stack>
      </Box>
      <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
        <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {subtitle}
          </Typography>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

import type { ReactNode } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { brandGradient } from "../theme";

export function PageHeader({ title, subtitle, actions, documentTitle }: { title: string; subtitle?: ReactNode; actions?: ReactNode; documentTitle?: string }) {
  useDocumentTitle(documentTitle ?? title);
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "flex-end" }, mb: 4 }}
    >
      <Box>
        <Box aria-hidden sx={{ width: 40, height: 4, borderRadius: "10px", backgroundImage: brandGradient, mb: 1.5 }} />
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 28, md: 36 } }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.75, fontSize: 16 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>{actions}</Stack>}
    </Stack>
  );
}

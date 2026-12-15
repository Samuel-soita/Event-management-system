import { Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { useDocumentTitle } from "../lib/useDocumentTitle";

export function ForbiddenPage() {
  useDocumentTitle("Access denied");
  return (
    <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center", py: 10 }}>
      <Typography variant="h2" component="p" color="primary">
        403
      </Typography>
      <Typography variant="h4" component="h1">
        You do not have access to this page
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 460 }}>
        This area is for organisers or administrators. If you think you should have access, contact an administrator.
      </Typography>
      <Button component={RouterLink} to="/" variant="contained">
        Go home
      </Button>
    </Stack>
  );
}

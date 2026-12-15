import { Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { useDocumentTitle } from "../lib/useDocumentTitle";

export default function NotFoundPage({ message }: { message?: string }) {
  useDocumentTitle("Page not found");
  return (
    <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center", py: 10 }}>
      <Typography variant="h2" component="p" color="primary">
        404
      </Typography>
      <Typography variant="h4" component="h1">
        Page not found
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 460 }}>
        {message ?? "The page you are looking for does not exist or has moved."}
      </Typography>
      <Stack direction="row" spacing={1}>
        <Button component={RouterLink} to="/" variant="contained">
          Go home
        </Button>
        <Button component={RouterLink} to="/events">
          Explore events
        </Button>
      </Stack>
    </Stack>
  );
}

import { Button, Container, Stack, Typography } from "@mui/material";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";

/** Last-resort screen for render errors and failed chunk loads (e.g. after a new deploy). */
export function RouteErrorPage() {
  const error = useRouteError();
  const isChunkError = error instanceof Error && /dynamically imported module|Loading chunk|Importing a module script failed/i.test(error.message);
  const title = isRouteErrorResponse(error) && error.status === 404 ? "Page not found" : "Something went wrong";
  return (
    <Container maxWidth="sm">
      <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center", py: 12 }}>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
        <Typography color="text.secondary">
          {isChunkError
            ? "A newer version of EventHub is available. Reload the page to continue."
            : "An unexpected error occurred. Reloading the page usually fixes it."}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={() => window.location.reload()}>
            Reload
          </Button>
          <Button href="/">Go home</Button>
        </Stack>
      </Stack>
    </Container>
  );
}

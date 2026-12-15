import { useQuery } from "@tanstack/react-query";
import { Alert, Box, Button, Card, CardContent, Divider, Stack, Typography } from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import { QRCodeSVG } from "qrcode.react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { eventsApi, registrationsApi } from "../../api/endpoints";
import { FullPageLoader } from "../../components/FullPageLoader";
import { ErrorState } from "../../components/States";
import { formatDateTime, formatEventWhen } from "../../lib/format";
import { useDocumentTitle } from "../../lib/useDocumentTitle";
import NotFoundPage from "../NotFoundPage";

export default function TicketPage() {
  const { id = "" } = useParams();
  const query = useQuery({ queryKey: ["registrations", "detail", id], queryFn: () => registrationsApi.get(id) });
  useDocumentTitle(query.data ? `Ticket · ${query.data.registration.event.title}` : "Ticket");

  if (query.isLoading) return <FullPageLoader />;
  if (query.error instanceof ApiError && (query.error.status === 404 || query.error.status === 403)) {
    return <NotFoundPage message="We could not find this ticket in your account." />;
  }
  if (query.isError || !query.data) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const r = query.data.registration;
  const e = r.event;
  const valid = r.status === "CONFIRMED" && e.status === "PUBLISHED";

  return (
    <Box sx={{ maxWidth: 520, mx: "auto" }}>
      <Card sx={{ "@media print": { border: "none" } }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
            <Typography variant="overline" color="primary">
              EventHub ticket
            </Typography>
            <Typography variant="h5" component="h1">
              {e.title}
            </Typography>
            <Typography color="text.secondary">{formatEventWhen(e)}</Typography>
            <Typography color="text.secondary">{e.isOnline ? "Online event" : `${e.venue}, ${e.city}, ${e.country}`}</Typography>

            {e.status === "CANCELLED" && <Alert severity="error">This event was cancelled by the organiser.</Alert>}
            {r.status === "CANCELLED" && <Alert severity="warning">You cancelled this registration. This ticket is no longer valid.</Alert>}
            {r.checkedInAt && <Alert severity="success">Checked in {formatDateTime(r.checkedInAt)}</Alert>}

            <Box sx={{ p: 2, bgcolor: "#fff", borderRadius: "10px", border: "1px solid", borderColor: "divider", opacity: valid ? 1 : 0.35 }}>
              <QRCodeSVG value={r.ticketCode} size={200} level="M" aria-label={`QR code for ticket ${r.ticketCode}`} />
            </Box>
            <Typography sx={{ fontFamily: "monospace", fontSize: 28, fontWeight: 800, letterSpacing: 2 }} data-testid="ticket-code">
              {r.ticketCode}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Show this code at the entrance. Issued to {r.attendee.name}.
            </Typography>
            <Divider flexItem />
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", justifyContent: "center", rowGap: 1, "@media print": { display: "none" } }}>
              <Button component={RouterLink} to={`/events/${e.id}`}>
                Event details
              </Button>
              {valid && (
                <Button href={eventsApi.calendarUrl(e.id)}>Add to calendar</Button>
              )}
              {valid && e.onlineUrl && (
                <Button href={e.onlineUrl} target="_blank" rel="noopener noreferrer" variant="outlined">
                  Join online
                </Button>
              )}
              <Button startIcon={<PrintIcon />} onClick={() => window.print()}>
                Print
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
      <Box sx={{ textAlign: "center", mt: 2, "@media print": { display: "none" } }}>
        <Button component={RouterLink} to="/tickets">
          All my tickets
        </Button>
      </Box>
    </Box>
  );
}

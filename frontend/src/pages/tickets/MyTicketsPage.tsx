import { useQuery } from "@tanstack/react-query";
import { Box, Button, Card, CardActionArea, CardContent, Chip, Pagination, Skeleton, Stack, Tab, Tabs, Typography } from "@mui/material";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { registrationsApi } from "../../api/endpoints";
import type { Registration } from "../../api/types";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, ErrorState } from "../../components/States";
import { formatDateTime, formatPlace } from "../../lib/format";

export default function MyTicketsPage() {
  const [params, setParams] = useSearchParams();
  const when = params.get("when") === "past" ? "past" : "upcoming";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const tickets = useQuery({ queryKey: ["registrations", "mine", when, page], queryFn: () => registrationsApi.mine(when, page) });

  return (
    <>
      <PageHeader title="My tickets" subtitle="Everything you have registered for." />
      <Tabs
        value={when}
        onChange={(_e, v: string) => setParams(v === "past" ? { when: "past" } : {}, { replace: true })}
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab label="Upcoming" value="upcoming" />
        <Tab label="Past" value="past" />
      </Tabs>

      {tickets.isError && <ErrorState error={tickets.error} onRetry={() => void tickets.refetch()} />}
      {tickets.isLoading && (
        <Stack spacing={2}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={96} />
          ))}
        </Stack>
      )}
      {tickets.data && tickets.data.items.length === 0 && (
        <EmptyState
          icon={<ConfirmationNumberIcon fontSize="inherit" />}
          title={when === "upcoming" ? "No upcoming tickets" : "No past events yet"}
          description={when === "upcoming" ? "Find something you like and register in one click." : "Events you attend will show up here."}
          action={
            <Button component={RouterLink} to="/events" variant="contained">
              Explore events
            </Button>
          }
        />
      )}
      <Stack spacing={2}>
        {tickets.data?.items.map((r) => <TicketRow key={r.id} registration={r} />)}
      </Stack>
      {tickets.data && tickets.data.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", mt: 3 }}>
          <Pagination
            count={tickets.data.totalPages}
            page={page}
            onChange={(_e, p) => setParams({ ...(when === "past" ? { when } : {}), ...(p > 1 ? { page: String(p) } : {}) })}
          />
        </Stack>
      )}
    </>
  );
}

function TicketRow({ registration: r }: { registration: Registration }) {
  const cancelledEvent = r.event.status === "CANCELLED";
  return (
    <Card>
      <CardActionArea component={RouterLink} to={`/tickets/${r.id}`}>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
            <Box>
              <Typography variant="h6" component="h2">
                {r.event.title}
              </Typography>
              <Typography color="text.secondary">
                {formatDateTime(r.event.startsAt)} · {formatPlace(r.event)}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              {cancelledEvent ? (
                <Chip label="Event cancelled" color="error" />
              ) : r.status === "CANCELLED" ? (
                <Chip label="Registration cancelled" />
              ) : r.checkedInAt ? (
                <Chip label="Checked in" color="success" />
              ) : (
                <Chip label="Confirmed" color="primary" />
              )}
              <Typography sx={{ fontFamily: "monospace", fontWeight: 700 }}>{r.ticketCode}</Typography>
            </Stack>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

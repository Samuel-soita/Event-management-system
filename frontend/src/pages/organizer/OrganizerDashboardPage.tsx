import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Button,
  Card,
  InputAdornment,
  Link,
  MenuItem,
  Pagination,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import EventNoteIcon from "@mui/icons-material/EventNote";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { eventsApi } from "../../api/endpoints";
import type { EventStatus } from "../../api/types";
import { useAuth } from "../../auth/useAuth";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, ErrorState } from "../../components/States";
import { StatusChip } from "../../components/StatusChip";
import { formatDateTime } from "../../lib/format";
import { useDebounced } from "../../lib/useDebounced";

const STATUSES: EventStatus[] = ["DRAFT", "PUBLISHED", "CANCELLED"];

export default function OrganizerDashboardPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const status = STATUSES.includes(params.get("status") as EventStatus) ? (params.get("status") as EventStatus) : undefined;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());

  const list = useQuery({
    queryKey: ["events", "mine", { status, q, page }],
    queryFn: () => eventsApi.mine({ status, q: q || undefined, page, pageSize: 20 }),
    placeholderData: keepPreviousData,
  });

  const setFilter = (next: { status?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (next.status) p.set("status", next.status);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    setParams(p, { replace: true });
  };

  return (
    <>
      <PageHeader
        title={user?.role === "ADMIN" ? "All events" : "My events"}
        subtitle={user?.role === "ADMIN" ? "As an admin you can manage every event on the platform." : "Create, publish and manage your events."}
        actions={
          <Button component={RouterLink} to="/organizer/events/new" variant="contained" startIcon={<AddIcon />}>
            New event
          </Button>
        }
      />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          label="Search by title"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            if (page > 1) setFilter({ status });
          }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
        />
        <TextField select label="Status" value={status ?? ""} onChange={(e) => setFilter({ status: e.target.value })} sx={{ minWidth: 200 }}>
          <MenuItem value="">All statuses</MenuItem>
          <MenuItem value="DRAFT">Drafts</MenuItem>
          <MenuItem value="PUBLISHED">Published</MenuItem>
          <MenuItem value="CANCELLED">Cancelled</MenuItem>
        </TextField>
      </Stack>

      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {list.isLoading && <Skeleton variant="rounded" height={320} />}
      {list.data && list.data.items.length === 0 && (
        <EmptyState
          icon={<EventNoteIcon fontSize="inherit" />}
          title={status || q ? "No events match" : "You have not created any events yet"}
          description={status || q ? "Try a different filter." : "Create your first event. You can save it as a draft and publish when it is ready."}
          action={
            !status && !q ? (
              <Button component={RouterLink} to="/organizer/events/new" variant="contained">
                Create an event
              </Button>
            ) : undefined
          }
        />
      )}
      {list.data && list.data.items.length > 0 && (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Event</TableCell>
                  <TableCell>Starts</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Registered</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {list.data.items.map((e) => {
                  const ended = new Date(e.endsAt) <= new Date();
                  return (
                    <TableRow key={e.id} hover>
                      <TableCell>
                        <Link component={RouterLink} to={`/events/${e.id}`} underline="hover" sx={{ fontWeight: 600 }}>
                          {e.title}
                        </Link>
                        {user?.role === "ADMIN" && (
                          <Typography variant="body2" color="text.secondary">
                            by {e.organizer.name}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTime(e.startsAt)}</TableCell>
                      <TableCell>
                        <StatusChip status={e.status} />
                      </TableCell>
                      <TableCell align="right">
                        {e.registeredCount}
                        {e.capacity !== null && ` / ${e.capacity}`}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        {e.status !== "CANCELLED" && !ended && (
                          <Button size="small" component={RouterLink} to={`/organizer/events/${e.id}/edit`}>
                            Edit
                          </Button>
                        )}
                        {e.status !== "DRAFT" && (
                          <Button size="small" component={RouterLink} to={`/organizer/events/${e.id}/attendees`}>
                            Attendees
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
      {list.data && list.data.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", mt: 3 }}>
          <Pagination count={list.data.totalPages} page={page} onChange={(_e, p) => setFilter({ status, page: p })} />
        </Stack>
      )}
    </>
  );
}

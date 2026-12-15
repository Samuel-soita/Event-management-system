import { useState, type FormEvent } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  InputAdornment,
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
import DownloadIcon from "@mui/icons-material/Download";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import SearchIcon from "@mui/icons-material/Search";
import { Link as RouterLink, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { eventsApi } from "../../api/endpoints";
import { useAuth } from "../../auth/useAuth";
import { FullPageLoader } from "../../components/FullPageLoader";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, ErrorState } from "../../components/States";
import { useToast } from "../../components/Toast";
import { errorMessage } from "../../lib/errors";
import { formatDateTime, formatEventWhen } from "../../lib/format";
import { useDebounced } from "../../lib/useDebounced";
import { ForbiddenPage } from "../ForbiddenPage";
import NotFoundPage from "../NotFoundPage";

export default function AttendeesPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [code, setCode] = useState("");
  const [lastCheckIn, setLastCheckIn] = useState<{ ok: boolean; message: string } | null>(null);
  const q = useDebounced(search.trim());

  const event = useQuery({ queryKey: ["event", id, user?.id ?? "anon"], queryFn: () => eventsApi.get(id) });
  const canManage = event.data?.event.canManage === true;
  const attendees = useQuery({
    queryKey: ["event", id, "attendees", { q, status, page }],
    queryFn: () => eventsApi.attendees(id, { q: q || undefined, status: status || undefined, page, pageSize: 50 }),
    enabled: canManage,
    placeholderData: keepPreviousData,
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["event", id] });
  const checkIn = useMutation({
    mutationFn: (ticketCode: string) => eventsApi.checkIn(id, ticketCode),
    onSuccess: async (res) => {
      setLastCheckIn({ ok: true, message: `${res.attendee.user.name} checked in (${res.attendee.ticketCode}).` });
      setCode("");
      await refresh();
    },
    onError: (e) => setLastCheckIn({ ok: false, message: errorMessage(e) }),
  });
  const undo = useMutation({
    mutationFn: (registrationId: string) => eventsApi.undoCheckIn(id, registrationId),
    onSuccess: async () => {
      toast("Check-in undone.", "info");
      await refresh();
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });
  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      await eventsApi.exportAttendees(id);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setExporting(false);
    }
  };

  if (event.isLoading) return <FullPageLoader />;
  if (event.error instanceof ApiError && event.error.status === 404) return <NotFoundPage message="This event does not exist." />;
  if (event.isError || !event.data) return <ErrorState error={event.error} onRetry={() => void event.refetch()} />;
  if (!canManage) return <ForbiddenPage />;

  const e = event.data.event;
  const summary = attendees.data?.summary;
  const onCheckIn = (ev: FormEvent) => {
    ev.preventDefault();
    if (code.trim()) checkIn.mutate(code.trim());
  };

  return (
    <>
      <PageHeader
        title="Attendees"
        documentTitle={`Attendees · ${e.title}`}
        subtitle={
          <>
            <RouterLink to={`/events/${e.id}`}>{e.title}</RouterLink> · {formatEventWhen(e)}
          </>
        }
        actions={
          <Button startIcon={<DownloadIcon />} onClick={() => void exportCsv()} disabled={exporting} variant="outlined">
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        }
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: "Registered", value: summary?.confirmed },
          { label: "Checked in", value: summary?.checkedIn },
          { label: "Cancelled", value: summary?.cancelled },
          { label: "Capacity", value: e.capacity ?? "Unlimited" },
        ].map((s) => (
          <Grid key={s.label} size={{ xs: 6, md: 3 }}>
            <Card>
              <CardContent>
                <Typography color="text.secondary" variant="body2">
                  {s.label}
                </Typography>
                <Typography variant="h4" component="p">
                  {s.value ?? "–"}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {e.status === "PUBLISHED" && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" component="h2" gutterBottom>
              Check in
            </Typography>
            <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={1} onSubmit={onCheckIn}>
              <TextField
                label="Ticket code"
                placeholder="EH-ABCD-EFGH"
                value={code}
                onChange={(ev) => setCode(ev.target.value.toUpperCase())}
                autoComplete="off"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><QrCodeScannerIcon /></InputAdornment> }, htmlInput: { "aria-label": "Ticket code" } }}
              />
              <Button type="submit" variant="contained" disabled={!code.trim() || checkIn.isPending} sx={{ minWidth: 140 }}>
                {checkIn.isPending ? "Checking…" : "Check in"}
              </Button>
            </Stack>
            {lastCheckIn && (
              <Alert severity={lastCheckIn.ok ? "success" : "error"} sx={{ mt: 2 }} role="status">
                {lastCheckIn.message}
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          label="Search name, email or code"
          value={search}
          onChange={(ev) => {
            setSearch(ev.target.value);
            setPage(1);
          }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
        />
        <TextField
          select
          label="Status"
          value={status}
          onChange={(ev) => {
            setStatus(ev.target.value);
            setPage(1);
          }}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="CONFIRMED">Registered</MenuItem>
          <MenuItem value="CHECKED_IN">Checked in</MenuItem>
          <MenuItem value="CANCELLED">Cancelled</MenuItem>
        </TextField>
      </Stack>

      {attendees.isError && <ErrorState error={attendees.error} onRetry={() => void attendees.refetch()} />}
      {attendees.isLoading && <Skeleton variant="rounded" height={240} />}
      {attendees.data && attendees.data.items.length === 0 && (
        <EmptyState title={q || status ? "No attendees match" : "No registrations yet"} description={q || status ? "Try another search." : "Share the event page to get people registered."} />
      )}
      {attendees.data && attendees.data.items.length > 0 && (
        <Card>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Ticket</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Registered</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {attendees.data.items.map((a) => (
                  <TableRow key={a.id} hover>
                    <TableCell>{a.user.name}</TableCell>
                    <TableCell>{a.user.email}</TableCell>
                    <TableCell sx={{ fontFamily: "monospace" }}>{a.ticketCode}</TableCell>
                    <TableCell>
                      {a.status === "CANCELLED" ? (
                        <Chip size="small" label="Cancelled" />
                      ) : a.checkedInAt ? (
                        <Chip size="small" color="success" label={`Checked in ${formatDateTime(a.checkedInAt)}`} />
                      ) : (
                        <Chip size="small" color="primary" variant="outlined" label="Registered" />
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDateTime(a.createdAt)}</TableCell>
                    <TableCell align="right">
                      {a.status === "CONFIRMED" && e.status === "PUBLISHED" && !a.checkedInAt && (
                        <Button size="small" onClick={() => checkIn.mutate(a.ticketCode)} disabled={checkIn.isPending}>
                          Check in
                        </Button>
                      )}
                      {a.checkedInAt && (
                        <Button size="small" color="inherit" onClick={() => undo.mutate(a.id)} disabled={undo.isPending}>
                          Undo
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
      {attendees.data && attendees.data.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", mt: 3 }}>
          <Pagination count={attendees.data.totalPages} page={page} onChange={(_e, p) => setPage(p)} />
        </Stack>
      )}
    </>
  );
}

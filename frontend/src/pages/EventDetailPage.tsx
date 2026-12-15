import { useState, type ReactNode } from "react";
import { alpha } from "@mui/material/styles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  LinearProgress,
  Link,
  Stack,
  Typography,
} from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import PlaceIcon from "@mui/icons-material/Place";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import LinkIcon from "@mui/icons-material/Link";
import ShareIcon from "@mui/icons-material/Share";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { eventsApi } from "../api/endpoints";
import type { EventItem } from "../api/types";
import { useAuth } from "../auth/useAuth";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { CategoryChip } from "../components/CategoryChip";
import { EventCover } from "../components/EventCover";
import { FullPageLoader } from "../components/FullPageLoader";
import { ErrorState } from "../components/States";
import { useToast } from "../components/Toast";
import { errorMessage } from "../lib/errors";
import { REGISTRATION_STATE_LABELS, formatDateTime, formatEventWhen } from "../lib/format";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { brand } from "../theme";
import NotFoundPage from "./NotFoundPage";
import { ReviewsSection } from "./event/ReviewsSection";

type Dialog = "unregister" | "cancelEvent" | "deleteEvent" | null;

export default function EventDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["event", id, user?.id ?? "anon"], queryFn: () => eventsApi.get(id) });
  useDocumentTitle(query.data?.event.title ?? "Event");

  if (query.isLoading) return <FullPageLoader />;
  if (query.error instanceof ApiError && query.error.status === 404) {
    return <NotFoundPage message="This event does not exist, or it has not been published yet." />;
  }
  if (query.isError || !query.data) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return <EventDetail event={query.data.event} />;
}

function EventDetail({ event }: { event: EventItem }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<Dialog>(null);

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["event", event.id] }),
      qc.invalidateQueries({ queryKey: ["events"] }),
      qc.invalidateQueries({ queryKey: ["registrations"] }),
      qc.invalidateQueries({ queryKey: ["notifications"] }),
    ]);

  const onError = (e: unknown) => {
    toast(errorMessage(e), "error");
    void refresh();
  };

  const registerMut = useMutation({
    mutationFn: () => eventsApi.register(event.id),
    onSuccess: async (res) => {
      await refresh();
      toast("You're registered! Your ticket is ready.");
      navigate(`/tickets/${res.registration.id}`);
    },
    onError,
  });
  const unregisterMut = useMutation({
    mutationFn: () => eventsApi.unregister(event.id),
    onSuccess: async () => {
      setDialog(null);
      await refresh();
      toast("Your registration has been cancelled.", "info");
    },
    onError: (e) => {
      setDialog(null);
      onError(e);
    },
  });
  const publishMut = useMutation({
    mutationFn: () => eventsApi.publish(event.id),
    onSuccess: async () => {
      await refresh();
      toast("Event published. People can now register.");
    },
    onError,
  });
  const cancelMut = useMutation({
    mutationFn: (reason: string) => eventsApi.cancel(event.id, reason.trim() || undefined),
    onSuccess: async () => {
      setDialog(null);
      await refresh();
      toast("Event cancelled. Attendees have been notified.", "info");
    },
    onError: (e) => {
      setDialog(null);
      onError(e);
    },
  });
  const deleteMut = useMutation({
    mutationFn: () => eventsApi.remove(event.id),
    onSuccess: async () => {
      setDialog(null);
      qc.removeQueries({ queryKey: ["event", event.id] });
      await qc.invalidateQueries({ queryKey: ["events"] });
      toast("Event deleted.", "info");
      navigate("/organizer");
    },
    onError: (e) => {
      setDialog(null);
      onError(e);
    },
  });

  const reg = event.myRegistration;
  const going = reg?.status === "CONFIRMED";
  const isPublished = event.status === "PUBLISHED";
  const fill = event.capacity ? Math.min(100, Math.round((event.registeredCount / event.capacity) * 100)) : null;
  const notEnded = new Date(event.endsAt) > new Date();

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: event.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast("Link copied to clipboard.");
    } catch {
      // Share sheet dismissed or clipboard blocked: nothing to do.
    }
  };

  return (
    <>
      {event.status === "CANCELLED" && (
        <Alert severity="error" sx={{ mb: 3 }}>
          This event has been cancelled{event.cancelledAt ? ` (${formatDateTime(event.cancelledAt)})` : ""}.
        </Alert>
      )}
      {event.status === "DRAFT" && (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
          action={
            event.canManage ? (
              <Button color="inherit" size="small" onClick={() => publishMut.mutate()} disabled={publishMut.isPending}>
                Publish now
              </Button>
            ) : undefined
          }
        >
          This is a draft. Only you and administrators can see it.
        </Alert>
      )}

      <Box sx={{ position: "relative", borderRadius: { xs: "22px", md: "30px" }, overflow: "hidden", mb: 4, border: "1px solid", borderColor: "divider" }}>
        <EventCover event={event} height={{ xs: 300, md: 400 }} />
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(2,6,23,0.05) 0%, rgba(2,6,23,0.35) 45%, rgba(2,6,23,0.92) 100%)",
          }}
        />
        <Stack spacing={1.5} sx={{ position: "absolute", left: 0, right: 0, bottom: 0, p: { xs: 2.5, md: 5 }, color: "#fff" }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
            <CategoryChip category={event.category} solid size="medium" />
            {event.isFeatured && <Chip label="Featured" sx={{ bgcolor: "#fbbf24", color: "#1f1300" }} />}
            {event.registrationState !== "OPEN" && (
              <Chip label={REGISTRATION_STATE_LABELS[event.registrationState]} sx={{ color: "#fff", bgcolor: "rgba(2,6,23,0.55)", border: "1px solid rgba(255,255,255,0.2)" }} />
            )}
          </Stack>
          <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 28, sm: 36, md: 48 }, lineHeight: 1.1, maxWidth: 900, textShadow: "0 2px 24px rgba(0,0,0,0.4)" }}>
            {event.title}
          </Typography>
          <Typography sx={{ color: "#cbd5e1" }}>Organised by {event.organizer.name}</Typography>
        </Stack>
      </Box>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={3}>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              <InfoTile icon={<CalendarMonthIcon />} label="Date and time">
                {formatEventWhen(event)}
              </InfoTile>
              <InfoTile icon={<PlaceIcon />} label={event.isOnline ? "Where" : "Venue"}>
                {event.isOnline ? (
                  "Online event"
                ) : (
                  <Link
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue}, ${event.city}, ${event.country}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="hover"
                  >
                    {event.venue}, {event.city}, {event.country}
                  </Link>
                )}
              </InfoTile>
            </Box>
            <Typography variant="h5" component="h2">
              About this event
            </Typography>
            <Typography sx={{ whiteSpace: "pre-wrap", lineHeight: 1.8, fontSize: 16.5, color: "text.secondary" }}>{event.description}</Typography>
            {event.tags.length > 0 && (
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                {event.tags.map((t) => (
                  <Chip key={t} label={`#${t}`} size="small" variant="outlined" component={RouterLink} to={`/events?q=${encodeURIComponent(t)}`} clickable />
                ))}
              </Stack>
            )}
            <Divider />
            <ReviewsSection event={event} />
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={2} sx={{ position: { md: "sticky" }, top: { md: 96 } }}>
            <Card sx={{ borderColor: alpha(brand.primary, 0.4), boxShadow: `0 30px 60px -40px ${brand.primary}` }}>
              <CardContent>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="h6" component="h2">
                      {event.capacity === null
                        ? `${event.registeredCount} going`
                        : event.spotsLeft === 0
                          ? "Sold out"
                          : `${event.spotsLeft} of ${event.capacity} places left`}
                    </Typography>
                    {fill !== null && <LinearProgress variant="determinate" value={fill} sx={{ mt: 1.5, height: 8 }} aria-label="Places taken" />}
                    {event.registrationDeadline && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        Registration closes {formatDateTime(event.registrationDeadline)}
                      </Typography>
                    )}
                  </Box>

                  {going && reg ? (
                    <Stack spacing={1}>
                      <Alert icon={<EventAvailableIcon />} severity="success">
                        You're going{reg.checkedInAt ? " — checked in" : ""}. Ticket <strong>{reg.ticketCode}</strong>
                      </Alert>
                      <Button component={RouterLink} to={`/tickets/${reg.id}`} variant="contained">
                        View ticket
                      </Button>
                      {event.onlineUrl && (
                        <Button href={event.onlineUrl} target="_blank" rel="noopener noreferrer" startIcon={<LinkIcon />} variant="outlined">
                          Join online
                        </Button>
                      )}
                      {event.registrationState === "OPEN" || event.registrationState === "FULL" || event.registrationState === "DEADLINE_PASSED" ? (
                        !reg.checkedInAt && (
                          <Button color="error" onClick={() => setDialog("unregister")}>
                            Cancel my registration
                          </Button>
                        )
                      ) : null}
                    </Stack>
                  ) : event.canManage ? (
                    <Typography color="text.secondary">You manage this event.</Typography>
                  ) : event.registrationState === "OPEN" ? (
                    user ? (
                      <Button variant="contained" size="large" onClick={() => registerMut.mutate()} disabled={registerMut.isPending}>
                        {registerMut.isPending ? "Registering…" : "Register — free"}
                      </Button>
                    ) : (
                      <Button component={RouterLink} to={`/login?next=${encodeURIComponent(`/events/${event.id}`)}`} variant="contained" size="large">
                        Sign in to register
                      </Button>
                    )
                  ) : (
                    <Button variant="contained" size="large" disabled>
                      {REGISTRATION_STATE_LABELS[event.registrationState]}
                    </Button>
                  )}

                  <Stack direction="row" spacing={1}>
                    {isPublished && notEnded && (
                      <Button href={eventsApi.calendarUrl(event.id)} startIcon={<CalendarMonthIcon />} size="small">
                        Add to calendar
                      </Button>
                    )}
                    <Button onClick={() => void share()} startIcon={<ShareIcon />} size="small">
                      Share
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>

            {event.canManage && (
              <Card>
                <CardContent>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
                    Manage event
                  </Typography>
                  <Stack spacing={1}>
                    {event.status !== "CANCELLED" && notEnded && (
                      <Button component={RouterLink} to={`/organizer/events/${event.id}/edit`} variant="outlined">
                        Edit details
                      </Button>
                    )}
                    {event.status !== "DRAFT" && (
                      <Button component={RouterLink} to={`/organizer/events/${event.id}/attendees`} variant="outlined">
                        Attendees &amp; check-in
                      </Button>
                    )}
                    {event.status === "DRAFT" && (
                      <Button variant="contained" onClick={() => publishMut.mutate()} disabled={publishMut.isPending}>
                        Publish
                      </Button>
                    )}
                    {event.status !== "CANCELLED" && notEnded && (
                      <Button color="warning" onClick={() => setDialog("cancelEvent")}>
                        Cancel event
                      </Button>
                    )}
                    {(event.status !== "PUBLISHED" || event.registeredCount === 0) && (
                      <Button color="error" onClick={() => setDialog("deleteEvent")}>
                        Delete event
                      </Button>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            )}
          </Stack>
        </Grid>
      </Grid>

      <ConfirmDialog
        open={dialog === "unregister"}
        title="Cancel your registration?"
        description="Your ticket will stop working and your place will go to someone else. You can register again while places remain."
        confirmLabel="Cancel registration"
        destructive
        busy={unregisterMut.isPending}
        onConfirm={() => unregisterMut.mutate()}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "cancelEvent"}
        title="Cancel this event?"
        description={`Everyone registered (${event.registeredCount}) will be notified. This cannot be undone.`}
        confirmLabel="Cancel event"
        destructive
        busy={cancelMut.isPending}
        input={{ label: "Reason (optional, shared with attendees)", multiline: true }}
        onConfirm={(reason) => cancelMut.mutate(reason)}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "deleteEvent"}
        title="Delete this event?"
        description="The event and its registrations will be removed permanently."
        confirmLabel="Delete event"
        destructive
        busy={deleteMut.isPending}
        onConfirm={() => deleteMut.mutate()}
        onClose={() => setDialog(null)}
      />
    </>
  );
}

function InfoTile({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ p: 2, borderRadius: "18px", border: "1px solid", borderColor: "divider", bgcolor: "background.paper", alignItems: "flex-start" }}>
      <Box sx={{ width: 40, height: 40, borderRadius: "12px", display: "grid", placeItems: "center", flexShrink: 0, color: "#fff", backgroundImage: `linear-gradient(135deg, ${brand.primary}, ${brand.accent})` }}>
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          {label}
        </Typography>
        <Typography sx={{ fontWeight: 600 }}>{children}</Typography>
      </Box>
    </Stack>
  );
}

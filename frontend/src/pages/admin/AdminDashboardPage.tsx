import { useQuery } from "@tanstack/react-query";
import { Button, Card, CardContent, Grid, LinearProgress, Link, Skeleton, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { adminApi } from "../../api/endpoints";
import { PageHeader } from "../../components/PageHeader";
import { ErrorState } from "../../components/States";
import { formatDateTime } from "../../lib/format";

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Typography color="text.secondary" variant="body2">
          {label}
        </Typography>
        <Typography variant="h4" component="p">
          {value}
        </Typography>
        {hint && (
          <Typography variant="body2" color="text.secondary">
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const stats = useQuery({ queryKey: ["admin", "stats"], queryFn: adminApi.stats });
  const s = stats.data;

  return (
    <>
      <PageHeader
        title="Admin dashboard"
        subtitle="Platform activity at a glance."
        actions={
          <>
            <Button component={RouterLink} to="/admin/users" variant="contained">
              Manage users
            </Button>
            <Button component={RouterLink} to="/organizer">
              All events
            </Button>
          </>
        }
      />
      {stats.isError && <ErrorState error={stats.error} onRetry={() => void stats.refetch()} />}
      {stats.isLoading && <Skeleton variant="rounded" height={320} />}
      {s && (
        <Stack spacing={3}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat label="Users" value={s.users.total} hint={`+${s.users.newLast30Days} in the last 30 days`} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat label="Organisers" value={s.users.byRole.ORGANIZER} hint={`${s.users.byRole.ADMIN} admins`} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat label="Upcoming events" value={s.events.upcoming} hint={`${s.events.byStatus.DRAFT} drafts · ${s.events.byStatus.CANCELLED} cancelled`} />
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Stat label="Active registrations" value={s.registrations.confirmed} hint={`${s.registrations.checkedIn} checked in · +${s.registrations.newLast30Days} in 30 days`} />
            </Grid>
          </Grid>
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                Most popular upcoming events
              </Typography>
              {s.topUpcomingEvents.length === 0 ? (
                <Typography color="text.secondary">No upcoming events yet.</Typography>
              ) : (
                <Stack spacing={2}>
                  {s.topUpcomingEvents.map((e) => (
                    <Stack key={e.id} spacing={0.5}>
                      <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
                        <Link component={RouterLink} to={`/events/${e.id}`} underline="hover" sx={{ fontWeight: 600 }}>
                          {e.title}
                        </Link>
                        <Typography color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                          {e.registeredCount}
                          {e.capacity !== null ? ` / ${e.capacity}` : " registered"}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {formatDateTime(e.startsAt)}
                      </Typography>
                      {e.capacity !== null && (
                        <LinearProgress variant="determinate" value={Math.min(100, (e.registeredCount / e.capacity) * 100)} sx={{ height: 6, borderRadius: "14px" }} />
                      )}
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Stack>
      )}
    </>
  );
}

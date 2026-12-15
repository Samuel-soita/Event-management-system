import type { ReactNode } from "react";
import { Grid } from "@mui/material";
import type { EventItem } from "../api/types";
import { EventCard, EventCardSkeleton } from "./EventCard";

export function EventGrid({ events, loading, skeletons = 6, empty }: { events?: EventItem[]; loading?: boolean; skeletons?: number; empty?: ReactNode }) {
  if (loading) {
    return (
      <Grid container spacing={3}>
        {Array.from({ length: skeletons }, (_, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
            <EventCardSkeleton />
          </Grid>
        ))}
      </Grid>
    );
  }
  if (!events || events.length === 0) return <>{empty}</>;
  return (
    <Grid container spacing={3}>
      {events.map((event) => (
        <Grid key={event.id} size={{ xs: 12, sm: 6, md: 4 }}>
          <EventCard event={event} />
        </Grid>
      ))}
    </Grid>
  );
}

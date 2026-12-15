import dayjs from "dayjs";
import { Box, Card, CardActionArea, CardContent, Chip, LinearProgress, Skeleton, Stack, Typography } from "@mui/material";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import ScheduleIcon from "@mui/icons-material/Schedule";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import { Link as RouterLink } from "react-router-dom";
import type { EventItem } from "../api/types";
import { REGISTRATION_STATE_LABELS, formatPlace } from "../lib/format";
import { brandGradient } from "../theme";
import { CategoryChip } from "./CategoryChip";
import { EventCover } from "./EventCover";

const COVER = 172;

function DateBadge({ iso }: { iso: string }) {
  const d = dayjs(iso);
  return (
    <Box
      sx={{
        position: "absolute",
        top: 12,
        left: 12,
        width: 54,
        textAlign: "center",
        borderRadius: "14px",
        overflow: "hidden",
        bgcolor: "rgba(2,6,23,0.72)",
        backdropFilter: "blur(8px)",
        color: "#fff",
        border: "1px solid rgba(255,255,255,0.14)",
      }}
    >
      <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.12em", py: 0.25, backgroundImage: brandGradient }}>
        {d.format("MMM").toUpperCase()}
      </Typography>
      <Typography sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1.3, fontFamily: "Plus Jakarta Sans Variable, sans-serif" }}>{d.format("D")}</Typography>
    </Box>
  );
}

export function EventCard({ event }: { event: EventItem }) {
  const closed = event.registrationState !== "OPEN";
  const fill = event.capacity ? Math.min(100, Math.round((event.registeredCount / event.capacity) * 100)) : null;
  return (
    <Card
      data-testid="event-card"
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        transition: "transform .25s ease, box-shadow .25s ease, border-color .25s ease",
        "&:hover": { transform: "translateY(-4px)", borderColor: "primary.main", boxShadow: "0 24px 48px -24px rgba(67,97,238,0.55)" },
      }}
    >
      <CardActionArea component={RouterLink} to={`/events/${event.id}`} sx={{ flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "stretch" }}>
        <Box sx={{ position: "relative" }}>
          <EventCover event={event} height={COVER} zoomOnHover />
          <DateBadge iso={event.startsAt} />
          <Stack direction="row" spacing={0.75} sx={{ position: "absolute", top: 12, right: 12 }}>
            {event.isFeatured && (
              <Chip icon={<StarRoundedIcon />} label="Featured" size="small" sx={{ bgcolor: "#fbbf24", color: "#1f1300", "& .MuiChip-icon": { color: "inherit" } }} />
            )}
          </Stack>
          <Box sx={{ position: "absolute", left: 12, bottom: 12 }}>
            <CategoryChip category={event.category} solid />
          </Box>
        </Box>
        <CardContent sx={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 1.25, p: 2.5 }}>
          <Typography
            variant="h6"
            component="h3"
            sx={{ lineHeight: 1.3, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
          >
            {event.title}
          </Typography>
          <Stack spacing={0.5} sx={{ color: "text.secondary" }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <ScheduleIcon sx={{ fontSize: 18 }} />
              <Typography variant="body2">{dayjs(event.startsAt).format("ddd, D MMM YYYY · HH:mm")}</Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
              <PlaceOutlinedIcon sx={{ fontSize: 18 }} />
              <Typography variant="body2" noWrap>
                {formatPlace(event)}
              </Typography>
            </Stack>
          </Stack>
          <Box sx={{ mt: "auto", pt: 1 }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: fill !== null ? 0.75 : 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: event.spotsLeft === 0 ? "error.main" : "text.primary" }}>
                {event.spotsLeft === null
                  ? `${event.registeredCount} going`
                  : event.spotsLeft === 0
                    ? "No places left"
                    : `${event.spotsLeft} of ${event.capacity} places left`}
              </Typography>
              {closed ? (
                <Chip label={REGISTRATION_STATE_LABELS[event.registrationState]} size="small" variant="outlined" />
              ) : (
                <Typography variant="body2" sx={{ fontWeight: 800, color: "success.main" }}>
                  Free
                </Typography>
              )}
            </Stack>
            {fill !== null && <LinearProgress variant="determinate" value={fill} aria-hidden sx={{ height: 6 }} />}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export function EventCardSkeleton() {
  return (
    <Card sx={{ height: "100%" }}>
      <Skeleton variant="rectangular" height={COVER} />
      <CardContent sx={{ p: 2.5 }}>
        <Skeleton height={30} />
        <Skeleton width="60%" />
        <Skeleton width="50%" />
        <Skeleton height={10} sx={{ mt: 2 }} />
      </CardContent>
    </Card>
  );
}

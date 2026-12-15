import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Box, Button, Chip, InputBase, Paper, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import SearchIcon from "@mui/icons-material/Search";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import HowToRegIcon from "@mui/icons-material/HowToReg";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import BoltIcon from "@mui/icons-material/Bolt";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { eventsApi } from "../api/endpoints";
import { useAuth } from "../auth/useAuth";
import { CATEGORY_STYLE } from "../components/categoryStyle";
import { EventGrid } from "../components/EventGrid";
import { EmptyState, ErrorState } from "../components/States";
import { CATEGORIES, CATEGORY_LABELS } from "../lib/format";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { brand, brandGradient, textGradient } from "../theme";

function TicketArt() {
  return (
    <Box aria-hidden sx={{ position: "relative", width: 300, height: 360, display: { xs: "none", md: "block" }, flexShrink: 0 }}>
      <Box
        sx={{
          position: "absolute",
          inset: "30px 0 0 40px",
          borderRadius: "26px",
          background: `linear-gradient(160deg, ${brand.accent}, ${brand.pink})`,
          transform: "rotate(9deg)",
          opacity: 0.55,
          filter: "blur(1px)",
        }}
      />
      <Box
        sx={{
          position: "absolute",
          inset: "0 40px 30px 0",
          borderRadius: "26px",
          overflow: "hidden",
          bgcolor: "#0b1222",
          border: "1px solid rgba(255,255,255,0.12)",
          boxShadow: `0 40px 80px -30px ${alpha(brand.primary, 0.8)}`,
          transform: "rotate(-5deg)",
          display: "flex",
          flexDirection: "column",
          "@keyframes float": { "0%,100%": { translate: "0 0" }, "50%": { translate: "0 -10px" } },
          animation: "float 6s ease-in-out infinite",
        }}
      >
        <Box sx={{ p: 2.5, backgroundImage: brandGradient, color: "#fff" }}>
          <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.2em", opacity: 0.85 }}>ADMIT ONE</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: 20, lineHeight: 1.2, mt: 0.5 }}>Your next event</Typography>
        </Box>
        <Box sx={{ position: "relative", borderTop: "2px dashed rgba(255,255,255,0.18)", mx: 2 }} />
        <Stack sx={{ flexGrow: 1, alignItems: "center", justifyContent: "center", color: "#fff", gap: 1 }}>
          <Box sx={{ p: 1.5, bgcolor: "#fff", borderRadius: "14px", color: brand.ink, display: "flex" }}>
            <QrCode2Icon sx={{ fontSize: 110 }} />
          </Box>
          <Typography sx={{ fontFamily: "monospace", fontWeight: 700, letterSpacing: "0.2em", color: "#cbd5e1" }}>EH-····-····</Typography>
        </Stack>
      </Box>
    </Box>
  );
}

const STEPS = [
  { Icon: TravelExploreIcon, title: "Find an event", body: "Search by keyword, category, city or date — online events too." },
  { Icon: HowToRegIcon, title: "Register for free", body: "One click and your place is held. Cancel any time if plans change." },
  { Icon: QrCode2Icon, title: "Show your ticket", body: "Your QR ticket is in My tickets and your inbox, ready at the door." },
];

export default function HomePage() {
  useDocumentTitle(undefined);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const featured = useQuery({ queryKey: ["events", "list", { featured: true, pageSize: 3 }], queryFn: () => eventsApi.list({ featured: true, pageSize: 3 }) });
  const upcoming = useQuery({ queryKey: ["events", "list", { pageSize: 6 }], queryFn: () => eventsApi.list({ pageSize: 6 }) });

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/events?q=${encodeURIComponent(term)}` : "/events");
  };

  const canHost = user?.role === "ORGANIZER" || user?.role === "ADMIN";

  return (
    <Stack spacing={{ xs: 7, md: 10 }}>
      {/* Hero */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          borderRadius: { xs: "22px", md: "32px" },
          px: { xs: 3, sm: 5, md: 8 },
          py: { xs: 5, md: 8 },
          color: "#fff",
          bgcolor: brand.ink,
          border: "1px solid rgba(148,163,184,0.14)",
          backgroundImage: `radial-gradient(600px 400px at 0% 0%, ${alpha(brand.primary, 0.45)}, transparent 70%), radial-gradient(500px 400px at 100% 100%, ${alpha(brand.accent, 0.45)}, transparent 70%), radial-gradient(300px 200px at 70% 10%, ${alpha(brand.cyan, 0.18)}, transparent 70%)`,
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            opacity: 0.25,
            backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />
        <Stack direction="row" spacing={6} sx={{ position: "relative", alignItems: "center", justifyContent: "space-between" }}>
          <Stack spacing={3} sx={{ maxWidth: 640 }}>
            <Chip
              icon={<BoltIcon />}
              label="Free events · Instant QR tickets"
              sx={{ alignSelf: "flex-start", color: "#fff", bgcolor: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", "& .MuiChip-icon": { color: brand.cyan } }}
            />
            <Typography variant="h1" sx={{ fontSize: { xs: 40, sm: 52, md: 64 }, lineHeight: 1.05 }}>
              Find your next{" "}
              <Box component="span" sx={{ backgroundImage: textGradient, backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent" }}>
                great event
              </Box>
            </Typography>
            <Typography sx={{ fontSize: { xs: 17, md: 19 }, color: "#cbd5e1", maxWidth: 540 }}>
              Conferences, workshops, concerts and meetups near you or online. Register in seconds and keep your tickets in one place.
            </Typography>
            <Paper
              component="form"
              role="search"
              onSubmit={onSearch}
              elevation={0}
              sx={{
                display: "flex",
                alignItems: "center",
                p: 0.75,
                pl: 2,
                borderRadius: 999,
                bgcolor: "rgba(255,255,255,0.96)",
                boxShadow: `0 20px 50px -20px ${alpha(brand.primary, 0.7)}`,
                maxWidth: 580,
              }}
            >
              <SearchIcon sx={{ color: "#64748b" }} />
              <InputBase
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search events, venues or cities"
                inputProps={{ "aria-label": "Search events" }}
                sx={{ flexGrow: 1, mx: 1.5, color: brand.ink, fontSize: 16, "& input::placeholder": { color: "#64748b", opacity: 1 } }}
              />
              <Button type="submit" variant="contained" size="large">
                Search
              </Button>
            </Paper>
          </Stack>
          <TicketArt />
        </Stack>
      </Box>

      {/* Categories */}
      <Box component="section" aria-labelledby="categories-heading">
        <SectionHeading id="categories-heading" eyebrow="Browse" title="Explore by category" />
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" } }}>
          {CATEGORIES.filter((c) => c !== "OTHER").map((c) => {
            const { gradient, Icon, color } = CATEGORY_STYLE[c];
            return (
              <Paper
                key={c}
                component={RouterLink}
                to={`/events?category=${c}`}
                variant="outlined"
                sx={{
                  p: { xs: 1.5, sm: 2 },
                  borderRadius: "18px",
                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1, sm: 1.5 },
                  textDecoration: "none",
                  color: "text.primary",
                  transition: "transform .2s ease, border-color .2s ease, box-shadow .2s ease",
                  "&:hover": { transform: "translateY(-3px)", borderColor: color, boxShadow: `0 16px 32px -20px ${color}` },
                }}
              >
                <Box sx={{ width: { xs: 34, sm: 44 }, height: { xs: 34, sm: 44 }, borderRadius: { xs: "10px", sm: "14px" }, display: "grid", placeItems: "center", background: gradient, color: "#fff", flexShrink: 0, "& svg": { fontSize: { xs: 20, sm: 24 } } }}>
                  <Icon />
                </Box>
                <Typography noWrap sx={{ fontWeight: 700, minWidth: 0, fontSize: { xs: 14, sm: 16 } }}>
                  {CATEGORY_LABELS[c]}
                </Typography>
              </Paper>
            );
          })}
        </Box>
      </Box>

      {featured.data && featured.data.items.length > 0 && (
        <Box component="section" aria-labelledby="featured-heading">
          <SectionHeading id="featured-heading" eyebrow="Hand-picked" title="Featured" />
          <EventGrid events={featured.data.items} />
        </Box>
      )}

      <Box component="section" aria-labelledby="upcoming-heading">
        <SectionHeading
          id="upcoming-heading"
          eyebrow="Don't miss out"
          title="Upcoming events"
          action={
            <Button component={RouterLink} to="/events" endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
              See all
            </Button>
          }
        />
        {upcoming.isError ? (
          <ErrorState error={upcoming.error} onRetry={() => void upcoming.refetch()} />
        ) : (
          <EventGrid
            events={upcoming.data?.items}
            loading={upcoming.isLoading}
            empty={
              <EmptyState
                title="No upcoming events yet"
                description="New events appear here as soon as organisers publish them."
                action={
                  canHost ? (
                    <Button component={RouterLink} to="/organizer/events/new" variant="contained">
                      Create an event
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}
      </Box>

      {/* How it works */}
      <Box component="section" aria-labelledby="how-heading">
        <SectionHeading id="how-heading" eyebrow="How it works" title="From discovery to the door in three steps" />
        <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" } }}>
          {STEPS.map(({ Icon, title, body }, i) => (
            <Paper key={title} variant="outlined" sx={{ p: 3, borderRadius: "22px", position: "relative", overflow: "hidden" }}>
              <Typography
                aria-hidden
                sx={{ position: "absolute", right: 16, top: 4, fontSize: 88, fontWeight: 800, lineHeight: 1, color: "text.primary", opacity: 0.05, fontFamily: "Plus Jakarta Sans Variable, sans-serif" }}
              >
                {i + 1}
              </Typography>
              <Box sx={{ width: 48, height: 48, borderRadius: "14px", display: "grid", placeItems: "center", backgroundImage: brandGradient, color: "#fff", mb: 2 }}>
                <Icon />
              </Box>
              <Typography variant="h6" component="h3" gutterBottom>
                {title}
              </Typography>
              <Typography color="text.secondary">{body}</Typography>
            </Paper>
          ))}
        </Box>
      </Box>

      {!canHost && (
        <Box
          sx={{
            p: { xs: 4, md: 6 },
            borderRadius: { xs: "22px", md: "32px" },
            color: "#fff",
            backgroundImage: `radial-gradient(400px 200px at 90% 0%, ${alpha(brand.pink, 0.55)}, transparent 70%), ${brandGradient}`,
            boxShadow: `0 30px 60px -30px ${alpha(brand.accent, 0.8)}`,
          }}
        >
          <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ alignItems: { md: "center" }, justifyContent: "space-between" }}>
            <Box sx={{ maxWidth: 560 }}>
              <Typography variant="h4" component="h2" sx={{ mb: 1 }}>
                Hosting an event?
              </Typography>
              <Typography sx={{ color: "rgba(255,255,255,0.85)", fontSize: 17 }}>
                Publish it on EventHub, manage registrations, export your guest list and check people in at the door with their ticket codes.
              </Typography>
            </Box>
            <Button
              component={RouterLink}
              to={user ? "/account" : "/register?type=organizer"}
              size="large"
              endIcon={<ArrowForwardIcon />}
              sx={{ bgcolor: "#fff", color: brand.secondary, flexShrink: 0, "&:hover": { bgcolor: "#eef1ff" } }}
            >
              {user ? "Ask an admin for organiser access" : "Start organising"}
            </Button>
          </Stack>
        </Box>
      )}
    </Stack>
  );
}

function SectionHeading({ id, eyebrow, title, action }: { id: string; eyebrow: string; title: string; action?: ReactNode }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-end", mb: 3, gap: 2 }}>
      <Box>
        <Typography variant="overline" sx={{ color: "primary.light", display: "block" }}>
          {eyebrow}
        </Typography>
        <Typography id={id} variant="h4" component="h2" sx={{ fontSize: { xs: 26, md: 32 } }}>
          {title}
        </Typography>
      </Box>
      {action}
    </Stack>
  );
}

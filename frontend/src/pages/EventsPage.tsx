import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Box, Button, Grid, InputAdornment, MenuItem, Pagination, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { useSearchParams } from "react-router-dom";
import { eventsApi, type EventFilters } from "../api/endpoints";
import { EventGrid } from "../components/EventGrid";
import { PageHeader } from "../components/PageHeader";
import { EmptyState, ErrorState } from "../components/States";
import { CATEGORIES, CATEGORY_LABELS, pluralize } from "../lib/format";

const PAGE_SIZE = 12;
const WHEN_VALUES = ["upcoming", "past", "all"] as const;
const isWhen = (v: string | null): v is (typeof WHEN_VALUES)[number] => WHEN_VALUES.includes(v as never);

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const filters: EventFilters = {
    q: params.get("q") ?? undefined,
    category: CATEGORIES.includes(params.get("category") as never) ? params.get("category")! : undefined,
    city: params.get("city") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    when: isWhen(params.get("when")) ? (params.get("when") as EventFilters["when"]) : "upcoming",
    sort: params.get("sort") === "newest" ? "newest" : "date",
    page: Math.max(1, Number(params.get("page")) || 1),
    pageSize: PAGE_SIZE,
  };

  /** Update one or more filters; any change other than paging goes back to page 1. */
  const update = (changes: Record<string, string | undefined>) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes)) {
          if (v === undefined || v === "") next.delete(k);
          else next.set(k, v);
        }
        if (!("page" in changes)) next.delete("page");
        return next;
      },
      { replace: !("page" in changes) },
    );
  };

  // Typing updates the URL after a short pause, not on every keystroke.
  const [search, setSearch] = useState(filters.q ?? "");
  const [lastQ, setLastQ] = useState(filters.q);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onSearchChange = (value: string) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const nextQ = value.trim() || undefined;
      // Recorded before the URL changes, so our own update never resets the box below.
      setLastQ(nextQ);
      update({ q: nextQ });
    }, 350);
  };
  // Keep the box in sync when the URL changes from elsewhere (back button, clear filters).
  if (filters.q !== lastQ) {
    setLastQ(filters.q);
    if ((search.trim() || undefined) !== filters.q) setSearch(filters.q ?? "");
  }

  const facets = useQuery({ queryKey: ["events", "facets"], queryFn: eventsApi.facets, staleTime: 5 * 60_000 });
  const list = useQuery({
    queryKey: ["events", "list", filters],
    queryFn: () => eventsApi.list(filters),
    placeholderData: keepPreviousData,
  });

  const hasFilters = !!(filters.q || filters.category || filters.city || filters.from || filters.to || filters.when !== "upcoming");
  const cities = facets.data?.cities ?? [];
  const cityOptions = filters.city && !cities.includes(filters.city) ? [filters.city, ...cities] : cities;

  return (
    <>
      <PageHeader title="Explore events" subtitle="Search by keyword, category, place or date." />
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              label="Search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Title, venue, city or tag"
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <TextField select label="Category" value={filters.category ?? ""} onChange={(e) => update({ category: e.target.value || undefined })}>
              <MenuItem value="">All categories</MenuItem>
              {CATEGORIES.map((c) => (
                <MenuItem key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <TextField select label="City" value={filters.city ?? ""} onChange={(e) => update({ city: e.target.value || undefined })}>
              <MenuItem value="">All cities</MenuItem>
              {cityOptions.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <TextField
              label="From"
              type="date"
              value={filters.from ?? ""}
              onChange={(e) => update({ from: e.target.value || undefined })}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: filters.to } }}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <TextField
              label="To"
              type="date"
              value={filters.to ?? ""}
              onChange={(e) => update({ to: e.target.value || undefined })}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: filters.from } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField select label="Sort by" value={filters.sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "newest" : undefined })}>
              <MenuItem value="date">Date</MenuItem>
              <MenuItem value="newest">Recently added</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: "flex", alignItems: "center" }}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              value={filters.when}
              onChange={(_e, v: string | null) => v && update({ when: v === "upcoming" ? undefined : v })}
              aria-label="When"
            >
              <ToggleButton value="upcoming">Upcoming</ToggleButton>
              <ToggleButton value="past">Past</ToggleButton>
              <ToggleButton value="all">All</ToggleButton>
            </ToggleButtonGroup>
          </Grid>
        </Grid>
      </Paper>

      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2, minHeight: 36 }}>
        <Typography color="text.secondary" aria-live="polite">
          {list.data ? pluralize(list.data.total, "event") + " found" : " "}
        </Typography>
        {hasFilters && (
          <Button
            onClick={() => {
              clearTimeout(timer.current);
              setSearch("");
              setParams(new URLSearchParams(), { replace: true });
            }}
          >
            Clear filters
          </Button>
        )}
      </Stack>

      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : (
        <Box sx={{ opacity: list.isPlaceholderData ? 0.6 : 1, transition: "opacity .2s" }}>
          <EventGrid
            events={list.data?.items}
            loading={list.isLoading}
            empty={
              <EmptyState
                title="No events match your search"
                description={hasFilters ? "Try a different keyword or remove some filters." : "There are no events here yet. Check back soon."}
              />
            }
          />
        </Box>
      )}

      {list.data && list.data.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", mt: 4 }}>
          <Pagination
            count={list.data.totalPages}
            page={Math.min(filters.page ?? 1, list.data.totalPages)}
            onChange={(_e, page) => {
              update({ page: page === 1 ? undefined : String(page) });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            color="primary"
          />
        </Stack>
      )}
    </>
  );
}

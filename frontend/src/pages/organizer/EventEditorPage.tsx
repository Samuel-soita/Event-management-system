import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Box, Button, Card, CardContent, FormControlLabel, Grid, MenuItem, Stack, Switch, TextField, Typography } from "@mui/material";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { eventsApi } from "../../api/endpoints";
import type { EventInput, EventItem } from "../../api/types";
import { useAuth } from "../../auth/useAuth";
import { FullPageLoader } from "../../components/FullPageLoader";
import { PageHeader } from "../../components/PageHeader";
import { ErrorState } from "../../components/States";
import { useToast } from "../../components/Toast";
import { errorMessage } from "../../lib/errors";
import { CATEGORIES, CATEGORY_LABELS, fromLocalInput, toLocalInput } from "../../lib/format";
import { applyServerErrors } from "../../lib/forms";
import { ForbiddenPage } from "../ForbiddenPage";
import NotFoundPage from "../NotFoundPage";

const optionalUrl = (pattern: RegExp) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || pattern.test(v), "Enter a full link starting with https://");

const schema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(120, "Title must be at most 120 characters"),
    description: z.string().trim().min(20, "Describe the event in at least 20 characters").max(5000, "Description must be at most 5000 characters"),
    category: z.enum(CATEGORIES as [string, ...string[]], { error: "Choose a category" }),
    isOnline: z.boolean(),
    onlineUrl: optionalUrl(/^https?:\/\/\S+\.\S+/),
    venue: z.string().trim().min(2, "Venue is required").max(160),
    city: z.string().trim().min(2, "City is required").max(80),
    country: z.string().trim().min(2, "Country is required").max(80),
    startsAt: z.string().min(1, "Choose a start date and time"),
    endsAt: z.string().min(1, "Choose an end date and time"),
    registrationDeadline: z.string(),
    capacity: z.string().refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 1_000_000), "Enter a whole number of at least 1, or leave empty for unlimited"),
    coverImageUrl: optionalUrl(/^https:\/\/\S+\.\S+/),
    tags: z.string().refine((v) => splitTags(v).length <= 10, "Use at most 10 tags").refine((v) => splitTags(v).every((t) => t.length <= 30), "Each tag must be at most 30 characters"),
    isFeatured: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.startsAt && v.endsAt && new Date(v.endsAt) <= new Date(v.startsAt)) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "End must be after the start" });
    }
    if (v.registrationDeadline && v.startsAt && new Date(v.registrationDeadline) > new Date(v.startsAt)) {
      ctx.addIssue({ code: "custom", path: ["registrationDeadline"], message: "Must be on or before the start" });
    }
    if (v.isOnline && !v.onlineUrl) ctx.addIssue({ code: "custom", path: ["onlineUrl"], message: "Online events need a link" });
  });

type Values = z.infer<typeof schema>;
const FIELDS = ["title", "description", "category", "isOnline", "onlineUrl", "venue", "city", "country", "startsAt", "endsAt", "registrationDeadline", "capacity", "coverImageUrl", "tags", "isFeatured"] as const;

function splitTags(v: string): string[] {
  return [...new Set(v.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

function toValues(e?: EventItem): Values {
  return {
    title: e?.title ?? "",
    description: e?.description ?? "",
    category: e?.category ?? "",
    isOnline: e?.isOnline ?? false,
    onlineUrl: e?.onlineUrl ?? "",
    venue: e?.venue ?? "",
    city: e?.city ?? "",
    country: e?.country ?? "",
    startsAt: toLocalInput(e?.startsAt),
    endsAt: toLocalInput(e?.endsAt),
    registrationDeadline: toLocalInput(e?.registrationDeadline),
    capacity: e?.capacity != null ? String(e.capacity) : "",
    coverImageUrl: e?.coverImageUrl ?? "",
    tags: e?.tags.join(", ") ?? "",
    isFeatured: e?.isFeatured ?? false,
  };
}

function toInput(v: Values): EventInput {
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    category: v.category as EventInput["category"],
    isOnline: v.isOnline,
    onlineUrl: v.isOnline && v.onlineUrl ? v.onlineUrl.trim() : null,
    venue: v.venue.trim(),
    city: v.city.trim(),
    country: v.country.trim(),
    startsAt: fromLocalInput(v.startsAt)!,
    endsAt: fromLocalInput(v.endsAt)!,
    registrationDeadline: fromLocalInput(v.registrationDeadline),
    capacity: v.capacity ? Number(v.capacity) : null,
    coverImageUrl: v.coverImageUrl ? v.coverImageUrl.trim() : null,
    tags: splitTags(v.tags),
    isFeatured: v.isFeatured,
  };
}

/**
 * Only the fields whose value differs from the saved event, so untouched times are never re-validated.
 * Compared on form values (not react-hook-form's dirty tracking, which is only populated when read during render).
 */
function changedFields(values: Values, original: Values): Partial<EventInput> {
  const input = toInput(values);
  const out: Partial<EventInput> = {};
  for (const key of FIELDS) {
    const before = key === "tags" ? splitTags(original.tags).join(",") : original[key];
    const after = key === "tags" ? splitTags(values.tags).join(",") : values[key];
    if (before === after) continue;
    if (key === "isOnline" || key === "onlineUrl") {
      out.isOnline = input.isOnline;
      out.onlineUrl = input.onlineUrl;
    } else {
      (out as Record<string, unknown>)[key] = input[key];
    }
  }
  return out;
}

export default function EventEditorPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const existing = useQuery({ queryKey: ["event", id, user?.id ?? "anon"], queryFn: () => eventsApi.get(id!), enabled: !!id });

  if (!id) return <EventForm />;
  if (existing.isLoading) return <FullPageLoader />;
  if (existing.error instanceof ApiError && existing.error.status === 404) return <NotFoundPage message="This event does not exist." />;
  if (existing.isError || !existing.data) return <ErrorState error={existing.error} onRetry={() => void existing.refetch()} />;
  const event = existing.data.event;
  if (!event.canManage) return <ForbiddenPage />;
  if (event.status === "CANCELLED" || new Date(event.endsAt) <= new Date()) {
    return (
      <>
        <PageHeader title="Edit event" />
        <Alert severity="info" action={<Button component={RouterLink} to={`/events/${event.id}`} color="inherit">View event</Button>}>
          {event.status === "CANCELLED" ? "Cancelled events cannot be edited." : "This event has ended and can no longer be edited."}
        </Alert>
      </>
    );
  }
  return <EventForm event={event} />;
}

function EventForm({ event }: { event?: EventItem }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const isEdit = !!event;
  const { register, control, handleSubmit, setError, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: toValues(event),
  });
  const isOnline = useWatch({ control, name: "isOnline" });
  const { errors } = formState;

  const submit = (publish: boolean) =>
    handleSubmit(async (values) => {
      setServerError(null);
      const input = toInput(values);
      if (user?.role !== "ADMIN") delete input.isFeatured;
      try {
        let saved: EventItem;
        if (event) {
          const changes = changedFields(values, toValues(event));
          if (user?.role !== "ADMIN") delete changes.isFeatured;
          if (Object.keys(changes).length === 0) {
            navigate(`/events/${event.id}`);
            return;
          }
          saved = (await eventsApi.update(event.id, changes)).event;
          toast("Changes saved.");
        } else {
          saved = (await eventsApi.create({ ...input, publish })).event;
          toast(publish ? "Event published!" : "Draft saved. Publish it when you are ready.");
        }
        await Promise.all([qc.invalidateQueries({ queryKey: ["events"] }), qc.invalidateQueries({ queryKey: ["event", saved.id] })]);
        navigate(`/events/${saved.id}`);
      } catch (e) {
        if (!applyServerErrors(e, setError, FIELDS)) setServerError(errorMessage(e));
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

  return (
    <>
      <PageHeader title={isEdit ? "Edit event" : "Create an event"} subtitle={isEdit ? event.title : "Times are in your local time zone."} />
      <Box component="form" noValidate onSubmit={submit(false)}>
        <Stack spacing={3}>
          {serverError && <Alert severity="error">{serverError}</Alert>}
          {isEdit && event.status === "PUBLISHED" && event.registeredCount > 0 && (
            <Alert severity="info">
              {event.registeredCount} people are registered. If you change the time or place they will be notified automatically.
            </Alert>
          )}
          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                Basics
              </Typography>
              <Grid container spacing={2}>
                <Grid size={12}>
                  <TextField label="Title" required {...register("title")} error={!!errors.title} helperText={errors.title?.message} />
                </Grid>
                <Grid size={12}>
                  <TextField label="Description" required multiline minRows={5} {...register("description")} error={!!errors.description} helperText={errors.description?.message ?? "What will people experience? Include the agenda and speakers."} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                      <TextField select label="Category" required {...field} error={!!errors.category} helperText={errors.category?.message}>
                        {CATEGORIES.map((c) => (
                          <MenuItem key={c} value={c}>
                            {CATEGORY_LABELS[c]}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="Tags" {...register("tags")} error={!!errors.tags} helperText={errors.tags?.message ?? "Comma separated, e.g. ai, startups"} />
                </Grid>
                <Grid size={12}>
                  <TextField label="Cover image URL" {...register("coverImageUrl")} error={!!errors.coverImageUrl} helperText={errors.coverImageUrl?.message ?? "Optional. A link to a landscape image (https://…)."} />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                Date and time
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="Starts" type="datetime-local" required {...register("startsAt")} error={!!errors.startsAt} helperText={errors.startsAt?.message} slotProps={{ inputLabel: { shrink: true } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="Ends" type="datetime-local" required {...register("endsAt")} error={!!errors.endsAt} helperText={errors.endsAt?.message} slotProps={{ inputLabel: { shrink: true } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="Registration closes" type="datetime-local" {...register("registrationDeadline")} error={!!errors.registrationDeadline} helperText={errors.registrationDeadline?.message ?? "Optional. Defaults to the start time."} slotProps={{ inputLabel: { shrink: true } }} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="Capacity" type="number" {...register("capacity")} error={!!errors.capacity} helperText={errors.capacity?.message ?? "Leave empty for unlimited places."} slotProps={{ htmlInput: { min: 1, step: 1 } }} />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" component="h2" gutterBottom>
                Location
              </Typography>
              <Grid container spacing={2}>
                <Grid size={12}>
                  <Controller
                    name="isOnline"
                    control={control}
                    render={({ field }) => (
                      <FormControlLabel control={<Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />} label="This is an online event" />
                    )}
                  />
                </Grid>
                {isOnline && (
                  <Grid size={12}>
                    <TextField label="Online meeting link" required {...register("onlineUrl")} error={!!errors.onlineUrl} helperText={errors.onlineUrl?.message ?? "Only people who registered will see this link."} />
                  </Grid>
                )}
                <Grid size={12}>
                  <TextField label={isOnline ? "Platform (e.g. Zoom)" : "Venue"} required {...register("venue")} error={!!errors.venue} helperText={errors.venue?.message} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="City" required {...register("city")} error={!!errors.city} helperText={errors.city?.message} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField label="Country" required {...register("country")} error={!!errors.country} helperText={errors.country?.message} />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {user?.role === "ADMIN" && (
            <Card>
              <CardContent>
                <Controller
                  name="isFeatured"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel control={<Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />} label="Feature this event on the home page" />
                  )}
                />
              </CardContent>
            </Card>
          )}

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button component={RouterLink} to={isEdit ? `/events/${event.id}` : "/organizer"} disabled={formState.isSubmitting}>
              Cancel
            </Button>
            {isEdit ? (
              <Button type="submit" variant="contained" disabled={formState.isSubmitting}>
                {formState.isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            ) : (
              <>
                <Button type="submit" variant="outlined" disabled={formState.isSubmitting}>
                  Save as draft
                </Button>
                <Button variant="contained" onClick={() => void submit(true)()} disabled={formState.isSubmitting}>
                  {formState.isSubmitting ? "Saving…" : "Publish event"}
                </Button>
              </>
            )}
          </Stack>
        </Stack>
      </Box>
    </>
  );
}

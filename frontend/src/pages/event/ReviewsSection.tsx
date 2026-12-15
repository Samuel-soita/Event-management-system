import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Avatar, Box, Button, Card, CardContent, Pagination, Rating, Stack, TextField, Typography } from "@mui/material";
import { eventsApi } from "../../api/endpoints";
import type { EventItem, Review } from "../../api/types";
import { useAuth } from "../../auth/useAuth";
import { useToast } from "../../components/Toast";
import { errorMessage } from "../../lib/errors";
import { formatDate, pluralize } from "../../lib/format";

export function ReviewsSection({ event }: { event: EventItem }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const reviews = useQuery({
    queryKey: ["event", event.id, "reviews", user?.id ?? "anon", page],
    queryFn: () => eventsApi.reviews(event.id, page),
  });

  const ended = new Date(event.endsAt) <= new Date();
  const data = reviews.data;

  return (
    <Box component="section" aria-labelledby="reviews-heading">
      <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 2 }}>
        <Typography id="reviews-heading" variant="h6" component="h2">
          Reviews
        </Typography>
        {data && data.average !== null && (
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Rating value={data.average} precision={0.1} readOnly size="small" />
            <Typography variant="body2" color="text.secondary">
              {data.average.toFixed(1)} · {pluralize(data.total, "review")}
            </Typography>
          </Stack>
        )}
      </Stack>

      {reviews.isError && <Alert severity="error">{errorMessage(reviews.error)}</Alert>}

      {data && (data.canReview || data.myReview) && <MyReviewForm eventId={event.id} existing={data.myReview} />}

      {data && data.items.length === 0 && (
        <Typography color="text.secondary">
          {ended ? "No reviews yet." : "Attendees can leave a review once the event has ended."}
        </Typography>
      )}

      <Stack spacing={2}>
        {data?.items.map((r) => <ReviewItem key={r.id} review={r} />)}
      </Stack>

      {data && data.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", mt: 2 }}>
          <Pagination count={data.totalPages} page={page} onChange={(_e, p) => setPage(p)} size="small" />
        </Stack>
      )}
    </Box>
  );
}

function ReviewItem({ review }: { review: Review }) {
  return (
    <Stack direction="row" spacing={2}>
      <Avatar sx={{ bgcolor: "primary.light" }}>{review.user.name[0]?.toUpperCase()}</Avatar>
      <Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <Typography sx={{ fontWeight: 600 }}>{review.user.name}</Typography>
          <Rating value={review.rating} readOnly size="small" />
          <Typography variant="body2" color="text.secondary">
            {formatDate(review.createdAt)}
          </Typography>
        </Stack>
        {review.comment && <Typography sx={{ whiteSpace: "pre-wrap" }}>{review.comment}</Typography>}
      </Box>
    </Stack>
  );
}

function MyReviewForm({ eventId, existing }: { eventId: string; existing: Review | null }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [editing, setEditing] = useState(!existing);

  const done = async (message: string) => {
    await qc.invalidateQueries({ queryKey: ["event", eventId] });
    toast(message);
  };
  const save = useMutation({
    mutationFn: () => eventsApi.saveReview(eventId, { rating: rating ?? 0, comment: comment.trim() }),
    onSuccess: async () => {
      setEditing(false);
      await done("Thanks for your review!");
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });
  const remove = useMutation({
    mutationFn: () => eventsApi.deleteReview(eventId),
    onSuccess: async () => {
      setRating(null);
      setComment("");
      setEditing(true);
      await done("Your review was removed.");
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });

  if (existing && !editing) {
    return (
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Your review
          </Typography>
          <ReviewItem review={existing} />
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            <Button size="small" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button size="small" color="error" onClick={() => remove.mutate()} disabled={remove.isPending}>
              Delete
            </Button>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Stack
          component="form"
          spacing={2}
          onSubmit={(e) => {
            e.preventDefault();
            if (rating) save.mutate();
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {existing ? "Edit your review" : "How was it?"}
          </Typography>
          <Rating value={rating} onChange={(_e, v) => setRating(v)} size="large" aria-label="Your rating" />
          <TextField
            label="Comment (optional)"
            multiline
            minRows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />
          <Stack direction="row" spacing={1}>
            <Button type="submit" variant="contained" disabled={!rating || save.isPending}>
              {save.isPending ? "Saving…" : "Post review"}
            </Button>
            {existing && <Button onClick={() => setEditing(false)}>Cancel</Button>}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

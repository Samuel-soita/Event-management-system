import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { conflict, forbidden, notFound } from "../../lib/errors.js";
import { paginationSchema, toPage } from "../../lib/validation.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { loadVisibleEvent } from "../events/access.js";

/** Routes nested under /api/events/:id */
export const eventReviewsRouter = Router({ mergeParams: true });

type ReviewRow = { id: string; rating: number; comment: string; createdAt: Date; updatedAt: Date; user: { id: string; name: string } };
const serializeReview = (r: ReviewRow) => ({
  id: r.id,
  rating: r.rating,
  comment: r.comment,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
  user: r.user,
});

eventReviewsRouter.get("/reviews", async (req, res) => {
  const event = await loadVisibleEvent(req);
  const q = paginationSchema.parse(req.query);
  const where = { eventId: event.id };
  const [items, total, agg, mine] = await Promise.all([
    prisma.review.findMany({
      where,
      include: { user: { select: { id: true, name: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.review.count({ where }),
    prisma.review.aggregate({ where, _avg: { rating: true } }),
    req.user
      ? prisma.review.findUnique({
          where: { eventId_userId: { eventId: event.id, userId: req.user.id } },
          include: { user: { select: { id: true, name: true } } },
        })
      : Promise.resolve(null),
  ]);

  // Who may write a review: confirmed attendees of a published event that has finished.
  let canReview = false;
  if (req.user && event.status === "PUBLISHED" && event.endsAt <= new Date()) {
    const reg = await prisma.registration.findUnique({
      where: { eventId_userId: { eventId: event.id, userId: req.user.id } },
      select: { status: true },
    });
    canReview = reg?.status === "CONFIRMED";
  }

  res.json({
    ...toPage(items.map(serializeReview), total, q.page, q.pageSize),
    average: agg._avg.rating === null ? null : Math.round(agg._avg.rating * 10) / 10,
    myReview: mine ? serializeReview(mine) : null,
    canReview,
  });
});

const reviewSchema = z.object({
  rating: z.number().int("Rating must be a whole number").min(1, "Rating must be between 1 and 5").max(5, "Rating must be between 1 and 5"),
  comment: z.string().trim().max(2000, "Comment must be at most 2000 characters").default(""),
});

eventReviewsRouter.put("/reviews/me", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const event = await loadVisibleEvent(req);
  const body = reviewSchema.parse(req.body);
  if (event.status !== "PUBLISHED") throw conflict("Only events that took place can be reviewed");
  if (event.endsAt > new Date()) throw conflict("You can review this event after it ends");
  const reg = await prisma.registration.findUnique({ where: { eventId_userId: { eventId: event.id, userId: user.id } } });
  if (reg?.status !== "CONFIRMED") throw forbidden("Only people who attended can review this event");

  const existing = await prisma.review.findUnique({ where: { eventId_userId: { eventId: event.id, userId: user.id } } });
  const review = await prisma.review.upsert({
    where: { eventId_userId: { eventId: event.id, userId: user.id } },
    create: { eventId: event.id, userId: user.id, ...body },
    update: body,
    include: { user: { select: { id: true, name: true } } },
  });
  res.status(existing ? 200 : 201).json({ review: serializeReview(review) });
});

eventReviewsRouter.delete("/reviews/me", requireAuth, async (req, res) => {
  const user = currentUser(req);
  const event = await loadVisibleEvent(req);
  const { count } = await prisma.review.deleteMany({ where: { eventId: event.id, userId: user.id } });
  if (count === 0) throw notFound("You have not reviewed this event");
  res.status(204).end();
});

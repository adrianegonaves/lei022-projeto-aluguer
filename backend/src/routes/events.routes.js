import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { parsePagination, buildPage } from '../utils/pagination.js';

const EVENT_STATUSES = ['PENDING', 'PROCESSED'];
const router = Router();

router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const where = {};

    if (req.query.status && EVENT_STATUSES.includes(req.query.status)) {
      where.status = req.query.status;
    }

    const [total, items] = await Promise.all([
      prisma.outboxEvent.count({ where }),
      prisma.outboxEvent.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
    ]);

    res.json(buildPage(items, total, page, limit));
  } catch (err) {
    next(err);
  }
});

export default router;
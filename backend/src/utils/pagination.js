export function parsePagination(query) {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? 10);

  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 50) : 10;

  return { page, limit, skip: (page - 1) * limit };
}

export function buildPage(data, total, page, limit) {
  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}
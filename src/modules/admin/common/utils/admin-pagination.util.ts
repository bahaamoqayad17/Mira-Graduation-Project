export type AdminPaginationInput = {
  page?: number;
  limit?: number;
};

export type AdminPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export function buildAdminPagination(
  input: AdminPaginationInput,
  total: number,
  itemCount: number,
): AdminPaginationMeta {
  const page = input.page ?? 1;
  const limit = input.limit ?? 25;
  const offset = (page - 1) * limit;

  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNextPage: offset + itemCount < total,
    hasPreviousPage: page > 1,
  };
}

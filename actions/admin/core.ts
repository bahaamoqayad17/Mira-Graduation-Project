export type PaginatedResponse<T> = {
  data?: T[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

export * from "./core-entities";
export * from "./core-operations";
export * from "./core-analytics";

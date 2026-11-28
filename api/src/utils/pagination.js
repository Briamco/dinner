import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} from "./constants.js";
import { cleanText } from "./validation.js";

export function parseListQuery(
  query = {},
  {
    allowedSortFields = ["createdAt"],
    defaultSortBy = "createdAt",
    defaultSortDirection = "desc",
  } = {},
) {
  const rawPage = Number.parseInt(query.page, 10);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : DEFAULT_PAGE;

  const rawPageSize = Number.parseInt(query.pageSize, 10);
  const pageSize =
    Number.isInteger(rawPageSize) && rawPageSize > 0
      ? Math.min(rawPageSize, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;

  const search = cleanText(query.search);

  const requestedSortBy = cleanText(query.sortBy);
  const sortBy = allowedSortFields.includes(requestedSortBy)
    ? requestedSortBy
    : defaultSortBy;

  const requestedDir = cleanText(query.sortDirection).toLowerCase();
  const sortDirection = ["asc", "desc"].includes(requestedDir)
    ? requestedDir
    : defaultSortDirection;

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    search,
    sortBy,
    sortDirection,
    sort: { [sortBy]: sortDirection === "asc" ? 1 : -1 },
  };
}

export function buildPaginatedResponse({ items, total, page, pageSize }) {
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 0;
  return {
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
    },
  };
}

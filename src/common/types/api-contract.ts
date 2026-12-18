import type { PageMeta } from '../pagination/paginate';

/** #1104: shared API response/error envelopes. */
export interface ApiMeta {
  requestId?: string;
  timestamp?: string;
  pagination?: PageMeta;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorBody {
  success: false;
  error: {
    statusCode: number;
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: ApiMeta;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;

/**
 * #1103: pagination now lives in `common/pagination/paginate`.
 *
 * @deprecated import from `../pagination/paginate` instead.
 */
export {
  buildPageMeta,
  normalizePageQuery,
  DEFAULT_PAGE_SIZE as DEFAULT_LIMIT,
  MAX_PAGE_SIZE as MAX_LIMIT,
} from '../pagination/paginate';
export type { PageMeta, PageQuery } from '../pagination/paginate';
export const DEFAULT_PAGE = 1;

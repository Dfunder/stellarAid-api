export const DOCS_PATH = '/api/v1/docs';

/** #1347: exact docs match, `/api/v1/docs` or `/api/v1/docs/...` only (not `/api/v1/docsfoo`). */
export function isDocsPath(path: string): boolean {
  return path === DOCS_PATH || path.startsWith(`${DOCS_PATH}/`);
}

/**
 * #1348: true when the Accept header allows a JSON media type with a non-zero
 * q weight. A missing header means "accept anything".
 */
export function acceptsJson(value: string | undefined): boolean {
  if (!value || value.trim() === '') return true;
  return value.split(',').some((entry) => {
    const [type = '', ...params] = entry.split(';').map((part) => part.trim().toLowerCase());
    const q = params.find((param) => param.startsWith('q='));
    const weight = q === undefined ? 1 : Number(q.slice(2));
    if (!(weight > 0)) return false;
    return (
      type === '*/*' ||
      type === 'application/*' ||
      type === 'application/json' ||
      type.endsWith('+json')
    );
  });
}

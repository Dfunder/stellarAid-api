import { acceptsJson, isDocsPath } from './request-matching';

describe('isDocsPath', () => {
  it('matches only the docs path and its children', () => {
    expect(isDocsPath('/api/v1/docs')).toBe(true);
    expect(isDocsPath('/api/v1/docs/')).toBe(true);
    expect(isDocsPath('/api/v1/docs/swagger-ui.css')).toBe(true);
    expect(isDocsPath('/api/v1/docsfoo')).toBe(false);
    expect(isDocsPath('/api/v1/docs-anything')).toBe(false);
  });
});

describe('acceptsJson', () => {
  it('accepts no header, wildcards and +json types', () => {
    expect(acceptsJson(undefined)).toBe(true);
    expect(acceptsJson('application/*')).toBe(true);
    expect(acceptsJson('application/vnd.api+json')).toBe(true);
    expect(acceptsJson('text/html, application/json;q=0.5')).toBe(true);
  });

  it('rejects JSON explicitly weighted q=0', () => {
    expect(acceptsJson('application/json;q=0, text/html')).toBe(false);
    expect(acceptsJson('application/json; q=0.0')).toBe(false);
    expect(acceptsJson('text/html')).toBe(false);
  });
});

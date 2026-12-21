// Parsed values land on req.valid; Express 5 makes req.query read-only.
export const validate =
  ({ body, params, query } = {}) =>
  (req, _res, next) => {
    req.valid = {
      body: body ? body.parse(req.body ?? {}) : undefined,
      params: params ? params.parse(req.params) : undefined,
      query: query ? query.parse(req.query) : undefined,
    };
    next();
  };

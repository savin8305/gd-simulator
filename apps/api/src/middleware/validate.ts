import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

/**
 * Express middleware factory that validates `req.body` against a Zod schema.
 *
 * On success, replaces `req.body` with the parsed (and potentially
 * transformed/defaulted) data. On failure, responds with 400 and a
 * structured error payload.
 */
export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = formatZodError(result.error);
      res.status(400).json({
        error: 'Validation failed',
        details: errors,
      });
      return;
    }

    req.body = result.data;
    next();
  };
}

/**
 * Transforms a ZodError into an array of human-readable field-level errors.
 */
function formatZodError(error: ZodError): Array<{ field: string; message: string }> {
  return error.errors.map((issue) => ({
    field: issue.path.join('.') || '_root',
    message: issue.message,
  }));
}

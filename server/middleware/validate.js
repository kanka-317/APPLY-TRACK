const { z } = require('zod');
const { AppError } = require('./errorHandler');

/**
 * Middleware factory that validates req.body or req.query against a Zod schema.
 * Forwards a 400 AppError with structured field errors on failure.
 * For query validation, stores parsed params on req.validatedQuery because
 * Express 5 defines req.query as a read-only getter.
 */
function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const rawInput = source === 'query' ? req.query : req.body;
    const result = schema.safeParse(rawInput ?? {});

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, errors));
    }

    if (source === 'query') {
      req.validatedQuery = result.data;
    } else {
      req.body = result.data;
    }
    return next();
  };
}

const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(60, 'Name cannot exceed 60 characters'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email('Please enter a valid email address')),
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password cannot exceed 100 characters'),
});

const loginSchema = z.object({
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email('Please enter a valid email address')),
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required'),
});

module.exports = {
  validate,
  registerSchema,
  loginSchema,
};

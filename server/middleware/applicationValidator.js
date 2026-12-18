const { z } = require('zod');
const { APPLICATION_STATUSES } = require('../models/Application');

const optionalUrlSchema = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return '';
    return val;
  })
  .refine(
    (val) => {
      if (val === undefined || val === '') return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Link must be a valid http or https URL' }
  );

const optionalDateSchema = z
  .union([z.string().trim(), z.date(), z.null()])
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;

    const parsed = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: 'custom',
        message: 'Please provide a valid date',
      });
      return z.NEVER;
    }
    return parsed;
  });

const optionalNotesSchema = z
  .union([
    z.string().trim().max(2000, 'Notes cannot exceed 2000 characters'),
    z.null(),
  ])
  .optional()
  .transform((val) => (val === null ? '' : val));

const statusEnumSchema = z.enum(APPLICATION_STATUSES, {
  error: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
});

const createApplicationSchema = z.object({
  company: z
    .string({ error: 'Company is required' })
    .trim()
    .min(1, 'Company is required')
    .max(120, 'Company cannot exceed 120 characters'),
  role: z
    .string({ error: 'Role is required' })
    .trim()
    .min(1, 'Role is required')
    .max(120, 'Role cannot exceed 120 characters'),
  link: optionalUrlSchema,
  status: statusEnumSchema.optional(),
  appliedDate: optionalDateSchema,
  deadline: optionalDateSchema,
  notes: optionalNotesSchema,
});

const updateApplicationSchema = z
  .object({
    company: z
      .string({ error: 'Company must be a string' })
      .trim()
      .min(1, 'Company cannot be empty')
      .max(120, 'Company cannot exceed 120 characters')
      .optional(),
    role: z
      .string({ error: 'Role must be a string' })
      .trim()
      .min(1, 'Role cannot be empty')
      .max(120, 'Role cannot exceed 120 characters')
      .optional(),
    link: optionalUrlSchema,
    status: statusEnumSchema.optional(),
    appliedDate: optionalDateSchema,
    deadline: optionalDateSchema,
    notes: optionalNotesSchema,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one valid field to update',
  });

const SORT_OPTIONS = ['deadline_asc', 'deadline_desc', 'deadline', '-deadline', 'newest', 'oldest'];

const applicationQuerySchema = z.object({
  status: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === '' ? undefined : val))
    .pipe(statusEnumSchema.optional()),
  search: z.string().trim().max(100, 'Search query cannot exceed 100 characters').optional(),
  sort: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === '' ? undefined : val))
    .pipe(
      z
        .enum(SORT_OPTIONS, {
          error: `Sort must be one of: ${SORT_OPTIONS.join(', ')}`,
        })
        .optional()
    ),
});

module.exports = {
  createApplicationSchema,
  updateApplicationSchema,
  applicationQuerySchema,
};

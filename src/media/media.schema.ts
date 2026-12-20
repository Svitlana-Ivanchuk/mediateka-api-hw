import { z } from "zod";
import { MediaStatus, MediaType } from "../../generated/prisma/enums.ts";

export const mediaTypeSchema = z.enum(MediaType);
export const mediaStatusSchema = z.enum(MediaStatus);

const titleSchema = z.string().trim().min(1).max(100);

export const ratingSchema = z.number().int().min(1).max(5);

export const createMediaSchema = z.strictObject({
  title: titleSchema,
  type: mediaTypeSchema,
  status: mediaStatusSchema.default("planned"),
  rating: ratingSchema.optional(),
});

export const updateMediaSchema = z
  .strictObject({
    title: titleSchema.optional(),
    type: mediaTypeSchema.optional(),
    status: mediaStatusSchema.optional(),
    rating: ratingSchema.optional(),
  })
  .refine((changes) => Object.keys(changes).length > 0, {
    error: "At least one field is required",
    // Skip when the body already has other errors, such as unknown fields.
    when: (payload) => payload.issues.length === 0,
  });

function isMediaType(value: string): value is MediaTypeValue {
  return (mediaTypeSchema.options as string[]).includes(value);
}

// One `type` comes as a string, a repeated one as an array of strings.
// Repeats are removed, so the result holds at most one value per media type.
// All unknown or empty values are reported in one message.
const typeFilterSchema = z
  .union([z.string(), z.array(z.string())])
  .transform((input, ctx) => {
    const values = [
      ...new Set(
        (Array.isArray(input) ? input : [input]).map((value) => value.trim()),
      ),
    ];
    const invalid = values.filter((value) => !isMediaType(value));
    if (invalid.length > 0) {
      ctx.addIssue({
        code: "custom",
        message:
          `Invalid type: ${invalid.map((value) => JSON.stringify(value)).join(", ")}. ` +
          `Expected one of: ${mediaTypeSchema.options.join(", ")}.`,
      });
      return z.NEVER;
    }
    return values.filter(isMediaType);
  });

export const listMediaQuerySchema = z
  .object({
    status: mediaStatusSchema.optional(),
    type: typeFilterSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    perPage: z.coerce.number().int().min(1).max(100).default(20),
    sort: z.enum(["rating"]).optional(),
    order: z.enum(["asc", "desc"]).optional(),
  })
  // `order` sets the direction of the rating sort only.
  .refine((query) => query.order === undefined || query.sort !== undefined, {
    error: 'Requires "sort"',
    path: ["order"],
    // Run even when another parameter is invalid, so that the client sees
    // every error at once.
    when: () => true,
  });

export const mediaIdParamsSchema = z.object({
  id: z.coerce.number().int().min(1).max(2147483647),
});

export type MediaTypeValue = z.infer<typeof mediaTypeSchema>;
export type MediaStatusValue = z.infer<typeof mediaStatusSchema>;
export type CreateMediaInput = z.infer<typeof createMediaSchema>;
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;
export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;
export type MediaIdParams = z.infer<typeof mediaIdParamsSchema>;

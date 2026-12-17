import { z } from "zod";

export const MAX_THREAD_TITLE_LENGTH = 120;
export const MAX_THREAD_CONTENT_LENGTH = 10000;
export const MAX_POST_CONTENT_LENGTH = 4000;
export const MAX_MENTIONS_PER_MESSAGE = 10;
export const MAX_REPLY_DEPTH = 2;

function countMentions(text: string): number {
  const matches = text.match(/(^|\s)@[a-zA-Z0-9_]{3,20}\b/g);
  return matches ? matches.length : 0;
}

export const forumTitleSchema = z
  .string()
  .trim()
  .min(8, "Title must be at least 8 characters.")
  .max(
    MAX_THREAD_TITLE_LENGTH,
    `Title cannot exceed ${MAX_THREAD_TITLE_LENGTH} characters.`
  );

export const forumThreadContentSchema = z
  .string()
  .trim()
  .min(24, "Discussion body must be at least 24 characters.")
  .max(
    MAX_THREAD_CONTENT_LENGTH,
    `Discussion body cannot exceed ${MAX_THREAD_CONTENT_LENGTH} characters.`
  )
  .refine(
    (val) => countMentions(val) <= MAX_MENTIONS_PER_MESSAGE,
    `Cannot mention more than ${MAX_MENTIONS_PER_MESSAGE} members in one thread.`
  );

export const forumPostContentSchema = z
  .string()
  .trim()
  .min(3, "Reply must be at least 3 characters.")
  .max(
    MAX_POST_CONTENT_LENGTH,
    `Reply cannot exceed ${MAX_POST_CONTENT_LENGTH} characters.`
  )
  .refine(
    (val) => countMentions(val) <= MAX_MENTIONS_PER_MESSAGE,
    `Cannot mention more than ${MAX_MENTIONS_PER_MESSAGE} members in one reply.`
  );

export const createThreadSchema = z
  .object({
    title: forumTitleSchema,
    categoryId: z.string().uuid("Select a valid forum category."),
    content: forumThreadContentSchema,
  })
  .strict();

export const updateThreadSchema = z
  .object({
    threadId: z.string().uuid("Invalid thread identifier."),
    title: forumTitleSchema,
    categoryId: z.string().uuid("Select a valid forum category."),
    content: forumThreadContentSchema,
  })
  .strict();

export const createPostSchema = z
  .object({
    threadId: z.string().uuid("Invalid thread identifier."),
    parentId: z.string().uuid("Invalid parent reply identifier.").nullable().optional(),
    content: forumPostContentSchema,
  })
  .strict();

export const updatePostSchema = z
  .object({
    postId: z.string().uuid("Invalid reply identifier."),
    content: forumPostContentSchema,
  })
  .strict();

export const createReportSchema = z
  .object({
    threadId: z.string().uuid().nullable().optional(),
    postId: z.string().uuid().nullable().optional(),
    reason: z
      .string()
      .trim()
      .min(3, "Select or provide a clear reason.")
      .max(60, "Reason cannot exceed 60 characters."),
    description: z
      .string()
      .trim()
      .max(1000, "Details cannot exceed 1,000 characters.")
      .nullable()
      .optional(),
  })
  .strict()
  .refine(
    (data) => Boolean(data.threadId) !== Boolean(data.postId),
    "A report must target either a single thread or a single reply."
  );

export const moderateThreadSchema = z
  .object({
    threadId: z.string().uuid("Invalid thread identifier."),
    action: z.enum(["hide", "restore", "remove", "lock", "unlock", "pin", "unpin"]),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const moderatePostSchema = z
  .object({
    postId: z.string().uuid("Invalid reply identifier."),
    action: z.enum(["hide", "restore", "remove"]),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const reviewReportSchema = z
  .object({
    reportId: z.string().uuid("Invalid report identifier."),
    status: z.enum(["reviewed", "dismissed", "action_taken"]),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const manageCategorySchema = z
  .object({
    categoryId: z.string().uuid("Invalid category identifier."),
    name: z.string().trim().min(2).max(50),
    description: z.string().trim().max(300).nullable().optional(),
    isActive: z.boolean(),
  })
  .strict();

export const forumListQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  categorySlug: z.string().trim().max(50).optional().default("all"),
  sort: z.enum(["latest", "popular", "most-replied"]).optional().default("latest"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
});

import type * as z from "zod";

/**
 * Validates `source` (typically `process.env`) against `schema`.
 *
 * Throws an `Error` listing every validation issue (one per line) when the
 * source is missing keys or holds malformed values, so startup failures are
 * readable in logs without exposing the values themselves.
 */
export function parseEnv<Schema extends z.ZodType>(
  schema: Schema,
  source: Readonly<Record<string, string | undefined>>,
): z.infer<Schema> {
  const result = schema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => {
        const path = issue.path.length > 0 ? issue.path.join(".") : "(root)";
        return `- ${path}: ${issue.message}`;
      })
      .join("\n");

    throw new Error(`Invalid environment variables:\n${details}`);
  }

  return result.data;
}

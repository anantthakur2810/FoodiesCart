import { z } from "zod";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new HttpError(400, issue?.message ?? "That request doesn't look right.");
  }
  return result.data;
}

export function readJson(c: any): Promise<unknown> {
  return c.req.json().catch(() => {
    throw new HttpError(400, "Expected a JSON body.");
  });
}

export const email = z
  .string()
  .trim()
  .min(5, "Enter a valid email address.")
  .max(160)
  .regex(/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/, "Enter a valid email address.")
  .transform((v) => v.toLowerCase());

export const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.");

export const money = z.number().min(0).max(100000);

export const orderStatuses = [
  "placed",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

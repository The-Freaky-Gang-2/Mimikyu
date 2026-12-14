import { z } from "zod";

/** Credentials sent by the back-office login form. */
export const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});
export type SignInInput = z.infer<typeof signInSchema>;

/** Public shape of a user, as returned by `GET /me`. */
export const userSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
});
export type User = z.infer<typeof userSchema>;

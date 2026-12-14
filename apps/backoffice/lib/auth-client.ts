import { createAuthClient } from "better-auth/react";
import { env } from "@/env";

/** Better Auth client, talking to the API's `/api/auth/*` routes. */
export const authClient = createAuthClient({ baseURL: env.NEXT_PUBLIC_API_URL });

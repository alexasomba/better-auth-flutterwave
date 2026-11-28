import { createAuthClient } from "better-auth/react";
import { anonymousClient } from "better-auth/client/plugins";
import { flutterwaveClient } from "better-auth-flutterwave/client";

export const authClient = createAuthClient({ plugins: [anonymousClient(), flutterwaveClient()] });

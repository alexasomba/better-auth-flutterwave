import { toNextJsHandler } from "better-auth/next-js";
import { handleAuth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(handleAuth);

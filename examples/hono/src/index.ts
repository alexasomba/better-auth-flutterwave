import { Hono } from "hono";
import { createAuth, type Bindings } from "./auth";

const app = new Hono<{ Bindings: Bindings }>();
const service = "hono-better-auth-flutterwave";

app.get("/", (c) => c.json({ service, health: "/health", auth: "/api/auth" }));
app.get("/health", (c) => c.json({ ok: true, service }));
app.on(["GET", "POST"], "/api/auth/*", async (c) => {
  const auth = await createAuth(c.env);
  return auth.handler(c.req.raw);
});
app.get("/billing/flutterwave/callback", (c) => {
  const txRef = c.req.query("tx_ref");
  if (!txRef) return c.json({ error: "Missing Flutterwave transaction reference." }, 400);
  return c.json({ txRef, verify: "/api/auth/flutterwave/transaction/verify" });
});

export default app;

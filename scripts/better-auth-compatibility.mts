import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { createAuthClient } from "better-auth/client";
import { organization } from "better-auth/plugins/organization";
import {
  flutterwave,
  type FlutterwavePlan,
  type FlutterwaveTransaction,
} from "better-auth-flutterwave";
import { flutterwaveClient } from "better-auth-flutterwave/client";

const baseURL = "http://localhost:3000";
const secretHash = "test-secret-hash";
const checkoutUrl = "https://checkout.example.test/flutterwave";
const auth = betterAuth({
  baseURL,
  secret: "a-development-only-secret-for-the-compatibility-test-123",
  database: memoryAdapter({
    user: [],
    account: [],
    session: [],
    organization: [],
    member: [],
    flutterwavePlan: [],
    flutterwaveProduct: [],
    flutterwaveTransaction: [],
    flutterwaveWebhookEvent: [],
  }),
  emailAndPassword: { enabled: true },
  plugins: [
    organization(),
    flutterwave({
      publicKey: "test-public-key",
      secretKey: "test-secret-key",
      secretHash,
      fetch: (input, init) => {
        assert.equal(input, "https://api.flutterwave.com/v3/payments");
        assert.equal(init?.method, "POST");
        return Promise.resolve(Response.json({ status: "success", data: { link: checkoutUrl } }));
      },
      organization: { enabled: true },
      subscription: {
        enabled: true,
        plans: [{ name: "starter", amount: 5000, currency: "NGN", interval: "monthly" }],
      },
    }),
  ],
});

let cookie = "";
const client = createAuthClient({
  baseURL,
  plugins: [flutterwaveClient()],
  fetchOptions: {
    customFetchImpl: async (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("origin", baseURL);
      if (cookie) headers.set("cookie", cookie);
      const response = await auth.handler(new Request(input, { ...init, headers }));
      cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
      return response;
    },
  },
});

const config = await auth.api.getFlutterwaveConfig();
const plans: FlutterwavePlan[] = config.plans;
assert.equal(plans[0]?.name, "starter");
assert.equal((await client.flutterwave.config()).data?.plans[0]?.name, "starter");

const unavailable = await client.flutterwave.transaction.list();
assert.equal(unavailable.error?.status, 401);

const signUp = await client.signUp.email({
  email: "customer@example.test",
  name: "Example Customer",
  password: "valid-test-password",
});
assert.ok(signUp.data, JSON.stringify(signUp.error));
assert.ok(cookie);
const checkout = await client.flutterwave.transaction.initialize(
  { amount: 5000, currency: "NGN", redirectUrl: `${baseURL}/billing/flutterwave/callback` },
  { throw: true },
);
assert.equal(checkout.url, checkoutUrl);

const result = await client.flutterwave.transaction.list(undefined, { throw: true });
const transactions: FlutterwaveTransaction[] = result.transactions;
assert.equal(transactions.length, 1);
assert.equal(transactions[0]?.txRef, checkout.txRef);
assert.equal(transactions[0]?.status, "pending");

const webhookBody = JSON.stringify({ event: "ignored.test.event", data: {} });
const webhookUrl = new URL("/api/auth/flutterwave/webhook", baseURL);
const unsigned = await auth.handler(
  new Request(webhookUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: webhookBody,
  }),
);
assert.equal(unsigned.status, 401);

const signature = createHmac("sha256", secretHash).update(webhookBody).digest("base64");
const signed = await auth.handler(
  new Request(webhookUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "flutterwave-signature": signature,
    },
    body: webhookBody,
  }),
);
assert.equal(signed.status, 200);
assert.deepEqual(await signed.json(), { received: true });

import { betterAuth } from "better-auth";
import { anonymous } from "better-auth/plugins";
import { flutterwave } from "better-auth-flutterwave";

export interface Bindings {
  BETTER_AUTH_URL?: string;
  BETTER_AUTH_SECRET?: string;
  FLUTTERWAVE_PUBLIC_KEY?: string;
  FLUTTERWAVE_SECRET_KEY?: string;
  FLUTTERWAVE_SECRET_HASH?: string;
}

const database: Record<string, unknown[]> = {
  user: [],
  session: [],
  account: [],
  verification: [],
  flutterwaveProduct: [],
  flutterwavePlan: [],
  flutterwaveTransaction: [],
  flutterwaveSubscription: [],
  flutterwaveWebhookEvent: [],
  flutterwaveRefund: [],
};

export async function createAuth(env: Bindings) {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  const {
    BETTER_AUTH_SECRET,
    FLUTTERWAVE_PUBLIC_KEY,
    FLUTTERWAVE_SECRET_KEY,
    FLUTTERWAVE_SECRET_HASH,
  } = env;
  if (!BETTER_AUTH_SECRET) throw new Error("Set BETTER_AUTH_SECRET in .dev.vars.");

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL ?? "http://localhost:8787",
    secret: BETTER_AUTH_SECRET,
    database: memoryAdapter(database),
    emailAndPassword: { enabled: true },
    plugins: [
      anonymous({ emailDomainName: "example.com" }),
      ...(FLUTTERWAVE_PUBLIC_KEY && FLUTTERWAVE_SECRET_KEY && FLUTTERWAVE_SECRET_HASH
        ? [
            flutterwave({
              publicKey: FLUTTERWAVE_PUBLIC_KEY,
              secretKey: FLUTTERWAVE_SECRET_KEY,
              secretHash: FLUTTERWAVE_SECRET_HASH,
              fetch: (...args) => globalThis.fetch(...args),
              billingPattern: "local",
              subscription: {
                enabled: true,
                plans: [{ name: "starter", amount: 5000, currency: "NGN", interval: "monthly" }],
              },
              products: { products: [{ name: "50 Credits Pack", price: 2500, currency: "NGN" }] },
            }),
          ]
        : []),
    ],
  });
}

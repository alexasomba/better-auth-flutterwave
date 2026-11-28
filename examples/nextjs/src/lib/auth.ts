import { getCloudflareContext } from "@opennextjs/cloudflare";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { anonymous } from "better-auth/plugins";
import { flutterwave } from "better-auth-flutterwave";

const database = memoryAdapter({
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
});

async function createAuth() {
  const worker = await getCloudflareContext({ async: true }).catch(() => undefined);
  const bindings = worker?.env as Record<string, string | undefined> | undefined;
  const variable = (key: string) => bindings?.[key] ?? process.env[key];
  const secret = variable("BETTER_AUTH_SECRET");
  const publicKey = variable("FLUTTERWAVE_PUBLIC_KEY");
  const secretKey = variable("FLUTTERWAVE_SECRET_KEY");
  const secretHash = variable("FLUTTERWAVE_SECRET_HASH");

  if (!secret) throw new Error("Set BETTER_AUTH_SECRET in the server environment.");
  return betterAuth({
    baseURL: variable("BETTER_AUTH_URL") ?? "http://localhost:3000",
    secret,
    database,
    emailAndPassword: { enabled: true },
    plugins: [
      anonymous({ emailDomainName: "example.com" }),
      ...(publicKey && secretKey && secretHash
        ? [
            flutterwave({
              publicKey,
              secretKey,
              secretHash,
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

let auth: Awaited<ReturnType<typeof createAuth>> | undefined;

export async function handleAuth(request: Request) {
  auth ??= await createAuth();
  return auth.handler(request);
}

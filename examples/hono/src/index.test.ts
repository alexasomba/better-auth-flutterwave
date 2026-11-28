import { expect, it, vi } from "vite-plus/test";
import app from "./index";

const origin = "http://localhost:8787";
const env = {
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: "flutterwave-hono-local-test-secret-disposable",
  FLUTTERWAVE_PUBLIC_KEY: "FLWPUBK_TEST-hono",
  FLUTTERWAVE_SECRET_KEY: "FLWSECK_TEST-hono",
  FLUTTERWAVE_SECRET_HASH: "hono-demo-fixture-webhook-hash",
};

function request(path: string, method = "GET", cookie?: string, body?: unknown) {
  return app.request(
    new Request(new URL(path, origin), {
      method,
      headers: {
        origin,
        "content-type": "application/json",
        ...(cookie ? { cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    undefined,
    env,
  );
}

it("authenticates checkout and verifies only the stored payment with a synthetic provider", async () => {
  let txRef = "";
  let amount = 0;
  const provider = vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input);
    if (url.pathname === "/v3/payments") {
      const request = JSON.parse(String(init?.body));
      txRef = request.tx_ref;
      amount = request.amount;
      return Response.json({ status: "success", data: { link: "https://checkout.example.test" } });
    }
    expect(url.pathname).toBe("/v3/transactions/verify_by_reference");
    expect(url.searchParams.get("tx_ref")).toBe(txRef);
    return Response.json({
      status: "success",
      data: { id: 123, tx_ref: txRef, amount, currency: "NGN", status: "successful" },
    });
  });
  vi.stubGlobal("fetch", provider);
  try {
    expect((await request("/health")).status).toBe(200);
    expect((await request("/api/auth/flutterwave/transaction/list")).status).toBe(401);

    const login = await request("/api/auth/sign-in/anonymous", "POST", undefined, {});
    expect(login.status).toBe(200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    expect(cookie).toBeTruthy();
    const products = await request("/api/auth/flutterwave/product/list", "GET", cookie);
    expect(await products.json()).toMatchObject({ products: [{ name: "50 Credits Pack" }] });

    const checkout = await request("/api/auth/flutterwave/transaction/initialize", "POST", cookie, {
      product: "50 Credits Pack",
      redirectUrl: `${origin}/billing/flutterwave/callback`,
    });
    expect(checkout.status).toBe(200);
    expect(await checkout.json()).toMatchObject({ kind: "checkout", txRef });
    expect(amount).toBe(2500);

    const verified = await request("/api/auth/flutterwave/transaction/verify", "POST", cookie, {
      txRef,
    });
    expect(verified.status).toBe(200);
    expect(await verified.json()).toMatchObject({ status: "successful", txRef });
    expect(provider).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
  }
});

# Better Auth Flutterwave

[English](README.md) · [Español](README.es-ES.md) · [Français](README.fr-FR.md)

Integra Flutterwave Standard Checkout, suscripciones, facturación de organizaciones y webhooks verificados en Better Auth.

## Instalación

```bash
npm install better-auth better-auth-flutterwave
```

Requiere Node.js 22 o posterior y Better Auth `>=1.4.22 <2`. Probado con Better Auth 1.4.22, 1.5.6,
1.6.35, 1.7.7 y 1.7.28.

## Configuración

Añade el plugin de servidor a tu instancia de Better Auth y guarda estas credenciales en el entorno
del servidor. Usa en `FLUTTERWAVE_SECRET_HASH` el hash secreto configurado para el webhook.

```ts
import { flutterwave } from "better-auth-flutterwave";

const payments = flutterwave({
  publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY!,
  secretKey: process.env.FLUTTERWAVE_SECRET_KEY!,
  secretHash: process.env.FLUTTERWAVE_SECRET_HASH!,
});
```

Incluye `payments` en el array `plugins` del servidor. Genera el esquema con la CLI correspondiente
a tu versión de Better Auth y aplícalo mediante el proceso de migración de tu base de datos.
[Guía de la CLI de Better Auth](https://better-auth.com/docs/concepts/cli)

```ts
import { createAuthClient } from "better-auth/client";
import { flutterwaveClient } from "better-auth-flutterwave/client";

export const authClient = createAuthClient({ plugins: [flutterwaveClient()] });
```

## Checkout

Los usuarios autenticados pueden iniciar un pago con un importe y una moneda o con un plan o
producto configurado. Para compras de precio fijo, define planes y productos en el servidor. El
servidor determina el correo de facturación y usa el precio y la moneda del catálogo.

```ts
const checkout = await authClient.flutterwave.transaction.initialize(
  {
    amount: 5_000,
    currency: "NGN",
    redirectUrl: new URL("/billing/flutterwave/callback", window.location.origin).href,
  },
  { throw: true },
);

window.location.assign(checkout.url);
```

Al regresar, pasa un solo identificador a `authClient.flutterwave.transaction.verify({ transactionId })`
o `authClient.flutterwave.transaction.verify({ txRef })`. Entrega el producto o activa el servicio
cuando el servidor confirme un pago exitoso con la referencia, el importe y la moneda esperados.

## Opciones de facturación

- **Suscripciones.** Configura un `paymentPlanId` numérico para que Flutterwave gestione las
  renovaciones con tarjeta. Omítelo para gestionar el plan de forma local. El precio base incluye
  el primer asiento. Los asientos adicionales se cobran según `seatAmount`.
- **Organizaciones y pagos divididos.** Habilita la facturación con el plugin de organizaciones de
  Better Auth y pasa un ID de organización autorizado como `referenceId`. Autoriza por separado
  las subcuentas existentes de Flutterwave que puedan recibir pagos divididos.
- **Operaciones de servidor.** El punto de entrada de servidor exporta `chargeSubscriptionRenewal`,
  `processScheduledFlutterwaveCancellations`, `refundFlutterwaveTransaction`,
  `reconcileFlutterwaveTransaction`, `reconcileFlutterwaveRefunds` y `syncFlutterwavePlans`.
  Ejecútalas desde rutas o tareas de servidor con autorización propia. Reutiliza el mismo
  `renewalId` al reintentar una renovación. Cancelar al final del periodo requiere una fecha de
  fin conocida y una tarea programada.
- **Flutterwave v4.** `createFlutterwaveV4Adapter` permite implementar cargos directos desde el
  servidor. Usa los campos de tarjeta cifrados según la especificación de Flutterwave. Usa la URL
  de pruebas al verificar tu integración, reutiliza las claves de idempotencia al reintentar y
  verifica cada cargo con el pedido pendiente antes de procesarlo.
  [API v4 de Flutterwave](https://developer.flutterwave.com/v4.0.0/docs/authentication)

## Webhooks

Configura `/api/auth/flutterwave/webhook` bajo la ruta base de Better Auth. El plugin verifica
`flutterwave-signature` sobre el cuerpo original de la solicitud con HMAC-SHA256 en base64 y el
hash secreto del webhook. Las entregas v3 antiguas usan `verif-hash`. Mantén los callbacks
idempotentes y conserva la restricción de unicidad del evento al migrar. Ante un evento v4
verificado, consulta el cargo y compáralo con el pedido pendiente antes de procesarlo.

## Ejemplos

Prueba la autenticación y la facturación con Flutterwave en [TanStack Start](examples/tanstack/README.es-ES.md),
[Next.js](examples/nextjs/README.md) o [Hono](examples/hono/README.md).

```sh
npm create better-auth-flutterwave@latest mi-app -- --template nextjs
```

Puedes elegir `tanstack`, `nextjs` o `hono`. TanStack Start es la opción predeterminada. El
creador estará disponible en npm tras su primera publicación. Las [versiones de GitHub](https://github.com/alexasomba/better-auth-flutterwave/releases)
también incluyen archivos de las plantillas.

Para exportar desde el repositorio tras instalar sus dependencias:

```sh
pnpm starter:export tanstack ./flutterwave-starter
```

La exportación usa la versión del plugin de este repositorio desde npm. Para una versión aún
sin publicar, ejecuta `vp pack` y `pnpm pack --pack-destination ./starter-pack`. Luego añade
`--tarball ./starter-pack/<paquete>.tgz` al comando de exportación.

## Skills para agentes

El paquete incluye [skills para agentes](skills/) junto al código, con guías de pagos para
[Next.js](skills/flutterwave-nextjs/SKILL.md) y [Hono](skills/flutterwave-hono/SKILL.md).

- Con [pnpm 12.11 o posterior](https://pnpm.io/agent-skills), instala el paquete directamente en
  tu proyecto y ejecuta `pnpm approve` para revisar sus skills. pnpm enlaza las aprobadas en los
  directorios de agentes configurados.
- Con [TanStack Intent](https://tanstack.com/intent/latest/docs/getting-started/quick-start-consumers)
  instalado en tu proyecto, ejecuta `pnpm exec intent list` y carga una skill por paquete y nombre.

```sh
pnpm exec intent load better-auth-flutterwave#better-auth-flutterwave-setup
```

## Desarrollo

```sh
vp install
vp pack
vp check
vp test
pnpm exec intent validate skills --check
```

MIT

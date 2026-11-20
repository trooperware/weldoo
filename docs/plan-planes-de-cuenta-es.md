# Plan de integración — Planes de cuenta (Freemium / Professional / Company / School)

Rama: `feature/account-plans` · Fuente: `Weldoo_Planes_de_cuenta.md` / `.docx` (Victor, 26/10/2026; ambos documentos tienen el mismo contenido) · Fecha del plan: 20/11/2026

## 1. Resumen

El documento define dos cosas distintas, que conviene planificar y desplegar por separado:

1. **Modelo de pago (nuevo).** Professional entra gratis en *Freemium*, que es de solo lectura, y pasa a *Professional* de pago para interactuar. Company y School son de pago desde el primer día. **Hoy no existe nada de esto**: no hay planes, suscripciones, pasarela de pago ni bloqueos por plan.
2. **Matriz de permisos por tipo de cuenta.** La mayor parte **ya está implementada**. Hay cuatro diferencias concretas: Company no puede crear eventos, falta el badge de tipo, no se puede cambiar el tipo de cuenta y falta la lista de asistentes.

Recomendación: hacer primero la parte 2, que es pequeña, no tiene dependencias externas y se puede desplegar sola. La parte 1 necesita decisiones de negocio (sección 5) y la integración con Stripe.

Correspondencia de nombres: *School* en el documento = `training_provider` en el código y la BD. *Professional* = `professional`. *Company* = `company`.

## 2. Estado actual frente al documento

| Funcionalidad del documento | Estado en el código | Diferencia |
| --- | --- | --- |
| Feed: publicar, reaccionar, comentar, compartir (los 3 tipos) | ✅ Implementado | — |
| Badge de tipo en cada post y en la cabecera del perfil (índigo / cian / verde) | ❌ No existe | **Nuevo** |
| Nombre de la organización como autor de posts de Company/School | ✅ `feed/page-query.ts` usa la organización | Verificar que coincide con `orgName` |
| Network: invitaciones y mensajes (los 3 tipos) | ✅ (los mensajes requieren conexión aceptada) | — |
| Jobs: aplicar solo Professional | ✅ `requireJobMember(request,"professional")` | — |
| Jobs: publicar y gestionar candidatos Company + School | ✅ School con `WELDOO_JOB_FORM_V23_ENABLED` (activo en prod) | — |
| Eventos: crear y gestionar **Company + School** | ⚠️ Solo `training_provider` (`lib/academy/management-access.ts`, RLS 0023). La BD **prohíbe** `company_id` con `type='sector_event'` (constraint `course_organisation_check`, 0064) | **Cambio de esquema + RLS + UI** |
| Eventos: "apuntarse" y "ver lista de asistentes" | ⚠️ Solo existe *interés* (`course_event_interests`), que explícitamente no es inscripción (E03). El creador no tiene lista de asistentes | **Decidir semántica** (5.6) |
| Eventos de pago (ej. 299 €) | ⚠️ Solo `price_text` informativo; no se cobra | Fuera de alcance salvo decisión |
| Academy: crear cursos Company + School; Professional los cursa con progreso | ✅ (0064, 0061) | — |
| Marketplace: vender solo Company; los demás contactan | ✅ `marketplaceActor(true)` exige `company` | — |
| Perfil: campos por tipo (skills solo Professional, tamaño y tipo de empresa solo Company) | ✅ Mayoritariamente | Revisar idiomas/certificaciones para organizaciones |
| **Cambiar tipo de cuenta (Settings)** | ❌ Settings solo muestra el tipo ("Account type") | **Nuevo**, con reglas de datos (5.7) |
| **Freemium solo lectura + Professional de pago** | ❌ No existe | **Nuevo** (fases 2–4) |
| **Company/School de pago desde el primer día** | ❌ No existe | **Nuevo** (fase 5) |
| Banner persistente "Activa Professional" | ❌ | **Nuevo** |

## 3. Arquitectura propuesta para los planes

### 3.1 Principio: aplicar los permisos en la base de datos, no solo en la UI

Supabase expone las tablas vía PostgREST con la clave anónima. Si Freemium se bloquea solo ocultando botones o en las rutas API de Next, un usuario Freemium puede comentar, conectar o aplicar llamando directamente a la API REST (es el mismo patrón que el fallo de escalada a admin corregido en la 0072). **Las políticas RLS de escritura deben comprobar el plan.**

### 3.2 Modelo de datos (siguiente migración libre, detrás de flag)

- `public.account_plans`: catálogo (`free`, `professional`, `company`, `school`), con los precios de Stripe por intervalo (mensual/anual).
- `public.account_subscriptions`: una fila por perfil con `plan`, `status` (`active`, `trialing`, `past_due`, `canceled`, `incomplete`), `current_period_end`, `stripe_customer_id`, `stripe_subscription_id`, `updated_at`. Solo la escribe el *service role* (webhook). El usuario solo puede leer la suya.
- `public.profile_can_interact(profile uuid) returns boolean`: `security definer`, `stable`, `search_path=''`. Es verdadero si el perfil está activo y tiene una suscripción vigente del plan adecuado (o un periodo de gracia).
- RLS: añadir `and public.profile_can_interact(auth.uid())` al `with check` de los INSERT de `comments`, `likes`/reacciones, `post_reposts`, `posts`, `connections`, `contact_requests`, `messages` / `send_direct_message`, `job_applications`, `course_event_interests` (si "apuntarse" requiere plan) y `marketplace_inquiries`. Revisar también las funciones RPC `security definer` que insertan en estas tablas, porque **se saltan RLS** y necesitan la comprobación dentro.
- Índice: `account_subscriptions(profile_id)` único, y `(stripe_customer_id)`.

### 3.3 Pagos: Stripe Billing

- **Checkout:** `POST /api/billing/checkout` (sesión verificada en el servidor, comprobación de origen como en el resto de rutas, `zod`) → crea una Stripe Checkout Session en modo `subscription`, con `client_reference_id = profile_id`.
- **Webhook:** `POST /api/billing/webhook`, firma verificada con `STRIPE_WEBHOOK_SECRET`, idempotente por `event.id` (tabla `billing_events`). Procesa `checkout.session.completed`, `customer.subscription.created/updated/deleted` e `invoice.payment_failed`. Escribe con el cliente admin.
- **Portal del cliente:** `POST /api/billing/portal`, para cambiar de mensual a anual, cancelar, actualizar la tarjeta y descargar facturas.
- **Impuestos:** Stripe Tax (IVA UE/España, reverse charge B2B para Company/School con NIF/VAT ID).
- **Variables nuevas** (a documentar en `.env.example`): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`, `STRIPE_PRICE_COMPANY_*`, `STRIPE_PRICE_SCHOOL_*`, `WELDOO_ACCOUNT_PLANS_ENABLED=false`.
- Desarrollo y staging siempre en **modo test** de Stripe.

### 3.4 Experiencia Freemium

- **Banner persistente** en el app shell para Professional Freemium: "Activa Professional", que lleva a checkout. Se puede cerrar por sesión, pero vuelve a aparecer.
- **Puntos de conversión** (modal "Pasa a Professional" en lugar de la acción): Apply now, Connect, Message/Send, Comment, Like/React, Repost, Publicar (composer) y contactar en Marketplace.
- **Mensajes recibidos:** según la decisión 5.3, mostrar remitente y fecha con el contenido difuminado, y un CTA.
- **Settings → pestaña "Plan y facturación":** plan actual, renovación, botón al portal de Stripe.
- Mantener la regla del proyecto: confirmaciones con modal Weldoo y avisos claros cuando una acción es irreversible (cancelación).

## 4. Fases

| Fase | Contenido | Depende de | Despliegue |
| --- | --- | --- | --- |
| **F0 — Decisiones** | Responder la sección 5 con Victor y el cliente; fijar precios | — | — |
| **F1 — Matriz de permisos** | (a) Badge de tipo en posts y cabecera de perfil; (b) Company puede crear y gestionar eventos: migración que relaja `course_organisation_check` para `sector_event` + RLS + `management-access` + "Create event" para Company; (c) lista de asistentes o interesados para el creador; (d) revisar campos de perfil por tipo | F0 (solo 5.6 para c) | Independiente, sin Stripe |
| **F2 — Modelo de planes** | Migración de planes (tablas, `profile_can_interact`, sin tocar RLS todavía), tipos generados, flag `WELDOO_ACCOUNT_PLANS_ENABLED` | F0 | Flag apagado |
| **F3 — Stripe** | Checkout, webhook idempotente, portal, pestaña Plan y facturación, Stripe Tax; tests del webhook con fixtures | F2 | Modo test en staging |
| **F4 — Freemium en vigor** | Migración que añade `profile_can_interact` a la RLS de escritura y a los RPC `security definer`; gating en API y UI; banner y modales de conversión; backfill de usuarios existentes (5.2) | F2, F3 | Activación por flag + comunicación a usuarios |
| **F5 — Company/School de pago** | Onboarding de organización con checkout obligatorio; estado "pendiente de pago" (5.4); bloqueo de publicar jobs, eventos, cursos y productos sin suscripción | F3, F4 | Flag |
| **F6 — Cambio de tipo de cuenta** | Flujo en Settings con validaciones y efectos sobre datos y suscripción (5.7) | F4, F5 | Flag |
| **F7 — QA y rollout** | Pruebas RLS negativas por plan (PostgREST directo), E2E del checkout en modo test, desktop/mobile contra v23, preflight y postcheck SQL como en el resto de migraciones | Todas | Producción |

Estimación orientativa (1 desarrollador): F1 3–4 días · F2 2 días · F3 4–5 días · F4 5–6 días · F5 3 días · F6 3–4 días · F7 3 días. Total ≈ 5–6 semanas, sin contar la espera de decisiones de F0.

## 5. Preguntas abiertas (bloquean F0)

1. **Precios** de Professional (mensual/anual), Company y School. ¿Hay prueba gratuita para Company/School? ¿Descuento anual?
2. **Usuarios existentes:** ¿todos los Professional actuales pasan a Freemium el día de la activación, o tienen un periodo de gracia o un plan gratuito heredado? ¿Y las Company/School que ya existen?
3. **Mensajes en Freemium:** el documento dice "ve todo" pero también "no puede leer ni responder" un mensaje. ¿Ve el contenido del mensaje recibido o solo que tiene uno?
4. **Company/School antes de pagar:** ¿pueden registrarse y completar el perfil sin pagar? ¿Qué ven hasta que pagan? ¿Qué pasa con sus ofertas, eventos y productos si la suscripción caduca (ocultar o mantener)?
5. **"Perfil público completo ❌" en Freemium:** ¿qué partes del perfil de un Freemium quedan ocultas a los demás?
6. **Eventos — "apuntarse":** ¿es el *interés* actual o una inscripción real con aforo (`capacity`) y lista de asistentes visible para el creador? ¿Weldoo cobra los eventos de pago o solo enlaza a una inscripción externa (`external_registration_url`)? ¿Freemium puede apuntarse?
7. **Cambio de tipo de cuenta:** ¿qué pasa con los datos al cambiar (ofertas publicadas, candidatos, cursos, productos y skills) y con la suscripción (prorrateo o cancelación)? Recomendación: solo permitirlo sin contenido publicado activo, o archivarlo.
8. **Freemium y Academy:** ¿puede cursar cursos gratuitos? ¿Y guardar ofertas o eventos? (el documento solo bloquea interacciones sociales y aplicar).
9. **Facturación:** ¿razón social y datos fiscales del emisor, moneda (EUR) y país de los clientes (solo UE)?

## 6. Riesgos

- **Bloqueo solo en UI:** se evita con la RLS de 3.2 y pruebas negativas vía PostgREST.
- **RPC `security definer`** que insertan contenido (p. ej. `send_direct_message`, `send_marketplace_inquiry`, `create_feed_repost`) se saltan RLS. Hay que añadir la comprobación del plan dentro de cada una.
- **Webhooks fuera de orden o duplicados:** idempotencia por `event.id` y guardar siempre el estado más reciente según `current_period_end` o `created`.
- **Rendimiento:** `profile_can_interact` se evalúa en cada INSERT. Debe ser `stable` con índice único por `profile_id`. Sin impacto en las lecturas.
- **Impacto en conversión y retención** de usuarios actuales: el backfill (5.2) y la comunicación deben estar decididos antes de activar F4.
- **Deuda previa:** el árbol de trabajo tiene unos 800 cambios sin commit que viajan con esta rama. Conviene hacer commit de esos cambios en `main` antes de empezar F1, para que los commits de esta rama solo contengan trabajo de planes.

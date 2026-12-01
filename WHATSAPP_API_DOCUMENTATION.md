# The Inba – WhatsApp AI Boutique Ordering Platform: API Documentation

> **Base URL:** `https://api.sewvee.com` (Production) / `https://api-stage.sewvee.com` (Staging) / `http://localhost:3020` (Local)
> **Note:** Existing endpoints under `/mobile/*`, `/auth/*`, and `/upload/*` remain unchanged. All new WhatsApp endpoints are additive under `/api/whatsapp/*`.

---

## 1. Meta Webhook & Flow Endpoints (Public, Signature-Verified)

### 1.1 `GET /api/whatsapp/webhook`
Meta webhook verification handshake.
- **Query Params:** `hub.mode`, `hub.verify_token`, `hub.challenge`
- **Behavior:** Verifies `hub.mode === 'subscribe'` and `hub.verify_token === process.env.META_VERIFY_TOKEN`. Returns raw `hub.challenge` with `200 OK`, or `403 Forbidden`.

### 1.2 `POST /api/whatsapp/webhook`
Receives incoming WhatsApp messages (`text`, `image`, `audio`, `interactive`, `nfm_reply` Flow responses) and delivery/read/failed `statuses`.
- **Security:** Validates `X-Hub-Signature-256` using HMAC-SHA256 with `META_APP_SECRET`.
- **Idempotency:** Checks `whatsapp_webhook_events` by `meta_message_id` / `event_hash`; duplicates return `200 OK` without reprocessing.
- **Response:** Immediate `200 OK` (`{ status: 'accepted' }`); heavy media/STT/collage work is dispatched to Bull queues.

### 1.3 `POST /api/whatsapp/flows/endpoint`
Handles encrypted WhatsApp Flow `data_exchange`, `INIT`, and `BACK` requests.
- **Security:** Validates `X-Hub-Signature-256`, decrypts AES-128-GCM payload using RSA-OAEP (`WHATSAPP_FLOW_PRIVATE_KEY`), and returns AES-GCM encrypted Base64 response.

---

## 2. Customer & Draft Order Integration Endpoints (Internal / Service Auth)

### 2.1 `POST /api/whatsapp/customers/identify`
Looks up or creates a customer in `customers` by normalized phone number (`country_code` + `mobile`, or `whatsapp_number`) scoped to `company_id`.
- **Request:** `{ phone: string, companyId: number, name?: string, location?: string }`
- **Response:** `{ isNew: boolean, customer: { id, customerId, name, mobile, countryCode } }`
- **Guarantee:** Uses `SELECT ... FOR UPDATE` / normalized phone lookup to prevent duplicate customer rows.

### 2.2 `POST /api/whatsapp/orders/draft`
Creates or resumes an active `whatsapp_draft_orders` session for a customer.
- **Request:** `{ customerId: number, companyId: number, serviceType?: string }`
- **Response:** `{ draftOrderId: number, draftCode: string, status: string, outfits: [] }`

### 2.3 `POST /api/whatsapp/orders/:draftOrderId/outfits`
Adds a new outfit to the parent draft order.
- **Request:** `{ outfitId?: number, outfitType: string, outfitOrderType: 'STITCHING' | 'ALTERATION', urgency?: 'NORMAL' | 'URGENT' }`
- **Response:** `{ outfit: DraftOutfit }`

### 2.4 `PATCH /api/whatsapp/outfits/:draftOutfitId`
Updates outfit details, delivery date, or instructions; `DELETE /api/whatsapp/outfits/:draftOutfitId` removes an outfit before final confirmation.

### 2.5 `POST /api/whatsapp/outfits/:draftOutfitId/measurements`
Saves outfit-specific measurements mapped to `measurements.id` (or custom `measurement_name`) + `unit`.
- **Request:** `{ unit: 'in' | 'cm', items: [{ measurementId?: number, measurementName: string, value: string }] }`

### 2.6 `POST /api/whatsapp/outfits/:draftOutfitId/media`
Attaches categorized reference images or voice notes to a specific outfit.
- **Categories:** `FRONT_NECK`, `BACK_NECK`, `SLEEVE_DESIGN`, `AARI_WORK`, `ZARDOSI_WORK`, `THREAD_WORK`, `OVERALL_BLOUSE`, `OTHER` (plus `AUDIO` for voice notes).
- **Also supports `PATCH /api/whatsapp/media/:mediaId/category`** to recategorize before confirmation.

### 2.7 `POST /api/whatsapp/outfits/:draftOutfitId/collage`
Triggers synchronous or queued generation of the per-outfit Design Reference Sheet (PNG/PDF), uploads via `AwsService`, stores URL on the draft outfit, and optionally sends it to the customer on WhatsApp.

### 2.8 `POST /api/whatsapp/orders/:draftOrderId/confirm`
Executes a TypeORM `QueryRunner` transaction:
1. Validates at least 1 outfit, accepted terms, and required fields.
2. Generates official `order_number` (`ORD-XXX`) using existing `OrderService` logic.
3. Inserts `Order` (`order_source = 'WHATSAPP'`, `order_type = 'TAILORING'`), `OrderOutfit`s, `OrderOutfitQuantity`s, `OrderMeasurement`s, and `OrderPhoto`s (originals, cropped images, collages, voice notes).
4. Marks `whatsapp_draft_orders.status = 'CONFIRMED'` and links `confirmed_order_id`.
5. Emits `RealtimeGateway.broadcastToCompany()` so `Sewvee-Business-Web` updates immediately.
- **Response:** `{ orderId: number, orderNumber: string, status: 'CONFIRMED' }`

### 2.9 `GET /api/whatsapp/orders/:orderId` & `GET /api/whatsapp/orders/:orderId/status`
Retrieves WhatsApp-enriched order details (collages, cropped vs original photos, voice transcriptions) and live `order_status_master` progress.

---

## 3. Mobile Reference Crop Editor Endpoints (Expiring Token Auth)

Used by `sewvee-customer-web` at `/reference-editor?token=<jwt>`:
- **`GET /api/whatsapp/editor/session`**: Validates short-lived HMAC JWT (`scope: 'wa_crop_editor'`), returns draft outfit details, existing photos, and `waReturnUrl`.
- **`POST /api/whatsapp/editor/crop`**: Accepts multipart/form-data cropped image + `{ mediaId, cropMetadata }`, uploads via `AwsService` (preserving `original_url`), updates `cropped_url`, and notifies the WhatsApp session.

---

## 4. Staff Admin & Handoff Endpoints (Protected by `JwtAuthGuard` + `RolesGuard`)

Used by `Sewvee-Business-Web` (`/dashboard/whatsapp`):
- **`GET /api/whatsapp/admin/status`**: Returns masked connection health (Phone Number ID, WABA ID, Webhook status, AI provider status—never secrets).
- **`GET /api/whatsapp/admin/flows`** / **`POST /api/whatsapp/admin/flows/sync`** / **`POST /api/whatsapp/admin/flows/:id/publish`**: Manage and validate `/whatsapp/flows/*.json`.
- **`GET /api/whatsapp/admin/templates`**: List Meta template approval statuses.
- **`GET /api/whatsapp/admin/conversations`** & **`GET /api/whatsapp/admin/conversations/:sessionId/messages`**: View conversation logs and active sessions.
- **`POST /api/whatsapp/admin/conversations/:sessionId/handoff`**: Toggle `human_handoff_active` and allow staff to send direct WhatsApp replies (within 24h window or via template).
- **`GET /api/whatsapp/admin/webhooks/failed`** & **`POST /api/whatsapp/admin/webhooks/:eventId/retry`**: Inspect and retry failed webhook/media jobs.
- **`POST /api/whatsapp/admin/test-message`**: Send a test template/text message to a specified number.

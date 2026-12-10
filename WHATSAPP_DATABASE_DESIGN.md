# The Inba – WhatsApp AI Boutique Ordering Platform: Database Design

## 1. Design Principles
- **Non-Destructive:** Zero modifications to existing production data; all schema changes are additive TypeORM migrations (`synchronize: false`).
- **Reuse Core Tables:** Final confirmed orders live in `customers`, `orders`, `order_outfits`, `order_outfit_quantities`, `order_measurements`, `order_photos`, and `order_requests`.
- **Draft Isolation:** In-progress WhatsApp sessions and multi-outfit drafts use dedicated `whatsapp_*` tables so abandoned conversations never consume `ORD-XXX` order numbers or clutter `orders`.

---

## 2. Additive Alterations to Existing Tables

### 2.1 `orders` (Existing Table)
| Column | Type | Default / Nullable | Purpose |
| :--- | :--- | :--- | :--- |
| `order_source` | `varchar(30)` | `NULL` (backwards-compatible) | Identifies `'WHATSAPP'`, `'CUSTOMER_WEB'`, `'CUSTOMER_MOBILE'`, `'STAFF'` |

### 2.2 `order_photos` (Existing Table)
| Column | Type | Default / Nullable | Purpose |
| :--- | :--- | :--- | :--- |
| `sub_category` | `varchar(50)` | `NULL` | Stores WhatsApp design area (`FRONT_NECK`, `BACK_NECK`, `SLEEVE_DESIGN`, `AARI_WORK`, `ZARDOSI_WORK`, `THREAD_WORK`, `OVERALL_BLOUSE`, `OTHER`, `COLLAGE`) |
| `cropped_url` | `varchar` | `NULL` | Cropped image URL while preserving `file_url` as untouched original |
| `caption` | `text` | `NULL` | Optional customer description |
| `transcript` | `text` | `NULL` | Tamil/English/Tanglish transcription for `AUDIO` rows |

---

## 3. New `whatsapp_*` Tables

### 3.1 `whatsapp_sessions`
Tracks persistent conversation state and human handoff per `(company_id, wa_phone)`.
- `id` (PK, serial)
- `company_id` (`integer`, FK -> `companies.id`)
- `wa_phone` (`varchar(20)`, E.164 digits without `+`, indexed)
- `customer_id` (`integer`, nullable, FK -> `customers.id`)
- `active_draft_order_id` (`integer`, nullable, FK -> `whatsapp_draft_orders.id`)
- `current_outfit_id` (`integer`, nullable, FK -> `whatsapp_draft_outfits.id`)
- `current_step` (`varchar(60)` — e.g. `WELCOME`, `IDENTIFY_CUSTOMER`, `SELECT_SERVICE`, `OUTFIT_MENU`, `WAITING_FOR_MEASUREMENTS`, `WAITING_FOR_REFERENCE_PHOTOS`, `WAITING_FOR_VOICE_NOTE`, `ORDER_REVIEW`, `HUMAN_HANDOFF`)
- `status` (`varchar(30)` — `ACTIVE`, `COMPLETED`, `CANCELLED`, `HANDOFF`)
- `language_pref` (`varchar(10)` — `en`, `ta`, `tanglish`)
- `human_handoff_active` (`boolean`, default `false`)
- `assigned_staff_id` (`integer`, nullable)
- `last_customer_message_at` (`timestamp`, used to enforce Meta's 24-hour service window)
- `context_json` (`jsonb`, lightweight step metadata)
- `created_at`, `updated_at` (`timestamp`)
- **Unique Constraint:** `(company_id, wa_phone)`

### 3.2 `whatsapp_draft_orders`
Holds the parent draft order before final confirmation.
- `id` (PK, serial)
- `draft_code` (`varchar(30)`, unique, e.g. `INBA-DRAFT-00042`)
- `company_id` (`integer`)
- `customer_id` (`integer`, FK -> `customers.id`)
- `service_type` (`varchar(40)` — `STITCHING`, `ALTERATION`)
- `delivery_date` (`date`, nullable)
- `trial_date` (`date`, nullable)
- `delivery_method` (`varchar(50)`, nullable)
- `shipping_address` (`jsonb`, nullable)
- `terms_accepted` (`boolean`, default `false`)
- `terms_accepted_at` (`timestamp`, nullable)
- `status` (`varchar(30)` — `IN_PROGRESS`, `CONFIRMED`, `CANCELLED`, `EXPIRED`)
- `confirmed_order_id` (`integer`, nullable, FK -> `orders.id`)
- `created_at`, `updated_at`

### 3.3 `whatsapp_draft_outfits`
Each outfit within a draft order, keeping measurements, media, and instructions strictly isolated.
- `id` (PK, serial)
- `draft_order_id` (`integer`, FK -> `whatsapp_draft_orders.id` ON DELETE CASCADE)
- `outfit_sequence` (`integer`, e.g., 1, 2, 3)
- `catalog_outfit_id` (`integer`, nullable, FK -> `outfits.id`)
- `section_id` (`integer`, nullable)
- `outfit_type` (`varchar(255)`)
- `outfit_order_type` (`varchar(20)` — `STITCHING` | `ALTERATION`)
- `urgency` (`varchar(20)` — `NORMAL` | `URGENT`)
- `measurements_json` (`jsonb`, `[{ measurementId, measurementName, value, unit }]`)
- `instructions` (`text`, nullable)
- `delivery_date` (`date`, nullable)
- `collage_url` (`varchar`, nullable)
- `collage_pdf_url` (`varchar`, nullable)
- `completion_status` (`varchar(30)` — `DRAFT`, `MEASUREMENTS_DONE`, `MEDIA_DONE`, `COMPLETE`)
- `created_at`, `updated_at`

### 3.4 `whatsapp_draft_media`
Stores every uploaded photo and voice note per `draft_outfit_id`.
- `id` (PK, serial)
- `draft_order_id` (`integer`, FK -> `whatsapp_draft_orders.id` ON DELETE CASCADE)
- `draft_outfit_id` (`integer`, FK -> `whatsapp_draft_outfits.id` ON DELETE CASCADE)
- `customer_id` (`integer`, FK -> `customers.id`)
- `media_type` (`varchar(20)` — `IMAGE` | `AUDIO`)
- `category` (`varchar(50)` — `FRONT_NECK`, `BACK_NECK`, `SLEEVE_DESIGN`, `AARI_WORK`, `ZARDOSI_WORK`, `THREAD_WORK`, `OVERALL_BLOUSE`, `OTHER`, `AUDIO`)
- `meta_media_id` (`varchar(100)`, nullable)
- `original_url` (`varchar`)
- `cropped_url` (`varchar`, nullable)
- `crop_metadata` (`jsonb`, nullable — `{ x, y, width, height, rotation, zoom }`)
- `caption` (`text`, nullable)
- `duration_seconds` (`integer`, nullable)
- `transcript` (`text`, nullable)
- `transcript_confirmed` (`boolean`, default `false`)
- `created_at`

### 3.5 `whatsapp_webhook_events`
Guarantees idempotency and powers retry controls in the Staff Admin module.
- `id` (PK, serial)
- `meta_message_id` (`varchar(120)`, unique, nullable)
- `event_type` (`varchar(50)` — `MESSAGE`, `STATUS`, `FLOW`)
- `wa_phone` (`varchar(20)`, nullable)
- `payload` (`jsonb`)
- `processing_status` (`varchar(20)` — `RECEIVED`, `PROCESSED`, `FAILED`)
- `error_message` (`text`, nullable)
- `retry_count` (`integer`, default `0`)
- `created_at`, `processed_at`

### 3.6 `whatsapp_message_logs`
Audit trail of inbound/outbound messages for Staff Dashboard conversation logs & handoff.
- `id` (PK, serial)
- `session_id` (`integer`, FK -> `whatsapp_sessions.id`)
- `direction` (`varchar(10)` — `INBOUND` | `OUTBOUND`)
- `message_type` (`varchar(30)` — `TEXT`, `INTERACTIVE`, `FLOW`, `IMAGE`, `AUDIO`, `DOCUMENT`, `TEMPLATE`)
- `meta_message_id` (`varchar(120)`, nullable)
- `delivery_status` (`varchar(20)` — `SENT`, `DELIVERED`, `READ`, `FAILED`, nullable)
- `content_summary` (`text`)
- `media_url` (`varchar`, nullable)
- `created_at`

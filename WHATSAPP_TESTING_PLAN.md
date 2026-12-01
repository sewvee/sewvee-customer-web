# The Inba – WhatsApp AI Boutique Ordering Platform: Testing Plan

## 1. Test Pyramid & Tooling
- **Backend Unit & Integration (`Sewvee-Backend-API`):** Jest + Supertest against a dedicated test PostgreSQL database and mocked Meta Graph API (`nock`/Jest mocks).
- **Flow JSON Validation:** Automated schema tests against Meta WhatsApp Flow JSON specifications for all 8 files in `whatsapp/flows/`.
- **Frontend & Mobile Crop Editor (`sewvee-customer-web`):** Playwright E2E + responsive device emulation (iPhone Safari viewport `390x844`, Android Chrome viewport `360x800`, tablet `768x1024`).
- **Staff Dashboard (`Sewvee-Business-Web`):** Integration & UI verification for order display, collages, audio playback, transcripts, and handoff.

---

## 2. Mandatory Test Matrix (23 Core Scenarios)

| # | Scenario | Verification Criteria |
| :--- | :--- | :--- |
| 1 | **New customer registration** | Phone not in `customers` -> Flow collects name/location -> creates 1 row with `CUxx` ID. |
| 2 | **Existing customer identification** | Known `mobile` or `whatsapp_number` -> retrieves existing `customers.id` & `customer_id`, greets by name. |
| 3 | **Duplicate customer prevention** | Concurrent webhook/identify requests for same normalized phone -> only 1 `customers` record created. |
| 4 | **New stitching order** | Welcome -> `New stitching order` -> creates `whatsapp_draft_orders` (`INBA-DRAFT-*`). |
| 5 | **One outfit order** | Single outfit -> measurements + photos + date + terms -> confirms -> 1 `Order` (`ORD-XXX`) + 1 `OrderOutfit`. |
| 6 | **Multiple outfits in one order** | 3 outfits (Bridal, Reception, Simple) -> 1 `Order` (`ORD-XXX`) with 3 `OrderOutfit`s; zero cross-contamination of photos/measurements/notes. |
| 7 | **Outfit editing** | Return to Outfit 01 before confirmation -> update notes/measurements -> Outfit 02 & 03 remain untouched. |
| 8 | **Outfit deletion before confirmation** | Delete Outfit 02 -> remaining outfits re-sequenced cleanly; associated draft media removed. |
| 9 | **Measurements** | Dynamic fields loaded from `outfit_measurement_mappings`; numeric + unit + custom fields saved to `order_measurements`. |
| 10 | **Multiple reference photos** | Upload 3 Front Neck + 2 Back Neck + 4 Sleeve photos -> all persisted in `AwsService` & linked to `draft_outfit_id`. |
| 11 | **Photo categorization** | Assign all 8 categories (`FRONT_NECK` .. `OTHER`) and recategorize a photo before confirmation. |
| 12 | **Cropping & original preservation** | Open `/reference-editor?token=...`, zoom/rotate/crop -> `cropped_url` saved, `original_url` untouched. |
| 13 | **Automatic collage generation** | Generates 1 PNG/PDF collage per outfit with category headings & multi-page pagination; sent to WhatsApp & saved. |
| 14 | **Voice-note upload** | OGG/AAC/MP3 WhatsApp audio downloaded, validated, stored in `AwsService`, attached to active outfit. |
| 15 | **Transcription & confirmation** | Tamil/English/Tanglish STT saved; ambiguous measurements trigger confirmation prompt instead of silent overwrite. |
| 16 | **Incomplete order recovery** | Abandon after Outfit 01 measurements -> return hours/days later -> resumes at exact `current_step` & `current_outfit_id`. |
| 17 | **Duplicate webhook events** | Replay identical `meta_message_id` payload 3x -> processed once, no duplicate outfits/media/orders. |
| 18 | **Failed media downloads** | Simulate Meta Media API 500/timeout -> job retries with backoff, logs in `whatsapp_webhook_events`, staff retry works. |
| 19 | **WhatsApp Flow submissions** | Encrypted `INIT` / `data_exchange` / `nfm_reply` round-trip verified with RSA/AES-GCM test keys. |
| 20 | **Final order creation** | Transactional commit creates `Order` (`order_source='WHATSAPP'`), sends WhatsApp confirmation with exact `order_number`. |
| 21 | **Staff dashboard integration** | `Sewvee-Business-Web` displays WhatsApp badge, all outfits, measurements, original & cropped photos, collages, audio & transcripts. |
| 22 | **Human handoff** | Customer selects `Talk to our team` -> bot pauses (`human_handoff_active = true`), staff replies via dashboard. |
| 23 | **Expired customer service window** | `last_customer_message_at > 24h` -> free-form send blocked, system automatically selects approved Meta template. |

---

## 3. Responsive & Cross-Device Matrix (`/reference-editor`)
- **iOS Safari (iPhone SE 375px, iPhone 15 390px):** Touch pinch-to-zoom, drag, 90° rotate, save crop, and `wa.me` return link.
- **Android Chrome (360px, 412px):** File/crop canvas memory stability on high-res (12MP+) camera photos.
- **Desktop Chrome (1280px+):** Fallback support if customer opens link on WhatsApp Web.

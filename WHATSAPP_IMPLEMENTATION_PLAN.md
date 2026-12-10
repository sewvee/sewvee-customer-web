# The Inba – WhatsApp AI Boutique Ordering Platform: Implementation Plan

## 1. Phased Delivery Strategy

Each phase ends with verification tests, a file/change report, and an explicit approval gate before proceeding to production-impacting steps.

| Phase | Scope | Primary Repos | Key Deliverables |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Repository audit, architecture & technical plan | `sewvee-customer-web` (docs) | `WHATSAPP_ARCHITECTURE.md`, `WHATSAPP_IMPLEMENTATION_PLAN.md`, `WHATSAPP_API_DOCUMENTATION.md`, `WHATSAPP_DATABASE_DESIGN.md`, `WHATSAPP_TESTING_PLAN.md` |
| **Phase 2** | WhatsApp Cloud API connection, webhook & messaging service | `Sewvee-Backend-API` | `.env.example`, `src/whatsapp/` skeleton, `whatsapp-webhook` (GET verify + POST HMAC-SHA256 + idempotency), `whatsapp-messaging`, `whatsapp-template`, `whatsapp_webhook_events` migration |
| **Phase 3** | Conversation engine & customer identification | `Sewvee-Backend-API` | `whatsapp-session` state machine, phone normalization (`+91` / 10-digit) matching `customers` without duplicates, Welcome menu (`New stitching order`, `Existing order enquiry`, `Alteration`, `Talk to our team`), 24h window guard |
| **Phase 4** | WhatsApp Flow generator & order collection | `Sewvee-Backend-API` | `whatsapp-flows` module, `/whatsapp/flows/*.json` (8 flows), schema validator, Meta Graph API upload/publish client, RSA/AES-GCM Flow endpoint encryption & signature verification |
| **Phase 5** | Multiple outfits & dynamic measurement management | `Sewvee-Backend-API` | `whatsapp_draft_orders` & `whatsapp_draft_outfits`, add/review/edit/delete outfit loop, dynamic measurement screens from `measurements` + `outfit_measurement_mappings`, unit & custom measurement support |
| **Phase 6** | Media uploads, mobile crop editor & collage generator | `Sewvee-Backend-API`, `sewvee-customer-web` | `whatsapp-media` (Meta media download -> `AwsService`), photo categorization (8 categories), `/reference-editor` mobile-first crop/zoom/rotate page with expiring JWT, `whatsapp-collage` per-outfit PNG/PDF sheet generator |
| **Phase 7** | Voice-note processing & AI assistant | `Sewvee-Backend-API` | Audio download & format validation, Tamil/English/Tanglish STT worker, `whatsapp-ai-assistant` with deterministic tool-calling (read-only/draft-safe), ambiguity confirmation prompts, human handoff trigger |
| **Phase 8** | Backend order commit & Staff Dashboard integration | `Sewvee-Backend-API`, `Sewvee-Business-Web` | Transactional `confirmOrder` creating `Order` (`ORD-XXX`), `OrderOutfit`, `OrderMeasurement`, `OrderPhoto`; `Sewvee-Business-Web` order source badge, collages, cropped/original photos, audio/transcripts, and `/dashboard/whatsapp` admin + handoff console |
| **Phase 9** | Security hardening, QA automation & staging/prod rollout | All | Rate limiting, file/MIME validation, full E2E & responsive Android/iOS test suite, Meta App Review checklist, staging deployment & smoke verification |

---

## 2. Detailed WhatsApp Flow Design (`/whatsapp/flows/`)

All Flow JSONs are stored separately from business logic in `Sewvee-Backend-API/whatsapp/flows/` and validated before upload:

| Flow File | Screens & Purpose | Data Exchange Endpoint? |
| :--- | :--- | :--- |
| `customer-registration.json` | Collects `name`, `location`/city, optional email/WhatsApp confirmation for new customers | No (static submit) |
| `service-selection.json` | Selects service (`Stitching`, `Alteration`, `Bridal Package`) & urgency (`NORMAL` / `URGENT`) | No |
| `garment-selection.json` | Dynamic garment list populated from `outfits` & `sections` catalog (`Blouse`, `Kurti`, `Lehenga`, etc.) | Yes (`INIT` loads catalog) |
| `outfit-details.json` | Outfit-specific options (cut, front/back neck style, sleeve style, lining/fabric requirements, notes) | Yes |
| `measurement-collection.json` | Dynamic numeric inputs + unit (`in`/`cm`) + custom fields based on `outfit_measurement_mappings` | Yes (`INIT` loads fields & saved customer history) |
| `delivery-requirements.json` | `delivery_date`, `trial_date`, `delivery_method` (`BOUTIQUE_PICKUP` / `SHIPPING`), shipping address | Yes (validates lead time) |
| `terms-confirmation.json` | Displays The Inba stitching & alteration terms + acceptance checkbox | No |
| `final-order-confirmation.json` | Displays itemized draft summary (order ref, outfit count, dates) + final `Confirm Order` submit | Yes (`data_exchange` triggers transactional commit) |

---

## 3. Meta Account Setup & Required Credentials

### 3.1 Meta Business & WhatsApp Cloud API Setup Steps
1. **Meta Business Portfolio:** Verify The Inba business entity in Meta Business Manager.
2. **Meta Developer App:** Create an app of type **Business**, add the **WhatsApp** product.
3. **WhatsApp Business Account (WABA) & Phone Number:** Link The Inba's dedicated business phone number (must not be active on the standard WhatsApp/WhatsApp Business mobile app), complete OTP verification, and obtain `META_PHONE_NUMBER_ID` and `META_WABA_ID`.
4. **System User Permanent Token:** Create an Admin System User in Business Manager, assign the WABA and App, and generate a permanent token with `whatsapp_business_messaging` and `whatsapp_business_management` permissions.
5. **Webhook Configuration:** Set Callback URL to `https://<api-domain>/api/whatsapp/webhook`, set `META_VERIFY_TOKEN`, and subscribe to `messages` (and `message_template_status_update`).
6. **WhatsApp Flows Encryption Key:** Generate a 2048-bit RSA keypair; upload the public key to Meta via `POST /{phone_number_id}/whatsapp_business_encryption` and store the private key in `WHATSAPP_FLOW_PRIVATE_KEY`.
7. **Message Templates:** Submit and get approval for utility templates (e.g., `inba_order_confirmation`, `inba_resume_order_reminder`, `inba_collage_ready`, `inba_staff_handoff_reply`) for out-of-window notifications.

### 3.2 Environment Variables (`.env.example` Placeholders)
```env
META_APP_ID=
META_APP_SECRET=
META_ACCESS_TOKEN=
META_PHONE_NUMBER_ID=
META_WABA_ID=
META_VERIFY_TOKEN=
META_GRAPH_API_VERSION=v21.0
WHATSAPP_WEBHOOK_URL=
WHATSAPP_FLOW_PRIVATE_KEY=
WHATSAPP_FLOW_PRIVATE_KEY_PASSPHRASE=
WHATSAPP_DEFAULT_COMPANY_ID=
WHATSAPP_CROP_LINK_SECRET=
WHATSAPP_CROP_EDITOR_BASE_URL=
AI_PROVIDER=openai
AI_PROVIDER_API_KEY=
AI_STT_PROVIDER=
AI_STT_API_KEY=
```

---

## 4. Complexity & Risk Assessment

| Area | Complexity | Key Risks & Mitigations |
| :--- | :--- | :--- |
| Webhook, Messaging & Idempotency | Medium | Duplicate/out-of-order webhooks -> `whatsapp_webhook_events` unique `message_id` constraint |
| State Engine & Multi-Outfit Drafts | High | Partial abandonment & outfit switching -> normalized draft tables + explicit `current_outfit_id` pointer |
| WhatsApp Flows + RSA/AES Encryption | High | Strict Meta payload encryption & Flow JSON schema rules -> dedicated `FlowValidatorService` + official crypto middleware |
| Mobile Crop Editor (`/reference-editor`) | Medium | iOS Safari / Android Chrome canvas memory limits -> reuse `react-easy-crop` + `File`/`Blob` upload to `AwsService` |
| Automatic Collage Generator | Medium-High | Multi-image pagination & print quality -> server-side `sharp` + `pdfkit` in Bull worker |
| Tamil/English/Tanglish STT & AI | High | Tanglish measurement misrecognition -> AI restricted to tool-calling on drafts; explicit customer confirmation required for any extracted numbers |
| Staff Dashboard & Admin Module | Medium | Preserving existing UI parity -> additive WhatsApp badges/tabs in `Sewvee-Business-Web` |

# Roomwise: Product Requirements Document

**Status:** Draft for team review
**Market:** UK first, GBP default
**Sections marked "Added" were not in the original text and need team review.**

---

## 1. Background and context (Added)

Furnishing or redecorating a room is a chain of small, tedious jobs. People measure the room with a tape, search several retailer websites, try to judge whether a product matches the style they already have, guess whether it will fit, and imagine the end result. Each step is slow, and mistakes (a sofa that doesn't fit, a rug that clashes) are expensive and awkward to undo.

Phone cameras are universal and AI can now interpret photos and assemble coherent design ideas. That makes it possible to shorten the path from "here is my room" to "here is a shopping list that fits my space, style and budget". The main risks are trust ones: dimensions estimated from photos can be wrong, and AI can invent products. Roomwise is designed around that: measurements are always editable and labelled with their confidence, only catalogue-verified products are shown, and fit is checked by deterministic geometry rather than AI assertions.

Roomwise is being built as a team entry for the AI challenge (Step Change, Team 2). The initial focus is UK-based people redecorating a living room on a limited budget using a smartphone, with a broader ambition to serve anyone, across budgets and room sizes.

## 2. Product vision and objectives

**Vision:** Make confident, affordable interior design accessible to people with any room size, budget or design experience.

- Reduce time from room capture to a usable shopping shortlist.
- Improve confidence in size, style and budget fit before purchase.
- Offer a cohesive design rather than disconnected product recommendations.
- Be transparent about measurement uncertainty, product availability and sponsored results.

## 3. Problem statement

Furnishing or redecorating a room is time-consuming, fragmented and full of guesswork. People spend hours measuring spaces, browsing furniture websites and trying to imagine how everything will look together. Roomwise simplifies interior design by combining smartphone room scanning, AI-powered recommendations, 3D visualisation and furniture shopping into one seamless experience, tailored to any space, style or budget.

- Manual tape-measure surveys are inconvenient and error-prone.
- Furniture is scattered across multiple retailer sites.
- It is difficult to assess whether products match an existing interior.
- Users struggle to picture the end result.
- Research and comparison take too much time.

## 4. Users and jobs to be done

Broad ambition: anyone, across budgets and room sizes. **MVP focus: Sophie.** James is a future persona (see section 18), because serving a luxury budget needs a premium, partly bespoke catalogue, which is a much bigger data problem.

### Persona 1: Sophie, the Budget-Conscious Renter (MVP focus)
Age 27 | Budget: £500-£1,500

**Goal:** Make her small rented flat stylish without overspending.

**Key pain points:**
- Limited space: unsure what furniture will fit.
- Tight budget: struggles to find affordable, stylish options.
- Endless browsing: furniture is scattered across websites.
- Design uncertainty: can't visualise how pieces will look together.

**Core need:** "Help me create a beautiful space without breaking the bank or wasting hours searching."

### Persona 2: James, the Luxury Homeowner (future)
Age 45 | Budget: £50,000-£150,000+

**Goal:** Transform his luxury home into a sophisticated, bespoke living space featuring premium furniture and designer furnishings.

**Key pain points:**
- High expectations: struggles to find exclusive, high-end furniture that reflects his personal taste.
- Design confidence: wants to visualise how luxury pieces work together before making expensive purchases.
- Time constraints: doesn't want to spend hours browsing designer brands and boutiques.
- Personalisation: finds generic interior design recommendations uninspiring.
- Sourcing: wants access to premium, rare and bespoke pieces from international designers.

**Core need:** "I want an exceptional, personalised interior that reflects my lifestyle, without spending my valuable time sourcing and coordinating every detail."

## 5. Product scope

### In scope for MVP

- Responsive web app with a five-step questionnaire (who, budget, vibe, room, show us your room) and a measuring guide with manual dimension entry. Photo capture is an optional extra; automatic estimation is a future iteration.
- One-room project creation, walls/doors/windows approximation and basic editable 2D/3D room representation.
- Keep/remove/replace tagging for existing furniture.
- Style onboarding via presets, free text and optional inspiration images.
- AI-generated design brief and 2-3 coherent concept boards.
- Retailer-backed product suggestions with dimensions, price, source, timestamp and outbound link.
- Budget tracker, shortlist, alternatives and shareable design summary.

### Out of scope for MVP

- Guaranteed survey-grade measurements or fit certification.
- Native iOS/Android apps; fully automatic LiDAR scans on every device.
- Real-time photorealistic 3D rendering of every catalogue SKU.
- Checkout, payments, delivery coordination or retailer stock guarantees.
- Whole-home multi-room planning, contractor services and social marketplace.

## 6. Functional requirements

| ID | Priority | Requirement | Testable outcome |
|---|---|---|---|
| FR-001 | Must | Create guest or account-based room project; allow save on sign-in | Project persists after refresh for signed-in user; guest informed of limits. |
| FR-002 | Could (future) | Photograph the room to estimate dimensions (one photo is enough to start). The prototype offers this as an optional extra | Reject unsupported or unreadable files. A photo estimate carries a clear accuracy warning and is never shown as verified. |
| FR-003 | Could (future) | Estimate room geometry from photos and display confidence/limitations | Never present estimated dimensions as verified; prompt user to check key lengths. |
| FR-004 | Must | Edit dimensions, wall segments, doors and windows | Changes immediately update room model and fit checks. |
| FR-005 | Must | Tag existing items as keep, replace or remove | Kept items remain in design constraints; unknown dimensions are flagged. |
| FR-006 | Must | Capture room use, preferred styles, colours, budget and priorities | User can revise inputs without starting again. |
| FR-007 | Must | Generate at least two differentiated design concepts | Each concept includes rationale, palette, layout and estimated spend. |
| FR-008 | Must | Retrieve real products from approved sources | Every item displays retailer, link, price, currency, last checked and dimensions if known. |
| FR-009 | Must | Rank products by style, dimensions, budget and availability | Clearly explain why an item is suggested and flag missing product data. |
| FR-010 | Must | Provide scaled layout and approximate item placement | Flag collisions and uncertain clearances; user can reposition items. |
| FR-011 | Must | Swap an item and update concept cost | New total recalculates; preserve design unless user requests regeneration. |
| FR-012 | Must | Shortlist products and export/share a shopping plan | Includes source URLs, prices checked and unresolved fit questions. |
| FR-013 | Should | Upload inspiration images and infer palette/style | User can accept or correct inferred preferences. |
| FR-014 | Should | Compare two concepts side by side | Differences in layout, products and cost are visible. |
| FR-015 | Could | Natural-language conversational refinements | Changes are previewed and reversible. |
| FR-016 | Could | Advanced spatial scanning where device supports it | Fallback capture is always available. |
| FR-017 | Won't (MVP) | Retailer checkout within Roomwise | Purchases occur on retailer sites. |
| FR-018 | Must | Collect the user profile in five steps: who it's for (multiple choice), budget (slider), vibe (preset styles), room type and details, and room information | Answers are saved together as one profile; the user can go back and change any answer without losing the others. |
| FR-019 | Must | Provide a measuring guide and manual entry for room size, doors and windows | A user with no photo can complete the journey; measurements entered by the user are labelled as such. |

## 7. Core user journeys

### Proposed user journey: MVP and future iterations

| Stage | MVP | Future iterations |
|---|---|---|
| Who's it for? | Multiple-choice questions to understand the user's circumstances (e.g. student, family). | AI/LLM analyses user inputs to build a richer profile. |
| What's your budget? | Slider to establish how much the user wants to spend. | Integration with banking apps to help establish affordability. |
| What's your vibe? | Users select their preferred interior design styles from a predefined list. | Upload inspiration boards or Pinterest images for AI-powered style analysis. |
| Where's the room? | Select room type (e.g. bedroom, bathroom) and provide additional details. | Photograph the room to automatically estimate dimensions. |
| Show us your room | Upload room information to support recommendations (specific functionality to be defined). | Advanced room scanning and automated measurements. |

Prototype interpretation (proposed, to confirm): "Show us your room" is a measuring guide with manual entry of room size, doors and windows, plus keep/replace tagging of existing furniture. A photo upload is an optional extra. Only living rooms are designed so far; other room types are shown as "coming soon".

### Journey A: First room design
Landing page, who's it for, budget, vibe, room type and details, show us your room (measure and enter dimensions, doors and windows), mark furniture to keep, generate concepts, inspect layout and products, swap items, save/export shortlist.

### Journey B: Fit-first shopping
Open existing project, select empty area, set item type and max dimensions, receive compatible candidates, inspect dimensions and clearances, compare price/retailer, follow outbound purchase link.

### Journey C: Recovery
If capture fails or geometry confidence is low, offer retry, manual room outline and dimension entry. If products are unavailable, keep the design concept and offer alternatives rather than fabricated links.

## 8. Information architecture

| Area | Screens / modules |
|---|---|
| Discover | Landing, how it works, example concepts |
| My spaces | Projects list, create, duplicate, delete |
| Capture | Camera guidance, photo review, dimension verification |
| Design brief | Room use, keep/remove, style, inspiration, budget |
| Studio | Room view, concepts, item inspector, swap, undo |
| Shop | Product list, filters, retailer links, shortlist |
| Account | Profile, privacy, export and deletion controls |

## 9. Screen-level requirements

Every screen needs loading, empty, error and success states, keyboard access and responsive layouts.

| Screen | Requirements |
|---|---|
| Capture | Step-by-step prompts; progress; photo thumbnails; permission denial and low-light guidance. |
| Room editor | 2D floor plan with optional simplified 3D; editable dimensions; doors/windows; confidence badges. |
| Style brief | Presets, mood words, upload, preferred colours, room use, budget ceiling and must-keep items. |
| Concept gallery | Two or three visually distinct schemes with estimated total and design rationale. |
| Studio | Switch concepts, move furniture footprints, select items, view clearance warnings, undo changes. |
| Product detail | Image, price, retailer, dimensions, materials, availability status, source timestamp, alternatives. |
| Shopping plan | Grouped products, totals, optional/essential labels, external links, printable/shareable summary. |

## 10. Data model and business rules

| Entity | Core fields |
|---|---|
| User | id, email, consent settings, created_at |
| Project | id, owner_id, room_type, currency, budget, status |
| Room | id, project_id, geometry, units, measurement_confidence |
| Capture | id, room_id, image_reference, consent, retention_expiry |
| ExistingItem | id, room_id, type, footprint, disposition |
| DesignBrief | id, project_id, style, colours, priorities, inspiration_refs |
| Concept | id, project_id, layout, palette, narrative, generated_at |
| Product | id, retailer, source_url, title, price, currency, dimensions, availability, checked_at |
| Placement | id, concept_id, product_id, position, rotation, fit_status |
| Shortlist | id, project_id, product_ids, estimated_total |

- Budget total = sum of selected product prices; shipping/tax displayed separately when known, otherwise labelled excluded/unknown.
- Do not label an item "fits" unless required dimensions and clearance assumptions are present; show "likely fits" or "check measurements".
- Products without dimensions may be shown as inspiration but cannot pass fit validation.
- Product URLs must resolve to real source listings; stale prices trigger a recheck or warning.
- Paid placements, if introduced, must be disclosed and not silently override user constraints.
- All generated concepts and measurements remain editable; changes should be undoable.

## 11. Technical architecture (proposed)

Suggested architecture, to validate with a prototype: TypeScript/React front end (e.g. Next.js), responsive camera upload using browser media APIs; 2D floor-plan canvas and WebGL-based simplified 3D viewer; API layer for project management and orchestration; relational database (e.g. PostgreSQL); encrypted object storage for photos; background jobs for reconstruction, recommendations and catalogue refresh; AI services for image interpretation and concept generation. Use server-side retailer integrations, not unrestricted client scraping.

**Capture pipeline:** upload, image quality checks, geometry estimation, uncertainty score, user correction, room scene graph.

**Recommendation pipeline:** user brief + room constraints, product search from licensed feeds/APIs or permitted indexing, dimension filtering, style ranking, concept assembly, user review. Prefer deterministic geometric collision checks over generative AI assertions.

**Integration approach:** prioritise retailer affiliate/product feeds and APIs; check terms, rate limits, provenance, rights and refresh cadence. Do not assume all retailers permit scraping. Support a small curated catalogue initially and expand coverage based on quality.

## 12. Non-functional requirements

| Area | Proposed acceptance target |
|---|---|
| Performance | Main pages interactive within 3 seconds on typical 4G; progress shown for long-running AI jobs. |
| Reliability | Recover from interrupted uploads; retry idempotent generation jobs; preserve saved projects. |
| Security | TLS, encrypted storage, least-privilege access, malware/file checks, rate limits and audit logs. |
| Privacy | Explicit capture consent, clear retention/deletion controls, no training on user room images without opt-in. |
| Accessibility | Target WCAG 2.2 AA; keyboard alternatives to drag/drop; labels and contrast checks. |
| Compatibility | Recent Safari and Chrome on iOS/Android; desktop Chrome, Edge and Safari; manual fallback. |
| Observability | Track capture failures, recommendation quality, stale listings and geometry corrections without exposing photos in logs. |
| Scalability | Asynchronous processing and quotas; define concurrency targets after pilot usage. |

## 13. Accessibility and inclusive design

- Provide text instructions alongside camera overlays; never depend on colour alone.
- Support keyboard and screen-reader alternatives for moving objects and reading room measurements.
- Allow metric and imperial units, adjustable text and reduced-motion preferences.
- Use plain English; do not require interior design terminology.
- Provide usable manual entry for people unable or unwilling to scan.

## 14. MVP and delivery roadmap

| Phase | Deliverables | Exit criteria |
|---|---|---|
| 0: Feasibility spike | Prototype questionnaire, manual room entry, fit checks, retailer feed quality | Demonstrate reliable correction workflow and non-fabricated product links. |
| 1: MVP | Single-room capture, editable model, style brief, concepts, shortlist, outbound shopping | End-to-end user tests pass critical journeys. |
| 2: Enhanced studio | Photo-based dimension estimates, inspiration boards, better 3D, item swaps, conversational refinement, more retailers | Improved task completion and recommendation relevance. |
| 3: Advanced spatial | Advanced room scanning, optional depth/LiDAR workflows, richer AR, multi-room planning, luxury and bespoke sourcing (James) | Device coverage, accuracy and economics validated. |

## 15. User stories and acceptance criteria

| ID | Story | Acceptance |
|---|---|---|
| US-01 | As a user, I want to capture a room without a tape measure. | Given camera access, when I complete the guided capture, then I receive an editable room outline and clear confidence warning. |
| US-02 | As a user, I want to correct an estimated wall length. | Given an estimated dimension, when I enter a corrected value, then the displayed room and fit checks update. |
| US-03 | As a user, I want to keep my sofa. | Given a scanned room, when I mark the sofa as keep, then design proposals do not remove it without asking. |
| US-04 | As a user, I want designs within £1,000. | Given a £1,000 ceiling, when concepts are generated, then any proposal over budget is explicitly flagged and alternatives offered. |
| US-05 | As a user, I want to shop across retailers. | Given a recommended item, when I open its details, then I see a working retailer link and a dated price. |
| US-06 | As a user, I want to avoid buying furniture that will not fit. | Given product dimensions and room geometry, when I place it, then collisions and uncertain clearance are shown. |
| US-07 | As a user, I want to swap a rug. | Given a concept, when I choose an alternative, then the visual selection, shortlist and total update. |
| US-08 | As a user, I want to share my plan. | Given a saved concept, when I export, then the summary includes products, costs, source links and measurement caveats. |

## 16. Success metrics

| Metric | Initial proposed pilot target |
|---|---|
| Activation | 60% or more of starters complete a room brief. |
| Time to first concept | Median 10 minutes or less after acceptable capture; processing time separately reported. |
| Product usefulness | 70% or more of tested users find at least three suggestions relevant. |
| Fit confidence | 80% or more of users understand what has and has not been measured accurately. |
| Shopping engagement | 30% or more of completed projects save at least one product. |
| Data quality | 95% or more of displayed product cards have valid source URLs at check time. |

Targets are hypotheses for pilot validation, not existing performance data. Instrument privacy-safe events and interview users about confidence and design quality.

## 17. Risks, dependencies and mitigations

| Risk | Mitigation |
|---|---|
| Camera-derived dimensions may be inaccurate | Editable measurements, confidence labels, optional reference measurement, no guaranteed-fit claims. |
| 3D reconstruction cost/complexity | Start with assisted photos and simplified room geometry; prototype before committing. |
| Retailer data restrictions or staleness | Use licensed feeds/APIs, source timestamps, refresh policies and curated partners. |
| AI may invent products or dimensions | Only display catalogue-verified products; validate data and geometry deterministically. |
| Budget totals may omit delivery | Show known and unknown costs separately; avoid false all-in claims. |
| Privacy of home interiors | Consent, retention controls, secure storage, deletion and privacy impact assessment. |
| Poor coverage of low budgets or unusual rooms | Test diverse homes and budgets; allow manual overrides and alternate suggestions. |

## 18. Assumptions and decision log

| Decision | Status / rationale |
|---|---|
| Mobile-first responsive web app | Proposed; widest initial access without native apps. |
| UK initial market and GBP default | Proposed for initial retailer and delivery scope; international expansion later. |
| One living room at a time for MVP | Proposed to control complexity while serving broad future use cases. |
| Photo capture + editable measurements | Proposed pragmatic MVP; not guaranteed automated 3D scanning. |
| Two to three AI design concepts | Proposed to balance choice with simplicity. |
| Keep/remove/replace existing furniture | Proposed; avoids unnecessary purchases. |
| Retailer checkout via outbound links | Proposed; reduces payment and fulfilment complexity. |
| No unrestricted scraping | Recommended legal and operational constraint. |
| Sophie (£500-£1,500) is the MVP persona; James (£50,000+) is future | Proposed, owner to confirm. A luxury, bespoke catalogue is a separate and much larger data problem, and one budget slider would otherwise promise things the catalogue cannot deliver. |
| Trust rules from the earlier draft stay as requirements | Proposed: editable measurements, never "fits" without dimensions, no invented products or links (section 10). |
| Living room only for the MVP; other room types shown as "coming soon" | Proposed, owner to confirm. The layout engine and catalogue cover living rooms only. |
| No Python back end for the MVP | The prototype is a browser-only app and does not need one. Revisit when real catalogue feeds or AI services are needed. |

## 19. Open questions and decisions required

- What level of measurement accuracy is commercially acceptable, and how will it be tested?
- Which devices and browser versions will be supported at launch?
- Which retailer feeds or affiliates can provide reliable UK product data and images?
- What are the unit economics and limits for AI reconstruction and generation?
- Should the first market be UK only, and how are shipping and regional stock handled?
- What image retention period, consent model and legal basis will be adopted?
- How will style relevance be evaluated by real users?
- What is the monetisation model: free, subscription, affiliate revenue or a combination?
- What minimum product catalogue coverage is needed before launch?

## 20. Release readiness checklist

- Usability-tested end-to-end journey with first-time users and small rooms.
- Fit warnings tested against known dimensions and edge cases.
- Product provenance and stale-price handling validated.
- Accessibility review, security testing and privacy assessment completed.
- Fallback journeys work without camera permission or reliable geometry estimation.
- Analytics, incident response, deletion and support processes operational.

---

## Appendix A: One-day prototype scope (Added, proposed)

For the day's build, the aim is a clickable end-to-end slice of Phase 0 (feasibility spike) that demonstrates the trust rules in section 10. Anything not listed here is out of scope for the prototype.

| Area | In the prototype | Simulated or deferred |
|---|---|---|
| Capture (FR-002, FR-003) | Guided photo upload with checklist and file validation; manual room outline and dimension entry as the real source of geometry | Automatic geometry estimation is simulated and labelled "estimated, please verify" |
| Room editor (FR-004) | 2D floor plan with editable wall lengths, doors and windows | 3D view deferred |
| Existing furniture (FR-005) | Keep / replace / remove tagging with dimensions | Item detection from photos simulated |
| Brief (FR-006) | Room use, style presets, colours, budget, priorities | Inspiration-image inference deferred (FR-013) |
| Concepts (FR-007) | Two differentiated concepts with palette, rationale, layout and spend | Generated by rules over the sample catalogue, not a live model |
| Products (FR-008, FR-009) | Curated sample catalogue with price, retailer, dimensions and a "last checked" date; ranking explained | All data is clearly labelled sample data. No fabricated live links |
| Fit (FR-010, FR-011) | Scaled placement, deterministic collision and clearance checks, item swap with recalculated total | |
| Shortlist (FR-012) | Shortlist, budget tracker (known and unknown costs separate), shareable summary | Account and persistence beyond the browser deferred (FR-001) |

---

*Document note: User-confirmed foundations are the five pain points, broad audience, phone capture, 3D mock-up, style/budget-aware recommendations and cross-retailer discovery. Remaining implementation choices and targets are creative proposals requiring validation.*

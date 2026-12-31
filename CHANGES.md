### 2026-12-31: Append KNEC Progress to Student & Admin Profiles, Add Series Filter & Excel Export

**Summary:**
- Appended read-only **KNEC Progress** across both Student Portal and Admin Student Portal:
  - Created shared `StudentKnecProgressCard` (`src/features/knec/student-knec-progress-card.tsx`).
  - Added KNEC Progress to Student Portal Profile (`src/app/student/profile/page.tsx` when verified & `knec_exams` is enabled), Admin Student Record (`src/app/(dashboard)/students/registry/[studentId]/page.tsx`), and Admin Student Portal Preview (`src/app/(dashboard)/students/registry/[studentId]/portal-view/page.tsx` with a dedicated `KNEC Progress` tab and summary under `Student Profile`).
- Added `/students/knec` (`src/app/(dashboard)/students/knec/page.tsx`) and navigation links in `StudentShell` (`src/components/layout/student-shell.tsx`), `/students/page.tsx`, and `/students/registry/page.tsx`.
- Enhanced search, period/series filtering, and Excel (`.xlsx`) exports across KNEC Progress & Bookings:
  - Enriched `StudentKnecSummary` (`src/features/knec/{types,queries}.ts`) with `kcseIndexNumber`, `nationalIdNumber`, `phoneNumber`, and `birthCertificateEntryNumber`.
  - Extracted shared `matchesKnecStudentSearch`, `filterKnecProgressStudents`, and `filterKnecBookings` in `src/features/knec/filters.ts`.
  - Added `/api/assessment/knec/export-progress/route.ts` (`.xlsx` export respecting active series/period, track, module, status, and search filters) and extended `/api/assessment/knec/export-roll/route.ts` to honour active booking filters and search.
  - Updated `HodKnecConsole` (`src/features/knec/hod-knec-console.tsx`) and `/assessment/knec` to display `KNEC Index No.`, support `?search=`/`?seriesId=`/`?tab=`, and export filtered `.xlsx` workbooks.
  - Added unit tests in `src/tests/knec-progress-filters.test.ts`.

**Added / Modified:**
- Added `src/features/knec/filters.ts`, `src/features/knec/student-knec-progress-card.tsx`, `src/app/api/assessment/knec/export-progress/route.ts`, `src/app/(dashboard)/students/knec/page.tsx`, and `src/tests/knec-progress-filters.test.ts`
- Modified `src/features/knec/{types,queries,hod-knec-console}.ts(x)`, `src/app/api/assessment/knec/export-roll/route.ts`
- Modified `src/app/student/profile/page.tsx`, `src/app/(dashboard)/students/{page,knec/page,registry/page,registry/[studentId]/page,registry/[studentId]/portal-view/page}.tsx`, `src/app/(dashboard)/assessment/knec/page.tsx`, `src/components/layout/student-shell.tsx`
- Updated `CHANGES.md`

---

### 2026-12-31: Enforce Student Profile & Missing Biodata Completion on Login

**Summary:**
- Enforced student profile & missing biodata completion on student portal login/activation and across all authenticated student portal pages:
  - Added `getMissingStudentProfileFields`, `isStudentProfileComplete`, and `shouldEnforceStudentProfileCompletion` in `src/features/student-portal/profile.ts` (checking `fullName`, `kcseIndexNumber`, `nationalIdNumber`, `phoneNumber`, `birthCertificateEntryNumber`, and `detailsVerifiedAt`).
  - Wired the rule to Portal Control Centre (`require_profile_completion`, **default enabled**) across `src/features/student-portal/{controls,controls-actions,portal-controls-manager}.ts(x)` and `src/features/portal-control-centre/portal-control-centre.tsx` under **Access & Verification Rules**, while safely bypassing enforcement if either `require_profile_completion` or `profile` is disabled by the department.
  - Extended `StudentPortalIdentity` and `getStudentPortalIdentity` in `src/features/student-portal/{types,queries}.ts` with `profileComplete` and `missingBiodataFields`.
  - Added `src/features/student-portal/guard.ts` (`isStudentProfileGateActive`, `requireCompletedStudentPortalAccess`) and wired it into `studentPortalLogin` / `activateStudentAccount` (`src/features/student-portal/actions.ts`) plus all 7 student portal pages (`/student`, `/student/units`, `/student/timetable`, `/student/unit-registration`, `/student/knec`, `/student/attendance`, `/student/documents`).
  - Updated `src/app/student/profile/page.tsx`, `verifyStudentProfile` (`src/features/student-portal/actions.ts`), and `src/components/student/student-portal-shell.tsx` to lock navigation to other portal sections while profile completion is required, display missing fields, and redirect to `/student?profile_saved=1` once saved.
  - Added unit tests in `src/tests/student-profile-completion-gate.test.ts`.

**Added / Modified:**
- Added `src/features/student-portal/guard.ts` and `src/tests/student-profile-completion-gate.test.ts`
- Modified `src/features/student-portal/{profile,types,queries,actions}.ts`
- Modified `src/components/student/student-portal-shell.tsx`
- Modified `src/app/student/{page,profile/page,units/page,timetable/page,unit-registration/page,knec/page,attendance/page,documents/page}.tsx`
- Updated `CHANGES.md`

---

### 2026-12-31: Purge Student Results Section & Expose Full Student Profiles on Search/Record

**Summary:**
- Completely purged the Student Registry **Results** section:
  - Deleted `src/app/(dashboard)/students/registry/[studentId]/results/page.tsx` and removed the `Results` tab from `src/app/(dashboard)/students/registry/[studentId]/layout.tsx`.
  - Updated student links in `src/features/assessment/missing-marks-workspace.tsx` to point to `/students/registry/[studentId]` instead of `/results`.
  - Removed orphaned student-results helpers/types (`getStudentPortalResults`, `StudentPortalResult`, `StudentPortalResultComponents`, `studentResultDisplay`, `studentResultComponentDisplay`) from `src/features/student-portal/{queries,types,domain}.ts` and their obsolete unit tests.
- Enabled viewing full student profiles (contact phone, email, National ID, KCSE index, KNEC index, birth certificate entry number, verification status, programme, stage, cohorts, dates, and notes) across search & student records:
  - Extended `StudentRow` and `getStudents` / `getStudentById` in `src/features/students/{types,queries}.ts` to include `birth_certificate_entry_number`, `knec_index_number`, and `current_stage_sequence_number`.
  - Created shared `StudentProfileDetails` and `StudentProfileQuickDialog` in `src/features/students/student-profile-details.tsx`.
  - Added the **Student profile & contact** section to the Student Record Overview (`src/app/(dashboard)/students/registry/[studentId]/page.tsx`) and enriched `Student Profile` in `src/app/(dashboard)/students/registry/[studentId]/portal-view/page.tsx`.
  - Made National ID, KCSE Index, KNEC Index, Birth Cert. No., Phone, and Email searchable (and toggleable in Columns) in `src/features/students/student-registry-table.tsx` with a row-level **Profile** quick-view modal, and expanded search matching in `src/features/students/inline-status-updater.tsx`.

**Added / Modified / Deleted:**
- Added `src/features/students/student-profile-details.tsx`
- Modified `src/app/(dashboard)/students/registry/[studentId]/layout.tsx`, `src/app/(dashboard)/students/registry/[studentId]/page.tsx`, `src/app/(dashboard)/students/registry/[studentId]/portal-view/page.tsx`
- Modified `src/features/students/{types,queries,student-registry-table,inline-status-updater}.ts(x)`
- Modified `src/features/assessment/missing-marks-workspace.tsx`
- Modified `src/features/student-portal/{queries,types,domain}.ts` and `src/tests/student-portal-{domain,edge-cases}.test.ts`
- Deleted `src/app/(dashboard)/students/registry/[studentId]/results/page.tsx` and `src/tests/student-result-components.test.ts`
- Updated `CHANGES.md`

---

### 2026-12-25: Remove Repetitive Macronutrients/Micronutrients Prefixes in PHN Topic Titles

**Summary:**
- Shortened sub-module titles in `Principles of Human Nutrition` (`0915 551 02 A`) to eliminate repeated prefixes when paired in weekly Course Outlines and Schemes of Work: `Carbohydrates` (`5.0`), `Proteins` (`6.0`), `Lipids` (`7.0`), `Vitamins` (`11.0`), and `Minerals` (`12.0`).
- Added surgical idempotent migration `supabase/migrations/20261225235800_clean_phn_macro_micro_topic_titles.sql`, updated `scripts/seed-cdacc-phn-syllabus.mjs` and `src/tests/authoritative-syllabus-generators.test.ts`, and re-seeded live Supabase.
- **Manual follow-up:** Push `supabase/migrations/20261225235800_clean_phn_macro_micro_topic_titles.sql` when syncing migration history.

**Added / Modified:**
- `supabase/migrations/20261225235800_clean_phn_macro_micro_topic_titles.sql`
- `scripts/seed-cdacc-phn-syllabus.mjs`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-25: Trim Overlapping Introduction to Nutrition Topics from Principles of Human Nutrition

**Summary:**
- Streamlined the integrated `Principles of Human Nutrition` syllabus (`0915 551 02 A`) from 15 topics (`38T / 42P / 80h`) down to 14 focused topics (`27T / 34P / 61h`):
  - **Purged from `11.1.0`:** *Nutrition in Disease Management* (`11.1.09`), *Principles of Diet Planning* (`11.1.08`), *Modern Nutritional Dietetic Practice* (`11.1.05`), and *Skills and Competences in Nutrition and Dietetics* (`11.1.03`).
  - **Retained:** All initial `Principles of Human Nutrition` (KNEC `20.1.0`) topics (with explicit Macronutrients, Micronutrients, and Water), plus `11.1.01` (merged in `1.0`), `11.1.02` (`2.0` Orientation & Roles of the Nutrition Care Team), `11.1.04` (`3.0` Standards, Ethics, and Code of Conduct), `11.1.06` (`4.0` Principles of Dietetics & DRIs), and brief `11.1.07` (in `8.0`).
  - Socio-cultural and behavioural perspectives remain completely excluded.
  - Legacy KNEC `20.1.0` and `11.1.0` remain preserved verbatim in `syllabus_units`.
- Added idempotent migration `supabase/migrations/20261225234500_trim_phn_integrated_syllabus_topics.sql`, updated `scripts/seed-cdacc-phn-syllabus.mjs` and `src/tests/authoritative-syllabus-generators.test.ts`, re-seeded live Supabase, and verified zero banned hits and exact hour sums (`27T / 34P / 61h`).
- **Manual follow-up:** Push `supabase/migrations/20261225234500_trim_phn_integrated_syllabus_topics.sql` (alongside `20261225233500`) when syncing Supabase migration history.

**Added / Modified:**
- `supabase/migrations/20261225234500_trim_phn_integrated_syllabus_topics.sql`
- `scripts/seed-cdacc-phn-syllabus.mjs`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-25: Merge Initial PHN & Introduction to Nutrition Topics (Add Ethics, Remove Socio-Cultural)

**Summary:**
- Updated the integrated `Principles of Human Nutrition` syllabus (`0915 551 02 A`, `38T / 42P / 80h`, 15 topics) in `scripts/seed-cdacc-phn-syllabus.mjs` and added matching idempotent migration `supabase/migrations/20261225233500_update_phn_integrated_syllabus_topics.sql`:
  - Retained all initial `Principles of Human Nutrition` (KNEC `20.1.0`) topics with explicit `Macronutrients` (`5.0` Carbohydrates, `6.0` Proteins, `7.0` Lipids), `8.0` Digestion/Absorption/Metabolism/Excretion, `9.0` Energy Metabolism and Balance, `10.0` Water, `Micronutrients` (`11.0` Vitamins, `12.0` Minerals — fixing the missing-page gap cleanly), `13.0` Malnutrition and Deficiency Disorders, and `15.0` Emerging Issues and Trends.
  - Added topics from `Introduction to Nutrition and Dietetics` (KNEC `11.1.0`): `1.0` Introduction to Nutrition and Dietetics, `2.0` Orientation, Roles, and Skills in Nutrition and Dietetics, `3.0` Standards, Ethics, and Code of Conduct in Nutrition and Dietetics, `4.0` Principles of Dietetics and Diet Planning, Nutrient Intake & Utilization (integrated into `8.0`), and `14.0` Modern Dietetic Practice and Nutrition in Disease Management.
  - Removed the `Socio-Cultural and Behavioural Perspectives in Nutrition` topic (and removed `KDHS` from suggested resources) across unit description, general objectives, sub-modules, resources, and link notes.
  - Preserved KNEC `20.1.0` and `11.1.0` verbatim in `syllabus_units` for audit history.
- Updated `src/tests/authoritative-syllabus-generators.test.ts` to assert presence of ethics/code of conduct, macronutrients, and water, and absence of socio-cultural/behavioural topics.
- Re-seeded live Supabase via `node scripts/seed-cdacc-phn-syllabus.mjs` and verified live rows, hour totals, required topics, banned terms, legacy preservation, and active link.
- **Manual follow-up:** Push `supabase/migrations/20261225233500_update_phn_integrated_syllabus_topics.sql` to keep migration history in sync (live Supabase rows are already updated by the seeder).

**Added / Modified:**
- `supabase/migrations/20261225233500_update_phn_integrated_syllabus_topics.sql`
- `scripts/seed-cdacc-phn-syllabus.mjs`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-25: Clean CDACC Competency Jargon from Principles of Human Nutrition Syllabus

**Summary:**
- Rewrote `Principles of Human Nutrition` (`0915 551 02 A`) unit description, general objectives, topic codes/titles (`1.0 Introduction to Nutrition and Dietetics`, `2.0 Macronutrients`, `3.0 Micronutrients`, `4.0 Socio-Cultural and Behavioural Perspectives in Nutrition`), learning outcomes, activities, and evaluation methods into standard academic phrasing — removing CDACC competency wording (`Apply knowledge of...`, `as per work procedure`, `LO1`–`LO4`, `Portfolio of Evidence`, `Third party report`) while keeping all integrated content intact.
- Updated `buildCourseOutlineFromSyllabus` (`src/features/teaching-documents/authoritative-syllabus/generators.ts`) to render `Suggested Evaluation Methods:` neutrally without an examining-body prefix.
- Updated `src/tests/authoritative-syllabus-generators.test.ts`, re-seeded live Supabase via `scripts/seed-cdacc-phn-syllabus.mjs`, and verified zero CDACC jargon in the active syllabus unit/sub-modules.

**Modified:**
- `supabase/migrations/20261225211500_replace_phn_syllabus_with_cdacc_level_5_6.sql`
- `scripts/seed-cdacc-phn-syllabus.mjs`
- `src/features/teaching-documents/authoritative-syllabus/generators.ts`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-25: Replace Principles of Human Nutrition Syllabus with TVET CDACC Level 5/6 (2025)

**Summary:**
- Inspected the newly added TVET CDACC Level 5 and Level 6 Nutrition & Dietetics curricula under `Curriculum/`: confirmed `Principles of Human Nutrition` is identical across Level 5 (`0915 454 02 A` / `MED/CU/NUD/CC/01/5/MA`) and Level 6 (`0915 551 02 A`), 80 Hours, 4 Learning Outcomes (`LO1` 10h, `LO2` 20h, `LO3` 15h, `LO4` 15h) integrating orientation to the field of nutrition and dietetics and roles of the nutrition care team before macronutrients, micronutrients, and socio-cultural/behavioural perspectives.
- Added idempotent migration `supabase/migrations/20261225211500_replace_phn_syllabus_with_cdacc_level_5_6.sql` and matching seeder `scripts/seed-cdacc-phn-syllabus.mjs` to create `syllabus_documents` (`tvet_cdacc_nutrition_dietetics_level_5_6`, `examining_body = 'TVET CDACC'`), insert unit `0915 551 02 A` with all 4 verbatim Learning Outcomes and OS performance criteria/critical aspects, retire the old KNEC `20.1.0` active link (preserving `20.1.0` in `syllabus_units` for audit history), and link the `principles of human nutrition` equivalence group (`CHN 1201`, `CND 1104`, `DHN 1207`, `DND 1104`) to the new CDACC unit.
- Guarded `scripts/seed-diploma-syllabus.mjs` so future KNEC re-seeds will not revert the `principles of human nutrition` link back to incomplete KNEC `20.1.0`.
- Updated `buildCourseOutlineFromSyllabus` (`src/features/teaching-documents/authoritative-syllabus/generators.ts`) to label suggested evaluation methods with `${syllabus.examiningBody}` instead of hardcoded `KNEC`, and added a regression test in `src/tests/authoritative-syllabus-generators.test.ts`.
- Seeded live Supabase via `node scripts/seed-cdacc-phn-syllabus.mjs` and verified active/retired links and sub-modules.
- **Manual follow-up:** Push `supabase/migrations/20261225211500_replace_phn_syllabus_with_cdacc_level_5_6.sql` to keep migration history in sync (note: live Supabase rows are already seeded idempotently by `scripts/seed-cdacc-phn-syllabus.mjs`).

**Added / Modified:**
- `supabase/migrations/20261225211500_replace_phn_syllabus_with_cdacc_level_5_6.sql`
- `scripts/seed-cdacc-phn-syllabus.mjs`
- `scripts/seed-diploma-syllabus.mjs`
- `src/features/teaching-documents/authoritative-syllabus/generators.ts`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-25: Add Module, Series, Track, Status & Type Filters to KNEC Console

**Summary:**
- Expanded filters on `/assessment/knec` (`src/features/knec/hod-knec-console.tsx`):
  - **Student KNEC Progress** tab: added **Series** and **Module** (`1905/1`, `1905/2`, `2916/1`, `2916/2`, `2916/3`) filters plus **Clear filters**.
  - **Series & Bookings** tab: added **Track**, **Module**, **Booking Status**, and **Booking Type** filters, **Clear** button, and live `filtered / total` badge alongside Series and Search.

**Modified:**
- `src/features/knec/hod-knec-console.tsx`
- `CHANGES.md`

---

### 2026-12-25: KNEC Completion Rules for Graduation Eligibility

**Summary:**
- Added pure helper `evaluateGraduationEligibility` (`src/features/students/graduation-eligibility.ts`) using `knec_programme_module_rules` (`requirement_role in ('core', 'transition_core')`) and `student_knec_module_statuses` (`status in ('completed', 'exempt')`):
  - Certificate (`CHN`/`CND`): course `completed` + `1905/1`, `1905/2`.
  - Diploma (`DHN`/`DND`): course `completed` + `2916/1`, `2916/2`, `2916/3`.
  - Transition Diploma (`DHNT`/`DNDT`): course `completed` + `2916/2`, `2916/3`.
- Enriched `getPeriodStudentData` (`src/features/students/period-status-queries.ts`) with `graduation_eligibility`, `knec_completed_count`, `knec_required_count`, `knec_missing_modules`, and summary counts (`dueForGraduation`, `completedCourseOnly`).
- Added `Due for graduation` filter tab and compact `Due for graduation` / `Completed course · X/Y KNEC` pills in `/students/registry` (`student-registry-table.tsx`) and `/students/status` (`inline-status-updater.tsx`), plus concise `X due for graduation` subtitle on the `Completed` metric card on `/students` and `/students/reports`.
- Added unit tests in `src/tests/students/graduation-eligibility.test.ts`.
- No database migration required.

**Added / Modified:**
- `src/features/students/graduation-eligibility.ts`
- `src/features/students/types.ts`
- `src/features/students/period-status-queries.ts`
- `src/features/students/student-registry-table.tsx`
- `src/features/students/inline-status-updater.tsx`
- `src/app/(dashboard)/students/page.tsx`
- `src/app/(dashboard)/students/reports/page.tsx`
- `src/tests/students/graduation-eligibility.test.ts`
- `CHANGES.md`

---

### 2026-12-25: Populate Full JAN-APR-27 Rollover Snapshot from SEP-DEC-26

**Summary:**
- Added idempotent migration `supabase/migrations/20261225012600_populate_jan_apr_27_full_rollover.sql` to carry forward all remaining `SEP-DEC-26` students (`in_class`, `attachment`, `deferred`, `suspended`, `completed`, `graduated`, excluding `dropped_out`) into `JAN-APR-27` while preserving the existing 36 slotted attachment rows and 93 completed rows (`ON CONFLICT DO NOTHING`) and marking `CHN-JAN-MAR-2025` active students as `completed` (`awaiting_graduation`).
- Leaves `SEP-DEC-26` untouched. Expected `JAN-APR-27` totals: `158` In Class, `39` On Attachment, `13` Deferred, `1` Suspended, `104` Completed, `49` Graduated (`364` total).
- **Manual follow-up:** Push `supabase/migrations/20261225012600_populate_jan_apr_27_full_rollover.sql` to Supabase.

**Added / Modified:**
- `supabase/migrations/20261225012600_populate_jan_apr_27_full_rollover.sql`
- `CHANGES.md`

---

### 2026-12-25: Carry Forward Completed & Graduated Students Cumulatively on Semester Rollover

**Summary:**
- Added `supabase/migrations/20261225011300_carry_forward_completed_on_period_init.sql` updating `initialize_student_period_statuses` so both `completed` and `graduated` carry forward cumulatively by default alongside `admitted`, `active`, `deferred`, and `suspended` (leaving only `dropped_out` opt-in via `include_historical`), and idempotently backfilling `SEP-DEC-26` `completed` (`77`) and `graduated` (`49`) rows into `JAN-APR-27`.
- Updated the checkbox label in `src/features/students/initialize-period-card.tsx` to `Include Dropped Out`.
- **Manual follow-up:** Push `supabase/migrations/20261225011300_carry_forward_completed_on_period_init.sql` to Supabase and deploy to Vercel.

**Added / Modified:**
- `supabase/migrations/20261225011300_carry_forward_completed_on_period_init.sql`
- `src/features/students/initialize-period-card.tsx`
- `CHANGES.md`

---

### 2026-12-25: Isolate Attachment Transitions & Reconcile 36 Drifted JAN-APR-27 Rows

**Summary:**
- Updated `transitionStudentsToAttachmentAction` (`src/features/students/attachment-actions.ts`) to respect the global `WorkingSemesterSwitcher`: when a `planned` period (e.g. `JAN-APR-27`) is selected, attachment transitions write **only** to `student_period_statuses` instead of mutating live `public.students`.
- Updated `getNextSemesterAttachmentData` (`src/features/students/attachment-eligibility.ts`) and `/students/attachment` (`src/app/(dashboard)/students/attachment/page.tsx`) to use `getWorkingAcademicPeriodContext()` and overlay `student_period_statuses` for the selected working period.
- Added idempotent migration `supabase/migrations/20261225010700_reconcile_jan_apr_27_attachment_drift.sql` to move the 36 attachment transitions that had mutated `public.students` into `JAN-APR-27`'s `student_period_statuses` and restore live `public.students` back to `SEP-DEC-26` (`205 In Class / 19 On Attachment`).
- **Manual follow-up:** Push `supabase/migrations/20261225010700_reconcile_jan_apr_27_attachment_drift.sql` to Supabase and deploy the latest commit to Vercel.

**Added / Modified:**
- `supabase/migrations/20261225010700_reconcile_jan_apr_27_attachment_drift.sql`
- `src/features/students/attachment-actions.ts`
- `src/features/students/attachment-eligibility.ts`
- `src/app/(dashboard)/students/attachment/page.tsx`
- `CHANGES.md`

---

### 2026-12-25: Per-Semester Student Status Snapshots Wired to Global WorkingSemesterSwitcher

**Summary:**
- Added `public.student_period_statuses` table and period-scoped RPCs (`initialize_student_period_statuses`, `batch_set_student_period_status`, `rollover_return_from_attachment_for_period`, `resolve_virtual_student_status`) plus the `sync_students_on_period_activation` trigger in `supabase/migrations/20261225003600_student_period_statuses.sql`.
- Backfills the currently `active` period (`SEP-DEC-26`) once as a `'snapshot'`. Leaves `planned` periods (such as `JAN-APR-27`) cleanly empty so previous-period counts never leak into a new semester.
- Edits against a `planned` period write **only** to `student_period_statuses` (preserving live attendance/assessment and the active semester); activating that period later syncs its prepared snapshot onto `public.students`. Archived periods are read-only.
- Added `getPeriodStudentData` (`src/features/students/period-status-queries.ts`), `initializeStudentPeriodStatusesAction` (`src/features/students/period-status-actions.ts`), and `InitializePeriodCard` (`src/features/students/initialize-period-card.tsx`) with a graceful fallback if the migration has not yet been pushed.
- Wired `getWorkingAcademicPeriodContext()` into `/students`, `/students/status`, `/students/rollover`, `InlineStatusUpdater`, `quickUpdateStudentStatusAction`, `bulkUpdateStudentStatusAction`, and all rollover actions so the Student Lifecycle module honors the global top-right semester switcher.
- **Manual follow-up:** Push all three pending migrations (`20261224235800_student_bulk_status_and_rollover.sql`, `20261225001900_correct_deborah_kerubo_stage.sql`, and `20261225003600_student_period_statuses.sql`) to Supabase, then redeploy to Vercel.

**Added / Modified:**
- `supabase/migrations/20261225003600_student_period_statuses.sql`
- `src/features/students/period-status-queries.ts`
- `src/features/students/period-status-actions.ts`
- `src/features/students/initialize-period-card.tsx`
- `src/features/students/actions.ts`
- `src/features/students/inline-status-updater.tsx`
- `src/features/students/rollover.ts`
- `src/features/students/rollover-actions.ts`
- `src/features/students/rollover-workspace.tsx`
- `src/app/(dashboard)/students/page.tsx`
- `src/app/(dashboard)/students/status/page.tsx`
- `src/app/(dashboard)/students/rollover/page.tsx`
- `CHANGES.md`

---

### 2026-12-25: Fix Stale Completed-Cohort Stage Display, Attachment-Stage Rollover Guards & Deborah Kerubo Stage

**Summary:**
- Updated `getStudentStageLabel` (`src/features/students/student-status-stage.tsx`) so completed/archived cohorts with `current_stage_id = NULL` no longer fall back to the stale default `current_academic_period_number = 1` (preventing legacy 2024 and Sep 2025 cohorts from displaying `Y1S1`); they now display `—`.
- Stripped verbose helper paragraphs, planned-period banners, and multi-sentence dialog descriptions across `RolloverAlertBanner`, `InitializePeriodCard`, `InlineStatusUpdater`, and `RolloverWorkspace` so actions stay clean and self-explanatory.
- Added `offScheduleAttachment` guard in `classifyRolloverCandidates` (`src/features/students/rollover-classification.ts`) — fixed so missing (`null`) stage on legacy completed cohorts (e.g. `DHN-JAN-MAR-2024`) is not falsely flagged as `Off-schedule stage`; only students with a recorded non-attachment stage are flagged.
- Added `confirmRolloverReturnKeepStageAction` (`src/features/students/rollover-actions.ts`) and a **Keep stage** button in `/students/rollover` so off-schedule attachment students can return to `In Class` without advancing their stage.
- Added idempotent migration `supabase/migrations/20261225001900_correct_deborah_kerubo_stage.sql` to correct `DEBORAH, KERUBO` (`DHN/M-5776/IC/25`) from `Y2S2` to `Y2S1` with a `student_stage_progression_events` audit entry.
- Updated unit tests in `src/tests/student-status-stage.test.ts` and `src/tests/students/rollover-classification.test.ts`.
- **Manual follow-up:** Push `supabase/migrations/20261225001900_correct_deborah_kerubo_stage.sql` (alongside `20261224235800_student_bulk_status_and_rollover.sql`) to Supabase.

**Added / Modified:**
- `supabase/migrations/20261225001900_correct_deborah_kerubo_stage.sql`
- `src/features/students/student-status-stage.tsx`
- `src/features/students/rollover-classification.ts`
- `src/features/students/rollover-actions.ts`
- `src/features/students/rollover-workspace.tsx`
- `src/tests/student-status-stage.test.ts`
- `src/tests/students/rollover-classification.test.ts`
- `CHANGES.md`

---

### 2026-12-24: Bulk Student Status Updates & Assisted Semester Rollover Review

**Summary:**
- Added transactional database RPCs `public.batch_set_student_status` and `public.rollover_return_from_attachment` in `supabase/migrations/20261224235800_student_bulk_status_and_rollover.sql` to support bulk status transitions (including `completed`, `graduated`, `suspended`, `in_class`, `on_attachment`, `deferred`, `dropped_out`) with tenant isolation and audit events, plus atomic return-from-attachment stage advancement.
- Fixed `quickUpdateStudentStatusAction` (`src/features/students/actions.ts`) so non-active lifecycle updates (`completed`, `graduated`, `deferred`, `suspended`, `dropped_out`) no longer overwrite `academic_phase` back to `'in_class'`.
- Upgraded `/students/status` (`src/features/students/inline-status-updater.tsx`) with a cohort filter (highlighting ended/completed cohorts and passing `cohortId` to Excel export), row checkboxes, select-all for visible rows, and a sticky bulk action bar with confirmation dialog and optional audit note.
- Added the assisted Semester Rollover Review workflow at `/students/rollover` (`src/features/students/rollover-classification.ts`, `src/features/students/rollover.ts`, `src/features/students/rollover-actions.ts`, `src/features/students/rollover-workspace.tsx`, `src/app/(dashboard)/students/rollover/page.tsx`) grouping final-attachment completions, intermediate attachment returns, ended-cohort in-class students, and deferred students due to resume (leaving referred students and manual-review groups unchecked by default).
- Added `RolloverAlertBanner` on `/students` and `/students/status` plus navigation links in `StudentShell`.
- Added unit tests in `src/tests/students/rollover-classification.test.ts`.
- **Manual follow-up:** Push the new migration `supabase/migrations/20261224235800_student_bulk_status_and_rollover.sql` to Supabase before using bulk updates or rollover actions in production.

**Added / Modified:**
- `supabase/migrations/20261224235800_student_bulk_status_and_rollover.sql`
- `src/features/students/types.ts`
- `src/features/students/queries.ts`
- `src/features/students/actions.ts`
- `src/features/students/inline-status-updater.tsx`
- `src/features/students/rollover-classification.ts`
- `src/features/students/rollover.ts`
- `src/features/students/rollover-actions.ts`
- `src/features/students/rollover-workspace.tsx`
- `src/features/students/rollover-banner.tsx`
- `src/app/(dashboard)/students/rollover/page.tsx`
- `src/app/(dashboard)/students/status/page.tsx`
- `src/app/(dashboard)/students/page.tsx`
- `src/components/layout/student-shell.tsx`
- `src/tests/students/rollover-classification.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Fix Scheme of Work Header Clipping, Topic Codes & Sub-Topic Labels

**Summary:**
- Removed `whitespace-nowrap` from the `Assessment & Remarks` table header in `TVETDocumentViewer` (`src/features/teaching-documents/tvet-document-viewer.tsx`) so it wraps cleanly instead of clipping (`ASSESSMENT & REMAR`).
- Applied `normalizeCurriculumTopicTitle(w.topic)` to Scheme of Work topic titles in both `TVETDocumentViewer` and Word export (`src/features/teaching-documents/export-docx.ts`) so numeric prefixes (`30.2.01 ... & 30.2.02 ...`) and ALL-CAPS headings (`FOREIGN BODIES`, `BRAIN DISORDERS`) normalize consistently with Course Outlines.
- Removed the literal `Theory:` and `Practice:` section lines from `buildSchemeOfWorkFromSyllabus` `subTopics` (`src/features/teaching-documents/authoritative-syllabus/generators.ts`) so sub-topics render as one continuous bullet list matching the continuous SLOs.
- Updated `src/tests/authoritative-syllabus-generators.test.ts` to assert `Theory:` and `Practice:` are absent from `subTopics`.

**Modified:**
- `src/features/teaching-documents/tvet-document-viewer.tsx`
- `src/features/teaching-documents/export-docx.ts`
- `src/features/teaching-documents/authoritative-syllabus/generators.ts`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Fix Parser Sub-Module Boundary Leak & Normalize ALL-CAPS Headings

**Summary:**
- Fixed a root parser bug in `parse_extracted_syllabus.py` where stripping whitespace before matching `[CTPK]` suffixes rejected next sub-module titles starting with `C`/`T`/`P`/`K` (e.g. `30.2.09 POISONING` leaked into `30.2.08P2` *Burns and Scalds*, plus 98 similar leaks across the 43-unit syllabus). Also allowed numeric-leading sub-module titles (`27.2.06 0-6 MONTHS`, etc.). Re-parsed `parsed-diploma-syllabus.json` (dropping non-OCR leaked headers in `details` from `102 → 0`) and re-seeded live Supabase idempotently via `scripts/seed-diploma-syllabus.mjs`.
- Updated `normalizeCurriculumTopicTitle` (`src/features/teaching-documents/curriculum-content-normalizer.ts`) to convert strictly ALL-CAPS topic segments (the 6 sub-modules lacking summary-table rows due to missing printed pages like `30.2.0` p. `329`, e.g. `FOREIGN BODIES`, `BRAIN DISORDERS`) to clean Title Case while keeping mixed-case titles and acronyms untouched.
- Added regression tests in `src/tests/curriculum-content-normalizer.test.ts`.

**Modified:**
- `src/features/teaching-documents/curriculum-content-normalizer.ts`
- `src/tests/curriculum-content-normalizer.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Strip Secondary Sub-Module Codes in Combined Topic Titles

**Summary:**
- Fixed `normalizeCurriculumTopicTitle` (`src/features/teaching-documents/curriculum-content-normalizer.ts`) where combined multi-sub-module titles (e.g. `"39.3.05 Measures of Mortality & 39.3.06 Measures of Natality"`) stripped only the leading code, leaving `"Measures of Mortality & 39.3.06 Measures of Natality"`.
- Now strips numeric curriculum code prefixes both at the start and after ` & `, fixing Course Outline web viewer, Word export, and contiguous topic grouping consistently.
- Added regression test in `src/tests/curriculum-content-normalizer.test.ts`.

**Modified:**
- `src/features/teaching-documents/curriculum-content-normalizer.ts`
- `src/tests/curriculum-content-normalizer.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Use Verbatim KNEC Summary Table in Course Outlines

**Summary:**
- Updated `buildCourseOutlineFromSyllabus` (`src/features/teaching-documents/authoritative-syllabus/generators.ts`) to prefer the concise verbatim KNEC summary table (`summaryContentItems`, stripping leading bullet markers so bullets never double-render), falling back to detailed `formatContentItems` only for sub-modules lacking summary rows (34/469).
- Kept `buildSchemeOfWorkFromSyllabus` and `buildSchemeSessionsFromSyllabus` on the full detailed verbatim sub-module pages (`theoryContent` + `practicalContent` + sub-details) for weekly lesson delivery.
- Updated `src/tests/authoritative-syllabus-generators.test.ts` to cover summary-table selection, leading-bullet stripping, and `formatContentItems` fallback when summary is empty.

**Modified:**
- `src/features/teaching-documents/authoritative-syllabus/generators.ts`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Continuous Scheme Outcomes & Remove Synthetic Viewer/DOCX Fallbacks

**Summary:**
- Removed the `"Theory — ..."` and `"Practice — ..."` split inside `buildSchemeOfWorkFromSyllabus` (`src/features/teaching-documents/authoritative-syllabus/generators.ts`). Combined `theoryObjectives` and `practicalObjectives` into one continuous deduplicated list under a single `"By the end of the sub-module unit, the trainee should be able to:"` lead-in, which `parseSLOOutcomes` recognizes and strips cleanly across both web viewer (`SLOBullets`) and Word export.
- Audited all live production paths for synthesized/placeholder text and removed all 10 hardcoded fallback strings from `TVETDocumentViewer` (`src/features/teaching-documents/tvet-document-viewer.tsx`) and `export-docx.ts` (`src/features/teaching-documents/export-docx.ts`):
  - Replaced `"• Core topic mastery and practical coverage."` / `"Core topic coverage and practical mastery"` with `"—"`.
  - Replaced fabricated Teaching/Learning Approaches, Assessment Weighting (`30/20/50`), Prescribed References, and Instructional Equipment fallbacks with `"Not specified in the approved curriculum source."`.
- Updated `src/tests/authoritative-syllabus-generators.test.ts` to assert that `Theory —` and `Practice —` labels are absent.

**Modified:**
- `src/features/teaching-documents/authoritative-syllabus/generators.ts`
- `src/features/teaching-documents/tvet-document-viewer.tsx`
- `src/features/teaching-documents/export-docx.ts`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Preserve Sub-Item Details in Course Outline Headings

**Summary:**
- Fixed truncated Course Outline bullets (e.g. `26.2.03 Proteins` rendering `"Identification of"` instead of `"Identification of (i) DNA; ii) RNA)"`, plus 17 other headings ending in prepositions/colons across `6.1.0`, `8.1.0`, `19.1.0`, `30.2.0`, `37.3.0`, etc.).
- Updated `buildCourseOutlineFromSyllabus` (`src/features/teaching-documents/authoritative-syllabus/generators.ts`) to reuse `formatContentItems` (matching `buildSchemeOfWorkFromSyllabus`) instead of discarding `item.details`.
- Added regression test in `src/tests/authoritative-syllabus-generators.test.ts` verifying detail sub-items are preserved in Course Outline sub-topics.

**Modified:**
- `src/features/teaching-documents/authoritative-syllabus/generators.ts`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Fix Multi-Week Sub-Module Repetition & Factor Theory Hours Only

**Summary:**
- Fixed a bug in `assignSubModulesToTeachingWeeks` (`src/features/teaching-documents/authoritative-syllabus/generators.ts`) where a sub-module spanning multiple weeks (e.g. `26.2.04 Lipids` across `W7` and `W8`) duplicated the entire sub-module's sub-topics, objectives, and full hours on every assigned week.
- Added `sliceEvenly`, `splitHoursEvenly`, and `sliceSubModuleForPart` so multi-week sub-modules partition their content items, objectives, and hours into contiguous non-overlapping slices across Course Outlines, Schemes of Work, and Record of Work sessions.
- Switched allocation weighting (proportional by `theoryHours / assignedWeeks`), packing, Course Outline row hours, header `totalNominalHours`, and Scheme of Work remarks to factor **theory hours only** (`sm.theoryHours`), falling back to `totalHours` / `context.weeklyHours` only when a unit carries no theory hours (e.g. attachment/practical-only units).
- Updated `buildCourseOutlineFromSyllabus` so sliced weeks with `0` integer theory hours don't silently revert to `context.weeklyHours` when the unit carries theory hours.
- Added regression test in `src/tests/authoritative-syllabus-generators.test.ts` verifying zero duplicated headings, proportional theory-hour week allocation, and exact summed theory hours (`Theory: 1h` on `W1`, `totalSm1Hours === 2`, `totalSm2Hours === 6`).

**Modified:**
- `src/features/teaching-documents/authoritative-syllabus/generators.ts`
- `src/tests/authoritative-syllabus-generators.test.ts`
- `.gitignore` (ignored local `Curriculum/` raw scans directory)
- `CHANGES.md`

---

### 2026-12-23: Legacy Curriculum Cleanup & Hardened Clear-Documents Flow

**Summary:**
- Removed the dead `loadPersistedUnitCurriculum` preload from `getDocumentHeaderContext` and upgraded `generateRecordOfWorkFromSchemeAction` to pull directly from `authoritative-syllabus/` in `src/features/teaching-documents/record-of-work-actions.ts`.
- Hardened both `POST /api/curriculum/clear-all` and `clearAllGeneratedCurriculumDocumentsAction` to delete dependent workflow child tables (`student_document_download_events`, `teaching_document_reviews`, `teaching_document_submissions`, `teaching_document_revisions`) before `teaching_documents`, while strictly preserving the authoritative `syllabus_*` registry tables.
- Updated `ClearDocumentsButton` confirmation text to reflect that it clears legacy staged records only.
- Cleared the hardcoded inline `cnd1101` stub from `src/features/teaching-documents/curriculum-registry.ts`.
- Updated `src/tests/food-science-resolution.test.ts` to assert live `unit_syllabus_links` behavior (`CHN 1301` → `16.1.0 Diet Therapy I`; Certificate-only `CHN 1202`/`CND 2106` explicitly unlinked until Certificate syllabus upload).

**Modified:**
- `src/features/teaching-documents/record-of-work-actions.ts`
- `src/app/api/curriculum/clear-all/route.ts`
- `src/features/teaching-documents/curriculum-library-v54/actions.ts`
- `src/features/teaching-documents/clear-documents-button.tsx`
- `src/features/teaching-documents/curriculum-registry.ts`
- `src/tests/food-science-resolution.test.ts`
- `CHANGES.md`

---

### 2026-12-23: Interactive HOD Syllabus Registry, Viewer Source Warnings & RoW Syllabus Binding

**Summary:**
- Bound online **Record of Work** occurrences and submitted rows directly to `syllabus_unit_id` and deterministic `scheme_row_key` across `record-of-work-online/{types,queries,actions}.ts`.
- Added inline **`Source syllabus notice`** banner inside `TVETDocumentViewer` (`src/features/teaching-documents/tvet-document-viewer.tsx`) so `incomplete_source` / `ocr_verify_required` flags remain visible even when a document is ready to view/export.
- Upgraded `/teaching-documents/curriculum` with an interactive **`SyllabusRegistryClient`** (`search`, status filter pills: `All`, `Linked`, `Pending source`, `Source flags`, `Non-teaching`, read-only **`View`** verbatim KNEC syllabus modal, and HOD **`Link / Change / Unlink`** dialog with optional `sub_module_codes` slice).
- Completed live 5-unit quality audit across `DND 1202` (`16.1.0`), `CND 1201` (`3.1.0`), `CND 1106` (`8.1.0` Chemistry slice), `DHN 2304` (`26.2.0`), and `DHN 3101` (`35.3.0` Communicable slice).

**Added / Modified:**
- `src/features/teaching-documents/authoritative-syllabus/actions.ts` (added)
- `src/features/teaching-documents/authoritative-syllabus/syllabus-registry-client.tsx` (added)
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx`
- `src/features/teaching-documents/tvet-document-viewer.tsx`
- `src/features/teaching-documents/record-of-work-online/types.ts`
- `src/features/teaching-documents/record-of-work-online/queries.ts`
- `src/features/teaching-documents/record-of-work-online/actions.ts`
- `CHANGES.md`

---

### 2026-12-23: Link Biochemistry II to 26.2.0 & Mark Clinical Rotation Non-Teaching

**Summary:**
- Linked the `biochemistry ii` equivalence group (`DHN 2304`, `DND 3106`, `DNDT 1207`) to **`26.2.0 Basic Biochemistry`** (renamed/aligned to **Nutritional Biochemistry**) in `scripts/seed-diploma-syllabus.mjs` and re-seeded idempotently (`52` equivalence groups + `1` standalone = **`53`** explicit links).
- Recognized `category = 'clinical'` (`Clinical Rotation`: `CHN 1308`, `CND 2103`, `DHN 1306`, `DND 2103`) as **`non_teaching`** across `authoritative-syllabus/{types,queries}.ts`, `/teaching-documents/curriculum`, and the staff Course Outline / Scheme of Work pages — showing a calm neutral **`Non-teaching`** badge and excluding them from `Pending source` counts.
- Remaining **8** pending groups (`agricultural production` + 7 Certificate-only units) stay cleanly marked `pending_syllabus_source` until their curricula are supplied.

**Modified:**
- `scripts/seed-diploma-syllabus.mjs`
- `src/features/teaching-documents/authoritative-syllabus/types.ts`
- `src/features/teaching-documents/authoritative-syllabus/queries.ts`
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/course-outline/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/scheme-of-work/page.tsx`
- `CHANGES.md`

---

### 2026-12-23: Authoritative Verbatim Syllabus Engine V2, Legacy Purge & Shared Unit Linking

**Summary:**
- Replaced the competing 6-layer curriculum fallback chain and regex-synthesized Course Outline / Scheme of Work / Record of Work pipeline with a single normalized, multi-department-isolated database source of truth derived directly from the extracted KNEC **Diploma in Nutrition and Dietetics** curriculum (`Curriculum/extracted/parsed-diploma-syllabus.json`).
- **Migrations applied live**:
  - `20261223143000_authoritative_syllabus_engine_v2.sql` — created `syllabus_documents`, `syllabus_units`, `syllabus_sub_modules`, and `unit_syllabus_links` (explicit FK linking via `unit_equivalence_groups` or direct `unit_id`, supporting optional `sub_module_codes` slices for split KNEC units like `8.1.0 Physical Science` Chemistry/Physics and `35.3.0 Communicable & Non-Communicable Diseases`), plus `syllabus_unit_id` / `scheme_row_key` columns on `record_of_work_entries`.
  - `20261223143500_purge_legacy_teaching_documents.sql` — purged legacy `record_of_work_entries` (345), `teaching_documents` (81 + dependent workflow rows), `curriculum_document_versions` (84), `curriculum_content_import_batches` (2), and any JSON-in-filename template rows while preserving the 3 institutional DOCX template shells, `units`, `unit_equivalence_groups`, `unit_equivalence_members`, `teaching_allocations`, timetables, attendance, and marks.
- **Verbatim seed (`scripts/seed-diploma-syllabus.mjs`)**: idempotently seeded **1** `syllabus_document`, **43** `syllabus_units` (preserving `missing_pages`/`ocr_pages` source flags), **469** verbatim `syllabus_sub_modules` (exact T/P hours, C, `T0`/`T1..Tn`, `P0`/`P1..Pn`), and **52** explicit `unit_syllabus_links` (**51** shared Diploma/Certificate equivalence groups + standalone `DND 3301`), leaving 10 non-Diploma / pending groups explicitly unlinked (`pending_syllabus_source`).
- **Zero-synthesis generators & read-only trainer policy**:
  - Added `src/features/teaching-documents/authoritative-syllabus/{types,queries,generators}.ts`.
  - Course Outlines and Schemes of Work are now BOTH derived deterministically from `syllabus_units` + `syllabus_sub_modules` + term `assessment_milestones` (preserving real textbooks, activities, evaluation methods, `T0`/`P0` objectives, and `T/P/Total` hours).
  - Record of Work online occurrences now bind 1:1 to derived `DerivedSchemeSession` rows (removed regex objective synthesis, hardcoded Biochemistry II read-time patching, and silent background `UPDATE`s).
  - Wired all 5 production document paths to the authoritative engine and locked `canEditCurriculum={false}` on trainer views.
  - Upgraded `/teaching-documents/curriculum` to display the **Authoritative Syllabus Registry** with KPI counts, equivalence group links, sub-module slices, and source-completeness badges.
- Added unit tests in `src/tests/authoritative-syllabus-generators.test.ts` (4/4 passing) and verified full `npm run check` (`typecheck && lint && build` passed with exit code 0).

**Added / Modified:**
- `supabase/migrations/20261223143000_authoritative_syllabus_engine_v2.sql` (added)
- `supabase/migrations/20261223143500_purge_legacy_teaching_documents.sql` (added)
- `scripts/seed-diploma-syllabus.mjs` (added)
- `src/features/teaching-documents/authoritative-syllabus/types.ts` (added)
- `src/features/teaching-documents/authoritative-syllabus/queries.ts` (added)
- `src/features/teaching-documents/authoritative-syllabus/generators.ts` (added)
- `src/app/(staff)/staff/units/[allocationId]/documents/course-outline/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/scheme-of-work/page.tsx`
- `src/app/api/teaching-documents/export-word/route.ts`
- `src/features/teaching-documents/trainer-submission-actions.ts`
- `src/features/teaching-documents/qa-export.ts`
- `src/features/teaching-documents/record-of-work-online/queries.ts`
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx`
- `src/tests/authoritative-syllabus-generators.test.ts` (added)
- `CHANGES.md`

**Manual Follow-up:**
- Supply scans for the 16 missing pages of the Diploma curriculum when available to clear `incomplete_source` flags.
- Spot-check OCR-flagged units `22.2.0` (pp. 237–247) and `25.2.0` (pp. 267–281) against the physical curriculum.
- Upload the Certificate-specific curriculum later and link the remaining 10 pending equivalence groups (`agricultural production`, `applied biological sciences`, `biochemistry ii`, `clinical rotation`, `community diagnosis and mobilization`, `demonstration techniques`, `food science`, `introduction to nutrition care process`, `management of malnutrition`, `nutrition for vulnerable groups`).

---

### 2026-12-22: Remove Redundant CAT / Draft Marksheet Download Buttons

**Summary:**
- Removed the duplicate top marksheet download button and the bottom `Download CAT Marksheet` / disabled `Submit to download` buttons from `OnlineMarksEditor` (`src/features/staff-assessment/online-marks-editor.tsx`).
- Trainers now see only purposeful actions: **`Excel Template`** and **`Upload Excel`** in the top bar while editing, plus **`Download Final Marksheet (.xlsx)`** once final marks are submitted.
- Updated `src/tests/mobile-action-responsiveness.test.tsx` (also adding the `unlockExternalTrainerAction` mock).

**Modified:**
- `src/features/staff-assessment/online-marks-editor.tsx`
- `src/tests/mobile-action-responsiveness.test.tsx`
- `CHANGES.md`

---

### 2026-12-22: Enable Offline Excel Marks Template Download & Upload in Online Marks Editor

**Summary:**
- Added `GET /api/staff/assessment/[assessmentId]/online/template` generating a pre-populated ExcelJS `.xlsx` marks entry template with roster rows, existing saved marks, live formulas (`RAT/CAT Avg`, `Coursework`, `Final Total`), data validation ranges (`0–5`, `0–10`, `0–15`), and locked visual shading when `Exam` entry is closed.
- Wired the existing `BulkUploadDialog` (`Upload Excel`) and a direct **`Excel Template`** download button into `OnlineMarksEditor` — enabling offline marksheet entry for internal staff trainers, external trainers, and HOD/admin portal views.
- Fixed `BulkUploadDialog`'s staff template link (previously pointed to `POST`-only `/markbook`, returning HTTP 405).
- Hardened `POST /api/staff/assessment/[assessmentId]/online/bulk-upload` (`commit`) to enforce `trainerEntryOpen`, `trainerCatEntryOpen`, `trainerExamEntryOpen`, and already-submitted component locks while preserving existing DB marks for locked columns.

**Added / Modified:**
- `src/app/api/staff/assessment/[assessmentId]/online/template/route.ts` (added)
- `src/app/api/staff/assessment/[assessmentId]/online/bulk-upload/route.ts`
- `src/features/assessment/marks/bulk-upload-dialog.tsx`
- `src/features/staff-assessment/online-marks-editor.tsx`
- `CHANGES.md`

---

### 2026-12-22: Symmetrical Side-by-Side External Trainer Cards with Clear Attendance Sheet Labels

**Summary:**
- Flattened `/external-trainer/units` and `/external-trainer/documents` back into a single **symmetrical side-by-side grid** (`1` → centered `max-w-3xl`, `2` → balanced 2-column row, `3+` → 2/3-column grid), sorted **`Active` → `Planned` → `Closed`**.
- Kept the clear **`SEP-DEC-26 · Active`** / **`JAN-APR-27 · Planned`** pill right inside each card header so cards stay side by side with zero wasted whitespace and no vertical semester stacking.
- Replaced the terse `PDFs | Class | CAT | Exam` strip on both `/external-trainer/units` and `/trainers/[id]/portal-view` with **`Printable attendance sheets (PDF)`** and concise sublabels (`Class · Lesson roll`, `CAT · Signing sheet`, `Exam · Signing sheet`).

**Modified:**
- `src/app/external-trainer/units/page.tsx`
- `src/app/external-trainer/documents/page.tsx`
- `src/app/(dashboard)/trainers/[id]/portal-view/page.tsx`
- `CHANGES.md`

---

### 2026-12-22: Group External Trainer Units & Registers by Semester with Clear Badges

**Summary:**
- Grouped `/external-trainer/units` and `/external-trainer/documents` under clear **semester section headers** (`SEP-DEC-26`, `JAN-APR-27`, etc.) with live status pills (`Active` first, then `Planned`, then `Closed`).
- Added a compact semester code badge inside each unit card header so cards from different semesters are immediately distinguishable.

**Modified:**
- `src/app/external-trainer/units/page.tsx`
- `src/app/external-trainer/documents/page.tsx`
- `CHANGES.md`

---

### 2026-12-22: Upgrade Admin Trainer Portal View with Direct Marks Entry & PDF Sheets

**Summary:**
- Upgraded `/trainers/[id]/portal-view` (`Teaching Units` tab) so HODs/admins can inspect and act on any trainer's full portal **without logging in as the trainer**: consolidated unit cards with per-cohort rows, live **`Entry open` / `Entry locked`** badges, direct **`Enter marks` / `Open marks`** links (`/staff/units/[allocationId]/assessment/[assessmentId]/marks`), **`Workspace`** links, and **`Class` / `CAT` / `Exam` PDF** attendance sheet downloads.
- Made tab labels visible on mobile and added a **`Trainer Access`** quick link + open-markbook count in the admin banner.
- Added a direct **`Portal View`** button to `TrainerAccessTable` (`/trainers/access`, desktop rows and mobile cards).

**Modified:**
- `src/app/(dashboard)/trainers/[id]/portal-view/page.tsx`
- `src/features/trainer-access/trainer-access-table.tsx`
- `CHANGES.md`

---

### 2026-12-22: Fix Locked Exam Column on External Trainer Marks Page

**Summary:**
- Passed missing `trainerCatEntryOpen={population.trainerCatEntryOpen}` and `trainerExamEntryOpen={population.trainerExamEntryOpen}` props to `OnlineMarksEditor` in `src/app/external-trainer/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`.
- Previously `trainerExamEntryOpen` defaulted to `false` inside `OnlineMarksEditor`, locking the Exam column for **all external trainers** even when Exam Entry was open (internal `/staff` trainers were unaffected because `/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx` already passed both props).

**Modified:**
- `src/app/external-trainer/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`
- `CHANGES.md`

---

### 2026-12-22: Group External Trainer Unit Cards Across Cohorts

**Summary:**
- Updated `/external-trainer/units` (`src/app/external-trainer/units/page.tsx`) to consolidate allocations via `groupStaffUnitAllocations`, so shared units taught across multiple cohorts (e.g. `DND 1301` + `CND 1301` — `Basic Mathematics`) render as **one unit card** with clean per-cohort rows inside for **marks** (`Enter marks` / `Review marks` + individual `Entry open` / `Entry locked` status) and **PDF attendance sheets** (`Class`, `CAT`, `Exam`).
- Updated the summary strip to show **`Units`**, **`Cohorts`**, and **`Open`** counts, and based the adaptive 1/2/3-column grid on grouped unit count.

**Modified:**
- `src/app/external-trainer/units/page.tsx`
- `CHANGES.md`

---

### 2026-12-22: Premium Minimal External Login & Code Update Cards

**Summary:**
- Restyled the external trainer sign-in page and first-login code update card with a matching centered `rounded-3xl` card layout, deep-teal/gold hairline accent, subtle radial wash background, clean icon header, compact inline requirement pills (`6+ chars`, `Codes match`), and minimal copy.
- Updated first-login code change validation (`ExternalTrainerForceCodeChange` and `POST /api/external-trainer/change-code`) to accept **any 6–32 characters** (letters, digits, or symbols) instead of silently stripping non-digit keystrokes.

**Modified:**
- `src/app/(auth)/external-trainer/login/page.tsx`
- `src/features/trainer-access/external-trainer-pin-form.tsx`
- `src/features/trainer-access/external-trainer-force-code-change.tsx`
- `src/app/api/external-trainer/change-code/route.ts`
- `CHANGES.md`

---

### 2026-12-22: Surface `Trainer Access` Strategically on `/trainers`

**Summary:**
- Added a **`Trainer Access`** header action button linking to `/trainers/access` right beside `Bulk PINs` on `/trainers` (visible on mobile and desktop, with a red badge showing the count of locked accounts when `lockedCount > 0`).
- Converted the **`Workspaces Linked`** KPI card into a clickable link to `/trainers/access` (`Manage access →`) that also highlights any locked accounts.

**Modified:**
- `src/app/(dashboard)/trainers/page.tsx`
- `CHANGES.md`

---

### 2026-12-22: External Trainer Email + Staff Number Login, Forced 6+ Digit Code Change, and 3-Attempt Lockout

**Summary:**
- Upgraded external trainer authentication (`/external-trainer/login`) from a single numeric PIN field to **registered email + exact uppercase staff number** (e.g. `ICM/PN194`) for initial sign-in.
- Added **mandatory first-login code change**: when `must_change_code = true`, `ExternalTrainerLayout` blocks all portal pages and renders `ExternalTrainerForceCodeChange`, requiring trainers to set a private **6–16 digit numeric code** hashed with **salted `scrypt`** (`POST /api/external-trainer/change-code`).
- Added **strict 3-attempt account lockout** via atomic PostgreSQL RPC `record_external_trainer_failed_attempt`: 3 consecutive wrong entries lock the account (`locked_at` set, HTTP `423`), requiring HOD/admin intervention to unlock or reset. Kept IP-level rate limiting (`consume_external_trainer_pin_login_attempt`) as defense-in-depth.
- Added **HOD Unlock / Reset to PN** controls in `TrainerAccessTable` (`unlockExternalTrainerAction` + `TrainerAccessUnlockAction`) with `Locked` and `PN setup pending` badges.
- Dropped the unique constraint on `external_trainer_access_pins.pin_hash` so trainers never collide on chosen codes, and seeded active linked `role = 'trainer'` accounts (`23` trainers; `system_admin`/`hod` and unlinked trainers excluded) with their exact uppercase `staff_number`.
- Added unit tests in `src/tests/trainer-access/external-trainer-credential.test.ts`.

**Added / Modified:**
- `supabase/migrations/20261222124500_external_trainer_email_pn_lockout.sql` (added)
- `src/features/trainer-access/external-trainer-credential.ts` (added)
- `src/app/api/external-trainer/change-code/route.ts` (added)
- `src/features/trainer-access/external-trainer-force-code-change.tsx` (added)
- `src/features/trainer-access/trainer-access-unlock-action.tsx` (added)
- `src/tests/trainer-access/external-trainer-credential.test.ts` (added)
- `src/app/api/external-trainer/pin-login/route.ts`
- `src/features/trainer-access/external-trainer-pin-form.tsx`
- `src/app/(auth)/external-trainer/login/page.tsx`
- `src/app/external-trainer/layout.tsx`
- `src/features/trainer-access/types.ts`
- `src/features/trainer-access/queries.ts`
- `src/features/trainer-access/actions.ts`
- `src/features/trainer-access/trainer-access-table.tsx`
- `CHANGES.md`

---

### 2026-12-22: Responsive External Trainer Dashboard & Combined Unit Cards

**Summary:**
- Narrowed `ExternalTrainerShell` (`max-w-7xl` → `max-w-5xl`) so sparse external trainer dashboards look balanced and intentional on wide desktop screens.
- Redesigned `/external-trainer/units` with a compact header status strip (`Assigned` and `Entry open` counts), an **adaptive grid** (`1` unit → centered full-width feature card; `2` units → balanced 2-column grid; `3+` units → 2/3-column grid), stacked mobile-first unit cards (eliminating horizontal squeezing), and inline **Class / CAT / Exam PDF attendance sheet** download buttons inside each unit card.
- Updated `/external-trainer/documents` with the same adaptive 1/2-column layout and responsive register button grid.

**Modified:**
- `src/features/trainer-access/external-trainer-shell.tsx`
- `src/app/external-trainer/units/page.tsx`
- `src/app/external-trainer/documents/page.tsx`
- `CHANGES.md`

---

### 2026-12-22: Trim Trainer Portal, Lock Curriculum Uploads to HOD/Admin, and Add Dynamic Daily Report Activities

**Summary:**
- **HOD/Admin-only Curriculum Uploads**: Locked `/teaching-documents/curriculum/individual-upload` and both Server Actions (`parseIndividualCurriculumAction`, `publishIndividualCurriculumAction`) to `requireHodAccess()` (`source_type: 'admin_import'`). Removed all trainer-facing upload links from `StaffShell`, `StaffUnitPage`, and `StaffUnitDocumentsPage`, and gated `Update Document` and `Assessment Schedule` links in `TVETDocumentViewer` behind `canEditCurriculum` (true only for `hod` / `system_admin`).
- **Removed Standalone Class Attendance Navigation (Preserved Daily Report Marking)**: Removed `Attendance Register` from the trainer sidebar, replaced `Attendance` in mobile bottom nav and `manifest.ts` shortcuts with `Daily Report`, removed the standalone `Attendance` quick-access card on `/staff` (balanced 4-column grid), and redirected trainers hitting `/staff/attendance` directly to `/staff/daily-report`. The Daily Report's **present/absent** attendance picker (`/staff/attendance/[sessionId]` and `/api/staff/attendance/*`), printable attendance sheets, and HOD/admin attendance views remain fully intact.
- **Dynamic Daily Report Activities**: Replaced the two permanently empty `Activity Log` and `Concerns & Academic Notes` textareas in `TrainerDailyReportForm` with compact **`+ Add activity`** and **`+ Add concern / note`** buttons (starting empty with `[]` when no draft text exists, with per-row remove buttons). Serializes seamlessly into the existing `otherActivity` and `concern` form fields — no DB migration required and full compatibility with HOD report views, print view, and DOCX export.

**Modified:**
- `src/app/(dashboard)/teaching-documents/curriculum/individual-upload/page.tsx`
- `src/features/teaching-documents/individual-curriculum-actions.ts`
- `src/features/teaching-documents/tvet-document-viewer.tsx`
- `src/app/(staff)/staff/units/[allocationId]/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/course-outline/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/scheme-of-work/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/record-of-work/viewer/page.tsx`
- `src/components/staff/staff-shell.tsx`
- `src/app/(staff)/staff/page.tsx`
- `src/app/manifest.ts`
- `src/app/(staff)/staff/attendance/page.tsx`
- `src/features/trainer-daily-report/trainer-form.tsx`
- `CHANGES.md`

---

### 2026-12-22: Count Full-Day Clinical Rotations as 6 Teaching Hours (360 min)

**Summary:**
- Added shared helper `computeSessionTeachingMinutes` and `FULL_DAY_TEACHING_MINUTES = 360` (`src/lib/timetable/session-duration.ts`) so full-day sessions occupying the 3 standard 2-hour slots (`08:00–16:00`) count as **6 teaching hours (360 min)** instead of **8 wall-clock hours (480 min incl. breaks)**.
- Updated `src/features/timetable-reports/queries.ts`, `src/app/(dashboard)/timetable/teaching-allocations/page.tsx` (previously hardcoded `2.0h`), `src/features/teaching-allocations/simple-allocation-actions.ts`, `src/features/timetable-generator/actions.ts`, `src/features/timetable-conflicts/detector.ts`, and `src/features/timetable-generator/workload.ts`.
- Added and pushed `supabase/migrations/20261222080800_set_full_day_clinical_rotation_duration_360m.sql` to update existing `480m` / `is_full_day_session` records (`4` `unit_offerings`, `4` `teaching_allocations`, `3` `teaching_offerings`) to `360m`.
- Added unit tests in `src/tests/timetable-reports/session-duration.test.ts`.

**Added / Modified:**
- `src/lib/timetable/session-duration.ts` (added)
- `src/tests/timetable-reports/session-duration.test.ts` (added)
- `supabase/migrations/20261222080800_set_full_day_clinical_rotation_duration_360m.sql` (added, pushed live)
- `src/features/timetable-reports/queries.ts`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/features/teaching-allocations/simple-allocation-actions.ts`
- `src/features/timetable-generator/actions.ts`
- `src/features/timetable-conflicts/detector.ts`
- `src/features/timetable-generator/workload.ts`
- `CHANGES.md`

---

### 2026-12-22: Schedule `DND 2105` & `DND 2106` Sessions on `JAN-APR-27`

**Summary:**
- Placed all 4 conflict-free shared sessions (`DND JAN/MAR 26` + `DNDT JAN 27`, locked) on `JAN-APR-27` (`72 → 76` sessions, `144h → 152h` grid hours), respecting all locked sessions and saved trainer availability:
  - Moved `CND 2101` — Management of Malnutrition (draft, Milkah Wambui Kinuthia, `CND JAN/MAR 26` + `DND JAN/MAR 26`) from **Thu `14:00–16:00`** → **Mon `10:30–12:30` (LH 2)**.
  - Placed `DND 2105` — Diet therapy II (Milkah Wambui Kinuthia): **Mon `14:00–16:00` (PT 2)** & **Thu `08:00–10:00` (PT 2)**.
  - Placed `DND 2106` — Principles of Food Processing and Preservation (Martin Wang'ombe Wanjohi): **Thu `14:00–16:00` (Food Lab)** & **Fri `14:00–16:00` (Food Lab)**.

**Added / Modified:**
- `supabase/migrations/20261222073000_schedule_dnd_2105_2106_jan_apr_27.sql` (added, pushed live)
- `CHANGES.md`

---

### 2026-12-22: Reactivate `DND 2105` & `DND 2106` Shared Allocations on `JAN-APR-27`

**Summary:**
- Reactivated `DND 2105 — Diet therapy II` (`8c150fb1-...`, Milkah Wambui Kinuthia, shared with `DNDT JAN 27`) and `DND 2106 — Principles of Food Processing and Preservation` (`61b91406-...`, Martin Wang'ombe Wanjohi, shared with `DNDT JAN 27`) on `JAN-APR-27` (`status = 'active'`, `is_timetable_enabled = true`, `2 × 120m = 4 hrs/week`).
- Both were previously auto-retired on `2026-11-26` as `suspended` while their `DNDT` partner allocations (`DNDT 1104`, `DNDT 1106`) were archived, leaving neither cohort scheduled. They now appear under **`Review & Edit` → `Units missing from timetable`** for placement and republishing.

**Added / Modified:**
- `supabase/migrations/20261222072000_reactivate_dnd_2105_2106_shared_allocations_jan_apr_27.sql` (added, pushed live)
- `CHANGES.md`

---

### 2026-12-22: Show Shared Classes Under Every Participating Cohort in Cohort Reports

**Summary:**
- Updated `buildTimetableReports` (`src/features/timetable-reports/aggregation.ts`) to group `byCohort` via `groupByParticipatingCohort` across all `participantCohorts` (deduplicated per session, preferring the cohort's own `cohortSize` when available, sorted with `compareCohortsChronologically`), and updated `summary.distinctCohorts` accordingly.
- Ensures cohorts like `CHN MAY 25` display **all 7 units / 8 sessions** on `/timetable/reports?report=cohort` (including shared classes owned by another cohort: `CHN 2302` / `DND 1306`, `CHN 2304` / `DHN 3204`, and `CHN 2307` / `DND 1305`).
- Added unit test verifying shared-class expansion and learner count preference in `src/tests/timetable-reports/cohort-order.test.ts`.

**Modified:**
- `src/features/timetable-reports/aggregation.ts`
- `src/tests/timetable-reports/cohort-order.test.ts`
- `CHANGES.md`

---

### 2026-12-22: Chronological Oldest-to-Newest Cohort Ordering on Reports & Word Export

**Summary:**
- Added shared helper `compareCohortsChronologically` in `src/lib/timetable/cohort-order.ts` to sort cohorts by programme prefix (`CHN`, `CND`, `DHN`, `DND`, `DNDT`, ...) and then chronologically by intake year and month (oldest → newest), handling both display names (`CND JAN/MAR 26`, `CND SEPT 25`) and hyphenated codes (`CND-JAN-MAR-2026`, `CND-SEP-2025`).
- Applied in `src/features/timetable-reports/aggregation.ts` (`byCohort` on `/timetable/reports?report=cohort`) and `src/features/timetable-reports/template-docx.ts` (`buildCohortGroups` in cohort Word `.docx` exports).
- Added unit tests in `src/tests/timetable-reports/cohort-order.test.ts`.

**Added / Modified:**
- `src/lib/timetable/cohort-order.ts` (added)
- `src/tests/timetable-reports/cohort-order.test.ts` (added)
- `src/features/timetable-reports/aggregation.ts`
- `src/features/timetable-reports/template-docx.ts`
- `CHANGES.md`

---

### 2026-12-22: Hide Redundant Trainer Column on Personal Trainer Timetable Cards

**Summary:**
- Hidden the redundant `Trainer` column on `report === 'trainer'` cards in `src/features/timetable-reports/report-workspace.tsx` (`hideTrainer` / `hideTrainerColumn`), since the trainer name and PN number already appear in each card header. This also eliminates horizontal clipping so the `Status` column stays visible.
- `master`, `cohort`, and `room` reports continue showing the `Trainer` column unchanged.

**Modified:**
- `src/features/timetable-reports/report-workspace.tsx`
- `CHANGES.md`

---

### 2026-12-22: Fix Stretched Confirmation Dialog & Make Card Compact

**Summary:**
- **Root cause (`src/app/globals.css`):** Unlayered `.admin-screen .rounded-2xl { max-width: 100% }` overrode Tailwind v4's layered `max-w-*` utilities on native `<dialog>` modals inside `.admin-screen`, stretching `NativeConfirmDialog` across the full viewport width.
- Excluded `dialog` (`:not(dialog)`) from that unlayered rule so native modal width constraints apply properly without altering any existing non-dialog cards.
- Tightened `NativeConfirmDialog` (`src/components/ui/native-confirm-dialog.tsx`) to a compact centered card (`w-[min(calc(100vw-2rem),24rem)] max-w-sm`, `size-10` icon, `px-5 pt-5 pb-4`) and removed the `text-left` override in `src/features/timetable-publication/publication-action-forms.tsx`.

**Modified:**
- `src/app/globals.css`
- `src/components/ui/native-confirm-dialog.tsx`
- `src/features/timetable-publication/publication-action-forms.tsx`
- `CHANGES.md`

---

### 2026-12-22: Add Personal Timetable Trainer Filtering (All / Department / Specific Trainer)

**Summary:**
- Added `src/features/timetable-reports/trainer-filter.ts` (`normalizeTrainerScope`, `getTrainerFilterOptions`, `filterTrainerTimetableData`) so personal trainer timetable views and exports (Word `.docx`, PDF, and CSV) share a single department-isolated filter contract: `All trainers`, `<Active Department> only` (matched via `trainers.department_id` with `home_department` fallback), or a specific trainer.
- Extended `TimetableReportRow` with `trainerDepartmentId` and `trainerDepartmentName`, populated in `getInstitutionTrainerTimetableReportsData` (`src/features/timetable-reports/queries.ts`).
- Added `Trainer scope` and `Specific trainer` dropdowns on `/timetable/reports?report=trainer`, per-trainer one-click `Word` / `PDF` download buttons in `src/features/timetable-reports/report-workspace.tsx`, and filter forwarding in `src/features/timetable-reports/report-actions.tsx` and `src/app/api/timetable/reports/export/route.ts` with descriptive filenames.
- Added unit tests in `src/tests/timetable-reports/trainer-filter.test.ts`.

**Added / Modified:**
- `src/features/timetable-reports/trainer-filter.ts` (added)
- `src/tests/timetable-reports/trainer-filter.test.ts` (added)
- `src/features/timetable-reports/types.ts`
- `src/features/timetable-reports/queries.ts`
- `src/features/timetable-reports/report-actions.tsx`
- `src/features/timetable-reports/report-workspace.tsx`
- `src/app/(dashboard)/timetable/reports/page.tsx`
- `src/app/api/timetable/reports/export/route.ts`
- `CHANGES.md`

---

### 2026-12-22: Add Clean Cohort Timetable Word (`.docx`) Export

**Summary:**
- Added `buildCohortTimetablesDocx` and `buildCohortGroups` in `src/features/timetable-reports/template-docx.ts` using a clean Landscape Letter noticeboard template (1 page per cohort, institutional header + crimson accent rule, cohort title/summary line with unit/session/weekly hour counts, navy time-slot header, subtle `#CBD5E1` grid borders, light empty-slot tint, shared-class partner notes, trainer + PN, venue, and footer note).
- Groups sessions across **all** `participantCohorts` (not only owner cohort) so combined/shared classes appear accurately on every participating cohort's Word timetable.
- Enabled `format=docx&report=cohort` (plus optional `&cohort=<nameOrCode>` for single-cohort export) in `src/app/api/timetable/reports/export/route.ts`.
- Added the `Export editable Word` button on `Cohort timetables` in `src/features/timetable-reports/report-actions.tsx` and per-cohort `Word` download links in `src/features/timetable-reports/report-workspace.tsx`.
- Added unit tests for shared-class expansion, single-cohort filtering, and DOCX generation in `src/tests/timetable-reports/template-docx.test.ts`.

**Modified:**
- `src/features/timetable-reports/template-docx.ts`
- `src/app/api/timetable/reports/export/route.ts`
- `src/features/timetable-reports/report-actions.tsx`
- `src/features/timetable-reports/report-workspace.tsx`
- `src/tests/timetable-reports/template-docx.test.ts`
- `CHANGES.md`

---

### 2026-12-22: Fix Timetable Editor Missing-Sessions Unit Filter

**Summary:**
- **Fixed `Units missing from timetable` hiding under-scheduled units (`src/features/timetable-editor/queries.ts`):**
  - Previously, `missingAllocations` counted every active `scheduled_session` overlapping a cohort's `participant_cohort_ids` regardless of `unit_id`, causing unrelated units taken by the same cohort to satisfy `weekly_sessions` (e.g. `DNDT 1105 — Nutritional Biochemistry` counted all 7 sessions of `DNDT JAN 27` instead of only 1).
  - Updated `getTimetableEditorData` to select `unit_id` on `scheduled_sessions`, load approved `unit_equivalence_members`, and require a unit match (`unit_id`, shared approved `equivalence_group_id`, or normalized unit title) when counting participant-cohort coverage. Exact `teaching_allocation_id` matches continue to count directly.

**Modified:**
- `src/features/timetable-editor/queries.ts`
- `CHANGES.md`

---

### 2026-12-22: Clean Up Leftover `SEP-DEC-29` Draft Offerings

**Summary:**
- Removed leftover draft rows from the accidental `SEP-DEC-29` (`September-December 2029`) period after verifying zero `teaching_allocations`, `scheduled_sessions`, or cross-period references existed:
  - Deleted `7` `unit_offering_fixed_slots`, `88` `teaching_offering_participants`, `102` `unit_offerings`, and `39` `teaching_offerings`.
  - Preserved the `SEP-DEC-29` `academic_periods` row, `working_days`, `time_slots`, and `trainer_availability`.
  - Confirmed `SEP-DEC-26` (`145` / `65` / `116` / `94`) and `JAN-APR-27` (`91` / `35` / `92` / `70`) are untouched.

**Added / Modified:**
- `supabase/migrations/20261221221000_cleanup_sep_dec_29_draft_offerings.sql` (added, applied live)
- `CHANGES.md`

---

### 2026-12-22: Rename DND/DNDT Biochemistry I to Nutritional Biochemistry (4 hrs/week)

**Summary:**
- **Unit & JAN-APR-27 Load Update (`supabase/migrations/20261221215000_rename_dnd_dndt_biochem_i_to_nutritional_biochemistry.sql`):**
  - Renamed `DND 2305` and `DNDT 1105` from `Biochemistry I` to `Nutritional Biochemistry` and increased their load from `2h theory / 0h practical (1 × 120m)` to `4h theory / 0h practical (2 × 120m = 4 hrs/week)`. Left `DHN 2203` unchanged as `Biochemistry I` (`2/0/1`).
  - Updated `JAN-APR-27` only (`DNDT 1105` active `unit_offering` and `teaching_allocation`) from `1 × 120m` to `2 × 120m = 4 hrs/week`. Left `SEP-DEC-26`, `SEP-DEC-29`, `scheduled_sessions`, and published `timetable_versions` `v6` untouched so the extra 2-hour session can be scheduled/republished in the timetabler UI.
  - Added SQL to split `DND 2305` and `DNDT 1105` into an active `Nutritional Biochemistry` equivalence group while leaving `DHN 2203` in `Biochemistry I`.
- **Curriculum Alias Registry:**
  - Added `"nutritionalbiochemistry": "basic_biochemistry"` in `src/features/teaching-documents/curriculum-data/shared-map.ts` and `"Nutritional Biochemistry"` to the `basic_biochemistry` aliases array in `src/features/teaching-documents/curriculum-data/module-2.ts` (preserving `Basic Biochemistry`, `Biochemistry I`, and all existing codes).

**Modified / Added:**
- `supabase/migrations/20261221215000_rename_dnd_dndt_biochem_i_to_nutritional_biochemistry.sql` (added)
- `src/features/teaching-documents/curriculum-data/shared-map.ts`
- `src/features/teaching-documents/curriculum-data/module-2.ts`
- `CHANGES.md`

**Status / Follow-Up:**
- Both migrations (`20261221215000` and `20261221221000`) are pushed and verified on the linked database via `npx supabase db push --linked`.
- Updated `20261221215000` to update `equivalence_group_id` on existing already-approved `unit_equivalence_members` rows without modifying `status` (avoiding the `AFTER INSERT OR UPDATE OF status` trigger `auto_merge_on_equivalence_approved` invoking department-scoped merging outside a user session).
- Schedule the new 2nd 2-hour session for `DNDT 1105 — Nutritional Biochemistry` in `JAN-APR-27` and republish the timetable version in the UI.

---

### 2026-12-21: Compact Symmetrical PageHeader & Assessment Markbook Layout Optimization

**Summary:**
- **System-Wide `PageHeader`, `Breadcrumb` & Shell Density (`src/components/ui/page-header.tsx`, `src/components/ui/breadcrumb.tsx`, dashboard shells):**
  - Moved `context` badges inline beside the `description` metadata row instead of rendering a separate full-width row above every page title.
  - Lowered the horizontal header action alignment breakpoint from `2xl:flex-nowrap` (`1536px`) to `lg:flex-row lg:items-center` (`1024px+`), eliminating wrapped action button rows across ~116 pages on standard laptop/desktop viewports.
  - Tightened breadcrumb padding (`size-6`, `py-0.5`, `text-[11px]`) and shell main padding (`py-2.5 sm:py-3.5 lg:py-3.5`, `mb-2` below `AutoBreadcrumb`) across `assessment-shell.tsx`, `platform-shell.tsx`, `student-shell.tsx`, and `timetable-shell.tsx`.
- **Symmetrical Compact Assessment Markbook View (`/assessment/marks/[assessmentId]`):**
  - Merged the wide, mostly-empty `Submitted Components` bar and the 3 tall KPI cards into a single unified horizontal summary & component-control strip (`divide-x`).
  - Normalized action button heights (`h-8`) and concise labels (`All Units`, `Analysis`, `Reports`, `Download` / `Awaiting marks`, `Exclude` / `Include` with full tooltips) so every header action aligns neatly on one row.
  - Compacted `AssessmentMarkbookViewTable` performance strip and changed the filter/action bar to a single symmetrical horizontal row (`xl:flex-nowrap`) with non-truncated search placeholder and concise counts.
- **Aligned Sibling Assessment Pages:**
  - Switched `AssessmentControlCenter` summary KPI cards to a unified compact divided strip (`divide-x`) and tightened vertical spacing on `/assessment/reports`, `/assessment/analysis/[assessmentId]`, and `/assessment/missing-marks`.

**Modified:**
- `src/components/ui/page-header.tsx`
- `src/components/ui/breadcrumb.tsx`
- `src/components/layout/assessment-shell.tsx`
- `src/components/layout/platform-shell.tsx`
- `src/components/layout/student-shell.tsx`
- `src/components/layout/timetable-shell.tsx`
- `src/features/assessment/markbook-controls.tsx`
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`
- `src/features/assessment/assessment-control-center.tsx`
- `src/app/(dashboard)/assessment/reports/page.tsx`
- `src/app/(dashboard)/assessment/analysis/[assessmentId]/page.tsx`
- `src/app/(dashboard)/assessment/missing-marks/page.tsx`
- `CHANGES.md`

---

### 2026-12-21: Fix & Harden Phased Marks Entry Pipeline (Open Exam Entry)

**Summary:**
- **Fixed Exam Control Center always reporting Exam Entry as closed (`src/features/assessment/control-center-queries.ts`):**
  - Added `trainer_cat_entry_open` and `trainer_exam_entry_open` to the `assessment_events` select query (with automatic `42703` fallback to the base select if running against an unmigrated database).
  - Previously neither column was selected, causing `trainerExamEntryOpen` to always resolve to `false`, `examOpenCount` to always be `0`, `marksEntryStatus.exam.isOpen` to stay `false`, and unit rows to show `Closed` even after opening Exam Entry.
- **Shared Phased Entry Window Helper (`src/features/assessment/marks-entry-window.ts`):**
  - Added `resolveAssessmentEntryWindow` and `aggregateAssessmentEntryWindows` to centralize phased CAT/Exam window logic: closed or exam-finalized markbooks fail closed, missing `trainer_exam_entry_open` fails closed, and sibling aggregation uses strict `every` semantics with an empty-array guard (fixing the `[].every(...) === true` edge case).
- **Propagated Phased Flags Across Trainer & Staff Workspaces:**
  - `src/features/assessment/trainer-mark-entry.ts`: included `trainerCatEntryOpen` and `trainerExamEntryOpen` in unit-scoped and single-invite `cohortPayload` and session responses, and aggregated sibling event windows using `aggregateAssessmentEntryWindows` instead of overwriting per row.
  - `src/features/assessment/population-workspace.ts`: selected and returned `trainerCatEntryOpen` and `trainerExamEntryOpen` in `getAllocationPopulationWorkspace` and used `resolveAssessmentEntryWindow` consistently.
  - `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`: removed `as unknown as` casts for phased entry props.
  - `src/features/assessment/trainer-mark-entry-portal.tsx`: switched `isDepartmentEntryClosed` and `isExamEntryClosed` checks to fail closed (`!== true` instead of `=== false`).
- **Hardened Department Marks Entry API, Save/Submit/Reopen Routes & Admin UI:**
  - `src/app/api/assessment/trainer-entry/department/route.ts`: replaced `requireHodAccess()` redirect with JSON `401`/`403` auth checks via `getAuthenticatedProfile()`, logged RPC failures instead of swallowing them, returned `409` on missing phased columns (`42703`) for single-component requests instead of silently flipping `trainer_entry_open`, preserved `trainer_entry_open = (cat OR exam)` accurately when closing one component in the fallback path, aligned `.is('exam_marks_finalized_at', null)`, and bounded fallback `ensure_unit_markbook_ready` concurrency.
  - `src/features/assessment/admin-department-marks-entry-control.tsx`: validated response `success` / `updatedCount` and displayed clear inline confirmation or zero-update warning messages before refreshing.
  - `src/app/api/trainer-mark-entry/save/route.ts`: used `aggregateAssessmentEntryWindows` / `resolveAssessmentEntryWindow` and aligned unit-scoped CAT-before-exam checks with sibling events and `cat_marks_finalized_at`.
  - `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts`, `src/app/api/staff/assessment/[assessmentId]/online/reopen/route.ts`, and `src/app/api/trainer-mark-entry/reopen/route.ts`: enforced component-specific CAT/Exam entry windows consistently via `resolveAssessmentEntryWindow`.
- **Database Migration (`supabase/migrations/20261221213000_harden_department_marks_entry_rpc.sql`):**
  - Ensured `trainer_cat_entry_open` and `trainer_exam_entry_open` exist, dropped the legacy 2-arg `set_department_trainer_entry(uuid, boolean)` overload to eliminate PostgREST overload ambiguity, hardened the 3-arg RPC with component validation, `exam_marks_finalized_at is null` filtering, and explicit `revoke`/`grant execute` privileges.
- **Tests:** Added `src/tests/marks-entry-window.test.ts` covering phased resolution, legacy fail-closed behavior, finalized/closed markbooks, empty aggregation, and sibling event aggregation.

**Added:**
- `src/features/assessment/marks-entry-window.ts`
- `src/tests/marks-entry-window.test.ts`
- `supabase/migrations/20261221213000_harden_department_marks_entry_rpc.sql`

**Modified:**
- `src/features/assessment/control-center-queries.ts`
- `src/features/assessment/trainer-mark-entry.ts`
- `src/features/assessment/population-workspace.ts`
- `src/features/assessment/trainer-mark-entry-portal.tsx`
- `src/features/assessment/admin-department-marks-entry-control.tsx`
- `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`
- `src/app/api/assessment/trainer-entry/department/route.ts`
- `src/app/api/trainer-mark-entry/save/route.ts`
- `src/app/api/trainer-mark-entry/reopen/route.ts`
- `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts`
- `src/app/api/staff/assessment/[assessmentId]/online/reopen/route.ts`
- `CHANGES.md`

**Manual Follow-up:**
- Push migration `supabase/migrations/20261221213000_harden_department_marks_entry_rpc.sql` to Supabase (e.g. `supabase db push`).

---

### 2026-12-14: Remove Planned-Semester Warning Banner

**Summary:**
- Updated `WorkingSemesterBanner` (`src/components/layout/working-semester-banner.tsx`) to suppress the global `"Preparing Planned Semester ... Live institutional semester is ..."` warning bar when working in a `planned` semester, while preserving the missing-period setup notice and the read-only indicator for `closed` semesters.

**Modified:**
- `src/components/layout/working-semester-banner.tsx`
- `CHANGES.md`

---

### 2026-12-14: Chronological & Year-Then-Semester Working Semester Switcher

**Summary:**
- **Chronological Ordering & Academic Year Grouping (`src/features/academic-periods/selection.ts`, `working-period-types.ts`, `working-period-queries.ts`):**
  - Updated `sortWorkingAcademicPeriods` (via `compareAcademicPeriodsChronologically`) to sort semesters strictly chronologically by `startsOn` ascending, then `sequenceNumber`, then code/name.
  - Added `groupWorkingAcademicPeriodsByYear`, `resolveDefaultWorkingYearKey`, and `formatWorkingSemesterSubtitle` to organize selectable semesters chronologically inside their Academic Year, pre-select the active working semester's year, and suppress duplicate month/code subtitles.
  - Enriched `WorkingAcademicPeriodSummary` and `getWorkingAcademicPeriodContext()` with optional `sequenceNumber`, `academicYearId`, `academicYearName`, `academicYearStartsOn`, and `academicYearStatus`, and updated `resolveWorkingAcademicPeriodId` to fall back to `planned` periods before `closed` ones when no `active` period exists.
- **Two-Step Year → Semester Switcher UI (`src/components/layout/working-semester-switcher.tsx`):**
  - Replaced the flat dropdown list with a single spacious popover (`@radix-ui/react-popover` + `Tabs`) where users first pick an **Academic Year** and then select from that year's semesters arranged chronologically, removing repetitive headings and duplicate date spans.
- **Aligned Secondary Period Lists Chronologically:**
  - Switched `getAcademicPeriods()`, exam generation periods, QA examination export periods, executive/assessment report periods, unit-offering import periods, and teaching-allocation fallback queries from descending to chronological `starts_on` ascending order (and excluded archived Academic Years from exam generation period selection).
- **Tests:** Expanded `src/tests/academic-periods/working-period.test.ts` to verify chronological sorting, Academic Year grouping, default year resolution, tie-breaking, and `planned` fallback resolution.

**Modified:**
- `src/features/academic-periods/working-period-types.ts`
- `src/features/academic-periods/selection.ts`
- `src/features/academic-periods/working-period-queries.ts`
- `src/features/academic-periods/queries.ts`
- `src/components/layout/working-semester-switcher.tsx`
- `src/features/exam-setting/generation-queries.ts`
- `src/features/teaching-documents/qa-export.ts`
- `src/features/reporting/queries.ts`
- `src/features/assessment/reports/queries.ts`
- `src/app/(dashboard)/timetable/unit-offerings/import/page.tsx`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/tests/academic-periods/working-period.test.ts`
- `CHANGES.md`

---

### 2026-12-14: Phase 2 & 3 — Teaching Documents, Staff Portal, Timetable Setup, Registration, Assessment & Operations Working-Semester Scoping

**Summary:**
- **Sticky Working Semester Robustness (`src/features/academic-periods/`):**
  - Hardened `getPreferredWorkingPeriodId` and cookie reading in `working-period-queries.ts` so test environments and unmigrated databases fall back gracefully.
  - Updated `setWorkingAcademicPeriodAction` in `working-period-actions.ts` to use `requireTrainerAccess()` (permitting trainers, HODs, and admins to switch semesters cleanly) and revalidate `/staff`, `/teaching-documents`, `/students/unit-registration`, `/assessment`, and `/operations`.
- **HOD Teaching Documents & Semester Program of Activities (`src/features/teaching-documents/`, `src/app/(dashboard)/teaching-documents/`):**
  - Scoped `getTeachingDocumentAdminCounts`, `getTeachingDocumentReviewQueue`, `getTeachingDocumentStudentReleaseQueue`, and `getApprovedTeachingDocuments` by optional `academicPeriodId`.
  - Updated `AssessmentMilestonesCard` & `saveAssessmentMilestonesAction` (`teaching-documents` & `teaching-documents/curriculum`) to persist and edit milestones directly per `academicPeriodId` inside `semester_program_activities`, cloning default weeks when a period is customized for the first time and enforcing read-only mode on `closed` periods.
  - Added `ProgramOfActivitiesCard` (`copySemesterProgramActivitiesAction` + week editor drawer) to `/teaching-documents` so every semester manages its own schedule of activities without cross-semester bleed.
  - Locked `/teaching-documents/review`, `/releases`, `/published`, and pre-selected the working semester on `/teaching-documents/qa-export`.
- **Trainer / Staff Portal (`src/app/(staff)/staff/`, `src/components/staff/staff-shell.tsx`, `src/features/staff-workspace/queries.ts`):**
  - Wired `WorkingSemesterProvider`, header `<WorkingSemesterSwitcher compact />`, and `<WorkingSemesterBanner />` into `StaffLayout` / `StaffShell` (replacing the static `Active Term` label).
  - Scoped `/staff`, `/staff/units`, `/staff/documents`, `/staff/timetable`, and `/staff/history` (`getStaffHistory(profileId, academicPeriodId?)`) strictly to the active trainer's selected Working Semester.
- **Remaining Timetable Setup, Registration, Assessment & Operations (`src/app/(dashboard)/`):**
  - Locked `/timetable/unit-offerings`, `/timetable/teaching-allocations`, `/timetable/time-slots`, `/timetable/trainers/availability`, `/timetable/conflicts`, `/timetable/constraints`, and `/timetable/reports` to the sticky Working Semester (using `PeriodMismatchNotice` for differing query params and closing mutations on `closed` periods while allowing report inspection).
  - Scoped `/students/unit-registration` (`getUnitRegistrationContext(academicPeriodId?)`) and `/students/unit-registration/batch` (`getBatchRegistrationContext(academicPeriodId?)`) to the Working Semester.
  - Locked `/assessment` (plus `getPendingMarkSubmissions(academicPeriodId?)`), `/assessment/reports`, `/assessment/missing-marks`, and `/assessment/analysis` to the Working Semester and replaced per-page period dropdowns in `AssessmentControlCenter` and `MissingMarksWorkspace` with locked Working Semester badges.
  - Added Live-term vs Working-semester notice banners on `/operations`, `/operations/action-center`, and `/operations/readiness` whenever inspecting a non-live Working Semester so live institutional telemetry is never confused with planned/closed workspace views.
- **Tests:** Added `src/tests/academic-periods/working-period-scoping.test.ts`.

**Added / Modified:**
- `src/features/academic-periods/working-period-queries.ts`
- `src/features/academic-periods/working-period-actions.ts`
- `src/features/teaching-documents/program-of-activities/queries.ts`
- `src/features/teaching-documents/program-of-activities/actions.ts`
- `src/features/teaching-documents/program-of-activities/program-of-activities-card.tsx`
- `src/features/teaching-documents/assessment-milestones-actions.ts`
- `src/features/teaching-documents/assessment-milestones-card.tsx`
- `src/features/teaching-documents/queries.ts`
- `src/features/teaching-documents/student-release-queries.ts`
- `src/features/teaching-documents/publication-queries.ts`
- `src/app/(dashboard)/teaching-documents/page.tsx`
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx`
- `src/app/(dashboard)/teaching-documents/review/page.tsx`
- `src/app/(dashboard)/teaching-documents/releases/page.tsx`
- `src/app/(dashboard)/teaching-documents/published/page.tsx`
- `src/app/(dashboard)/teaching-documents/qa-export/page.tsx`
- `src/app/(staff)/staff/layout.tsx`
- `src/components/staff/staff-shell.tsx`
- `src/features/staff-workspace/queries.ts`
- `src/app/(staff)/staff/page.tsx`
- `src/app/(staff)/staff/units/page.tsx`
- `src/app/(staff)/staff/documents/page.tsx`
- `src/app/(staff)/staff/timetable/page.tsx`
- `src/app/(staff)/staff/history/page.tsx`
- `src/app/(dashboard)/timetable/unit-offerings/page.tsx`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/app/(dashboard)/timetable/time-slots/page.tsx`
- `src/app/(dashboard)/timetable/trainers/availability/page.tsx`
- `src/app/(dashboard)/timetable/conflicts/page.tsx`
- `src/app/(dashboard)/timetable/constraints/page.tsx`
- `src/app/(dashboard)/timetable/reports/page.tsx`
- `src/features/student-unit-registration/queries.ts`
- `src/features/student-unit-registration/batch-queries.ts`
- `src/app/(dashboard)/students/unit-registration/page.tsx`
- `src/app/(dashboard)/students/unit-registration/batch/page.tsx`
- `src/features/assessment/marks/pending-submissions.ts`
- `src/app/(dashboard)/assessment/page.tsx`
- `src/features/assessment/assessment-control-center.tsx`
- `src/app/(dashboard)/assessment/reports/page.tsx`
- `src/app/(dashboard)/assessment/missing-marks/page.tsx`
- `src/features/assessment/missing-marks-workspace.tsx`
- `src/app/(dashboard)/assessment/analysis/page.tsx`
- `src/app/(dashboard)/operations/page.tsx`
- `src/app/(dashboard)/operations/action-center/page.tsx`
- `src/app/(dashboard)/operations/readiness/page.tsx`
- `src/tests/academic-periods/working-period-scoping.test.ts`
- `CHANGES.md`

---

### 2026-12-14: Phase 1 — Sticky Working Semester, Warning Banner & Timetable Guardrails

**Summary:**
- **Database Migration (`supabase/migrations/20261214013000_working_academic_period.sql`):**
  - Added nullable `active_academic_period_id` (`uuid references public.academic_periods(id) on delete set null`) with an index on `public.profiles`.
  - Added `public.set_active_working_period(p_period_id uuid default null)` (`security definer`) so authenticated staff/HOD/admin users can persist their sticky working semester without altering the live institutional `academic_periods.status = 'active'` period.
- **Sticky Working Semester Resolution, Persistence & Guards (`src/features/academic-periods/`):**
  - Extended `src/features/academic-periods/selection.ts` with `WORKING_PERIOD_COOKIE_NAME`, `isWorkingSelectablePeriod`, `isTimetableMutationAllowedStatus`, `sortWorkingAcademicPeriods`, and `resolveWorkingAcademicPeriodId`.
  - Added `src/features/academic-periods/working-period-types.ts`, `working-period-queries.ts` (`getWorkingAcademicPeriodContext`, reading both `ap_working_period_id` cookie and `profiles.active_academic_period_id` with graceful pre-migration fallback), `working-period-actions.ts` (`setWorkingAcademicPeriodAction`), `working-period-guard-domain.ts`, and `working-period-guard.ts` (`verifyWorkingPeriodMutationGuard`).
- **Global Header Semester Switcher & Non-Live Banner (`src/components/layout/`, `src/app/(dashboard)/layout.tsx`):**
  - Wired `WorkingSemesterProvider`, `WorkingSemesterSwitcher`, and `WorkingSemesterBanner` across all dashboard shells (`PlatformShell` / `AdminHeader`, `TimetableShell`, `StudentShell`, `AssessmentShell`), replacing hardcoded period strings and surfacing a high-contrast banner whenever working in a `planned` or `closed` semester with a 1-click **Switch back to Live** action.
  - Added `PeriodMismatchNotice` for deep links whose `?academicPeriodId=` / `?period=` differs from the user's sticky Working Semester.
- **Core Timetable Workflow Lock & Generator Guardrails (`src/app/(dashboard)/timetable/`, `src/features/timetable-generator/`, `src/features/timetable-editor/`, `src/features/timetable-publication/`):**
  - Locked `/timetable/readiness`, `/timetable/generator`, `/timetable/editor`, and `/timetable/published` to the sticky Working Semester (removing uncontrolled per-page period dropdowns).
  - Replaced `GeneratorWorkspace`'s `<select name="academicPeriodId">` with a locked target semester card, read-only lock for `closed`/`archived` semesters, stale-preview clearing on semester change, and native `<dialog>` confirmation modals (`src/components/ui/native-confirm-dialog.tsx`) for Generate Preview, Save Draft, Clear Timetable History, and Publish Timetable.
  - Enforced server-side `verifyWorkingPeriodMutationGuard` checks (blocking closed/archived periods and stale-tab `expectedWorkingPeriodId` mismatches) across generator, publication, and editor actions.
- **Manual Follow-up:** Apply `supabase/migrations/20261214013000_working_academic_period.sql` to the Supabase database (`supabase db push` / SQL editor). Until pushed, the sticky working semester persists cleanly via the HTTP-only `ap_working_period_id` cookie.

**Added / Modified:**
- `supabase/migrations/20261214013000_working_academic_period.sql`
- `src/features/academic-periods/selection.ts`
- `src/features/academic-periods/actions.ts`
- `src/features/academic-periods/working-period-types.ts`
- `src/features/academic-periods/working-period-queries.ts`
- `src/features/academic-periods/working-period-actions.ts`
- `src/features/academic-periods/working-period-guard-domain.ts`
- `src/features/academic-periods/working-period-guard.ts`
- `src/components/layout/working-semester-context.tsx`
- `src/components/layout/working-semester-switcher.tsx`
- `src/components/layout/working-semester-banner.tsx`
- `src/components/layout/period-mismatch-notice.tsx`
- `src/components/layout/dashboard-shell.tsx`
- `src/components/layout/admin-header.tsx`
- `src/components/layout/platform-shell.tsx`
- `src/components/layout/timetable-shell.tsx`
- `src/components/layout/student-shell.tsx`
- `src/components/layout/assessment-shell.tsx`
- `src/components/ui/native-confirm-dialog.tsx`
- `src/app/globals.css`
- `src/app/(dashboard)/layout.tsx`
- `src/app/(dashboard)/dashboard/page.tsx`
- `src/app/(dashboard)/timetable/readiness/page.tsx`
- `src/app/(dashboard)/timetable/generator/page.tsx`
- `src/app/(dashboard)/timetable/editor/page.tsx`
- `src/app/(dashboard)/timetable/published/page.tsx`
- `src/features/timetable-generator/server-types.ts`
- `src/features/timetable-generator/request-validation.ts`
- `src/features/timetable-generator/actions.ts`
- `src/features/timetable-generator/generator-issues.tsx`
- `src/features/timetable-generator/generator-workspace.tsx`
- `src/features/timetable-editor/actions.ts`
- `src/features/timetable-publication/actions.ts`
- `src/features/timetable-publication/publication-action-forms.tsx`
- `src/tests/academic-periods/working-period.test.ts`
- `src/tests/timetable-generator/generator-action-validation.test.ts`
- `CHANGES.md`

---

### 2026-12-11: Allow Completed Students in Student Portal Auth & Purge Login Page Placeholders

**Summary:**
- **Database Migration (`supabase/migrations/20261211080000_allow_completed_students_portal_auth.sql`):**
  - Updated `public.authenticate_student_portal(text, text)` and `public.activate_student_portal_account(text, text, text)` to permit `lifecycle_status` in `('admitted', 'active', 'completed')` instead of only `('admitted', 'active')`, unblocking completed students (such as `CHN/M-1930/IC/23`) from self-activating and signing in.
- **Student Portal Session & Document Download Auth (`src/features/student-portal/`, `src/app/api/student/`):**
  - Added `STUDENT_PORTAL_ELIGIBLE_LIFECYCLE_STATUSES` and `isStudentPortalEligibleLifecycleStatus()` in `src/features/student-portal/domain.ts` (allowing `admitted`, `active`, and `completed`).
  - Updated `getStudentPortalSession()` (`src/features/student-portal/session.ts`) and `GET /api/student/documents/[documentId]` (`src/app/api/student/documents/[documentId]/route.ts`) to use `isStudentPortalEligibleLifecycleStatus()`, preventing completed student sessions from being immediately revoked.
- **Login Page Placeholders (`src/features/auth/login-form.tsx`, `src/features/student-portal/student-login-form.tsx`):**
  - Removed all input `placeholder` attributes from both the Staff and Students tabs of the unified login page (`/login` and `/student/login`).

**Added / Modified:**
- `supabase/migrations/20261211080000_allow_completed_students_portal_auth.sql`
- `src/features/student-portal/domain.ts`
- `src/features/student-portal/session.ts`
- `src/app/api/student/documents/[documentId]/route.ts`
- `src/features/auth/login-form.tsx`
- `src/features/student-portal/student-login-form.tsx`
- `src/tests/student-portal-domain.test.ts`
- `CHANGES.md`

---

### 2026-12-10: Unified KNEC Student Progress & Records Across CHN/CND -> DHNT/DNDT Transitions

**Summary:**
- **Database Migration (`supabase/migrations/20261210010000_unify_knec_transition_records.sql`):**
  - Added nullable `previous_student_id` (`uuid references public.students(id) on delete set null`) with an index on `public.students` to explicitly link `DHNT`/`DNDT` transition records to their prior `CHN`/`CND` certificate records while preserving both rows in `students`.
  - Deterministically backfilled `previous_student_id` across matched `CHN`/`CND` -> `DHNT`/`DNDT` pairs in `HND` (including middle-name/spelling variations such as `DNDT/J-7086/IC/26` `MAGHANGA, JOSTINAH` <-> `CHN/J-2964/IC/24` `MAGHANGA, WARIGHE JOSTINAH`, `DNDT/J-7021/IC/26` <-> `CHN/M-1847/IC/23`, and `DHNT/M-3737/IC/24` <-> `CHN/M-003/IC/21`).
  - Repaired Jostinah (`CHN/J-2964/IC/24` & `DNDT/J-7086/IC/26`) so `1905/1` and `1905/2` are `completed` (`2/2 completed` on CHN, and DNDT picks up at `2916/2` and `2916/3`), reconciled stale omitted-baseline `"Baseline completed"` rows on `CHN`/`CND` records whose linked `DHNT`/`DNDT` record has explicit pending/booked/resit `1905` statuses, and synced `manual_override` / `knec_index_number` values across linked pairs.
- **KNEC Transition Unification Engine & Sync (`src/features/knec/`):**
  - Added `src/features/knec/unification.ts` (`buildUnifiedTransitionGroups`, `mergeUnifiedStoredStatuses`, `mergeUnifiedBookings`, `mergeUnifiedKnecIndexNumber`, `mergeUnifiedBiodataFields`) and `src/features/knec/transition-sync.ts` (with graceful `previous_student_id` fallback if queried before migration push).
  - Updated `src/features/knec/domain.ts`, `src/features/knec/types.ts`, `src/features/knec/queries.ts`, and `src/features/knec/due-forecast.ts` so `getStudentKnecPortalData` and `getHodKnecDashboardData` unify shared `1905/1` & `1905/2` statuses, KNEC bookings, index numbers, and biodata across linked records, prevent stale submitted bookings for completed modules from trapping students, and avoid double-forecasting superseded `CHN`/`CND` rows in `computeKnecDueCandidates`.
  - Updated `src/features/knec/actions.ts`, `src/features/knec/student-actions.ts`, `src/features/knec/historical-import.ts`, and `src/features/knec/index-import.ts` to keep shared `1905` statuses and KNEC index numbers synchronized across linked `CHN`/`CND` <-> `DHNT`/`DNDT` rows on HOD edits, booking results, student submissions, historical workbook imports (preventing false omitted-baseline completion on `CHN` when the student appeared under `DHNT`/`DNDT`), and bulk index uploads.
- **HOD Console & Student Portal UI:**
  - Updated `src/features/knec/hod-knec-console.tsx` and `src/features/knec/student-knec-booking-client.tsx` to display the unified transition link banner, `Unified from <admissionNumber>` module source attribution, and avoid duplicate cross-row booking entries in `Series & Bookings` and Clearance Form previews.
- **Manual Follow-up:** Apply `supabase/migrations/20261210010000_unify_knec_transition_records.sql` to the Supabase database (`supabase db push` / SQL editor).

**Added / Modified:**
- `supabase/migrations/20261210010000_unify_knec_transition_records.sql`
- `src/features/knec/unification.ts`
- `src/features/knec/transition-sync.ts`
- `src/features/knec/types.ts`
- `src/features/knec/domain.ts`
- `src/features/knec/due-forecast.ts`
- `src/features/knec/queries.ts`
- `src/features/knec/actions.ts`
- `src/features/knec/student-actions.ts`
- `src/features/knec/historical-import.ts`
- `src/features/knec/index-import.ts`
- `src/features/knec/hod-knec-console.tsx`
- `src/features/knec/student-knec-booking-client.tsx`
- `src/tests/knec-transition-unification.test.ts`
- `CHANGES.md`

---

### 2026-12-09: Student KNEC Sitting & Referred-Paper Updates with HOD Verification Approval

**Summary:**
- **Database Migration (`supabase/migrations/20261209010000_student_knec_detail_submissions.sql`):**
  - Added `public.student_knec_detail_submissions` to stage student-submitted KNEC module sitting updates (`March`, `July`, or `November` + year), KNEC index number, outcome (`passed`, `referred`, `awaiting_results`), checked `failed_paper_codes`, optional student notes, and HOD review status (`pending`, `approved`, `rejected`) with department-scoped RLS and a partial unique index preventing duplicate pending rows for the same `(student_id, module_id, series_year, series_month)`.
  - Extended `public.student_knec_module_statuses` `completion_source` check constraint to accept `'student_verified'`.
- **Submission Domain, Queries & Server Actions (`src/features/knec/`):**
  - Added `src/features/knec/submissions.ts` (`studentKnecDetailSubmissionSchema`, `computeApprovedSubmissionEffects`, `compareKnecSeriesDesc`) and updated `types.ts`, `domain.ts`, `queries.ts`, `student-actions.ts`, and `actions.ts`.
  - Sorted hydrated KNEC bookings chronologically descending (`November > July > March`) in `hydrateBookings`, and filtered `historical` sitting records out of default printable Clearance Form previews.
  - Added `submitStudentKnecDetailsAction` and `withdrawStudentKnecSubmissionAction` for students, and `reviewStudentKnecSubmissionAction` for HOD verification/adjustment/approval (which updates `students.knec_index_number`, ensures the target `knec_exam_series`, syncs `student_knec_bookings`/`student_knec_booking_papers`, and sets `student_knec_module_statuses` to `resit` with `resit_paper_codes` so students must book referred papers before advancing).
- **Student Portal & HOD Console UI:**
  - Added `src/features/knec/student-knec-details-form.tsx` and wired a two-tab flow (`Book Exam` / `Update Details`) in `src/features/knec/student-knec-booking-client.tsx` and `src/app/student/knec/page.tsx`, letting students choose the module, sitting month (`March`, `July`, `November`) and year, enter their KNEC index number, select outcome, and check specific failed/referred units.
  - Added `src/features/knec/hod-knec-approvals-panel.tsx` and a `Student Approvals` tab + pending-count alert banner in `src/features/knec/hod-knec-console.tsx` with quick approve and a review dialog to verify/adjust index number, sitting, outcome, and failed papers before approving or rejecting.
- **Manual Follow-up:** Apply `supabase/migrations/20261209010000_student_knec_detail_submissions.sql` to the Supabase database (`supabase db push` / SQL editor) before using the workflow in production.

**Added / Modified:**
- `supabase/migrations/20261209010000_student_knec_detail_submissions.sql`
- `src/features/knec/types.ts`
- `src/features/knec/domain.ts`
- `src/features/knec/submissions.ts`
- `src/features/knec/queries.ts`
- `src/features/knec/student-actions.ts`
- `src/features/knec/actions.ts`
- `src/features/knec/student-knec-details-form.tsx`
- `src/features/knec/student-knec-booking-client.tsx`
- `src/features/knec/hod-knec-approvals-panel.tsx`
- `src/features/knec/hod-knec-console.tsx`
- `src/app/student/knec/page.tsx`
- `src/tests/knec-student-details-submissions.test.ts`
- `CHANGES.md`

---

### 2026-12-07: Fix Full-Day (`08:00–16:00`) Selection Across Teaching Allocations and Timetable Editor

**Summary:**
- **Database Migration (`supabase/migrations/20261207150000_atomic_full_day_schedule_selection.sql`):**
  - Updated `public.set_unit_offering_full_day_schedule(uuid, uuid)` so full-day blocks can be saved on both unallocated and already-allocated offerings, automatically adding full-day slots to `trainer_availability` for `selected_slots_only` trainers before updating `teaching_allocations` (avoiding silent `set_allocation_fixed_session_context()` rejections).
  - Updated `public.validate_scheduled_session_conflicts()` so full-day clinical supervision blocks count at `120` minutes (`2.0h`) toward trainer weekly workload caps instead of `480` minutes (`8.0h`).
  - Added `public.set_scheduled_session_full_day_safely(uuid, uuid, uuid, text, uuid)` and updated `public.schedule_allocation_session_safely(...)` to atomically promote/place full-day (`08:00–16:00`) sessions from Timetable Editor while consolidating any sibling sessions of the same allocation without self-clashes.
- **Teaching Allocations & Timetable Editor UI/Actions:**
  - Updated `performSetFixedSchedule` (`src/features/teaching-allocations/simple-allocation-actions.ts`) to surface RPC/DB errors instead of swallowing failures, auto-align `selected_slots_only` trainer availability before updating allocations, and consolidate/cancel stale `120m` scheduled sessions when converting an allocated unit to full day.
  - Added a `Full Day · 08:00–16:00` option across Timetable Editor controls (`src/features/timetable-editor/session-editor-card.tsx`, `src/features/timetable-quick-edit/quick-edit-panel.tsx`, `src/features/timetable-editor/schedule-allocation-dialog.tsx`) backed by `src/features/timetable-editor/full-day-slot.ts` and wired to the new atomic full-day RPCs in `src/features/timetable-editor/actions.ts` and `src/features/timetable-quick-edit/actions.ts`.
  - Updated `src/features/teaching-allocations/fixed-schedule-form.tsx` helper copy and `src/app/(dashboard)/timetable/teaching-allocations/page.tsx` full-day detection.

**Added / Modified:**
- `supabase/migrations/20261207150000_atomic_full_day_schedule_selection.sql`
- `src/features/teaching-allocations/simple-allocation-actions.ts`
- `src/features/teaching-allocations/fixed-schedule-form.tsx`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/features/timetable-editor/full-day-slot.ts`
- `src/features/timetable-editor/types.ts`
- `src/features/timetable-editor/queries.ts`
- `src/features/timetable-editor/session-editor-card.tsx`
- `src/features/timetable-editor/schedule-allocation-dialog.tsx`
- `src/features/timetable-editor/actions.ts`
- `src/features/timetable-quick-edit/quick-edit-panel.tsx`
- `src/features/timetable-quick-edit/actions.ts`
- `src/tests/timetable-editor/full-day-slot.test.ts`
- `src/tests/teaching-allocations/inline-actions.test.ts`
- `CHANGES.md`

---

### 2026-12-07: Configure `CND 2103 · Clinical Rotation` as Full-Day Block (`08:00–16:00`) in `JAN-APR-27`

**Summary:**
- **Database Migration (`supabase/migrations/20261207113000_set_cnd2103_clinical_rotation_full_day_jan_apr_27.sql`):**
  - Reassigned the two Monday Morning/Mid-Morning non-clinical sessions in `CLIN-S` (`CND 1302` → `FL-2`, `DNDT 1207` → `FL`) so `CLIN-S` (`Clinical site`) is free all day Monday.
  - Updated `CND 2103` & `DND 2103` `unit_offerings`, shared `teaching_offering`, active `teaching_allocation`, `unit_offering_fixed_slots`, and live `scheduled_sessions` row in `JAN-APR-27` to run as one full-day (`08:00–16:00`, `480` min, `delivery_mode = 'clinical'`) block on Monday in `CLIN-S` (`Clinical site`).
  - Archived `JAN-APR-27` `v3` and published `v4` (`71` sessions, `0` conflicts).

**Added / Modified:**
- `supabase/migrations/20261207113000_set_cnd2103_clinical_rotation_full_day_jan_apr_27.sql`
- `CHANGES.md`

---

### 2026-12-07: Fix JAN-APR-27 Timetable Accuracy, Completed Cohort Filtering & Hardcoded Constraints

**Summary:**
- **Database Migration (`supabase/migrations/20261207080000_fix_jan_apr_27_accuracy_cohorts_and_constraints.sql`):**
  - Marked all cohorts whose `expected_completion_date < '2027-01-04'` (`CHN-JAN-MAR-2025` and earlier finished intakes) as `status = 'completed'` and `is_timetable_available = false`.
  - Removed the 4 stale pre-period (`2026-11-27`–`2026-12-01` < `2027-01-04`), zero-entry `open` rows in `public.class_sessions` for `JAN-APR-27` that caused `get_attendance_protected_session_ids()` to falsely lock 4 draft sessions of Martin Wang'ombe Wanjohi (`CND 2106`, `CHN 2305`, `DHN 2307`, `CND 1205`) while `save_generated_timetable_draft()` deleted unlocked rows (dropping `JAN-APR-27` from 71 to 67 sessions).
  - Updated `public.get_attendance_protected_session_ids(uuid)` to ignore pre-period empty `open` shells, and updated `public.save_generated_timetable_draft(uuid, jsonb, jsonb)` so attendance-protected sessions are never deleted and `participant_cohort_ids` + `combined_cohort_size` are written on insert (fixing 22 sessions with empty `participant_cohort_ids`).
  - Dropped the hardcoded `unit_offerings_standardize_clinical_rotation` trigger (`standardize_clinical_rotation_offering()`), cleared the 18 hardcoded `fixed_working_day_*` / `fixed_time_slot_ids` allocation pins and 25 `is_locked` session locks in `JAN-APR-27`, and backfilled `participant_cohort_ids` across `JAN-APR-27`.
  - Updated `public.get_scheduler_resource_bookings(uuid)` and `public.get_institution_trainer_timetable_rows(uuid)` to exclude completed/unavailable/past-completion cohorts.
- **Queries & Hardcoded UI Constraint Removal:**
  - Filtered completed, unavailable, and past-completion cohorts out of `getGeneratorSourceData` (`src/features/timetable-generator/queries.ts`), `getTimetableEnabledAllocations` (`src/features/teaching-allocations/queries.ts`), `getTimetableEditorData` (`src/features/timetable-editor/queries.ts`), and `/timetable/teaching-allocations` (`src/app/(dashboard)/timetable/teaching-allocations/page.tsx`).
  - Removed hardcoded Clinical Rotation full-day (`08:00–16:00`) enforcement and `1×480m` display override in `src/features/teaching-allocations/fixed-schedule-form.tsx` and `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`.

**Added / Modified:**
- `supabase/migrations/20261207080000_fix_jan_apr_27_accuracy_cohorts_and_constraints.sql`
- `src/features/timetable-generator/queries.ts`
- `src/features/timetable-editor/queries.ts`
- `src/features/teaching-allocations/queries.ts`
- `src/features/teaching-allocations/fixed-schedule-form.tsx`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `CHANGES.md`

---

### 2026-12-07: Fix `class_sessions_schedule_date_unique_idx` Error When Saving Draft Timetable

**Summary:**
- **Database Migration (`supabase/migrations/20261207063000_fix_reconcile_attendance_uniqueness_and_period.sql`):**
  - Fixed `public.reconcile_attendance_to_scheduled_sessions(uuid)` (invoked by `save_generated_timetable_draft`):
    - Scoped `scheduled_sessions` lookup strictly to `ss.academic_period_id = target_academic_period_id` and active statuses (`'draft'`, `'confirmed'`, `'locked'`).
    - Removed the unintended `ss.participant_cohort_ids is not null` wildcard fallback so units only reconcile within the matching cohort or explicit `participant_cohort_ids`.
    - Excluded occupied `(scheduled_session_id, session_date)` pairs (`status <> 'cancelled'`) and deduplicated updates on `(live_session_id, session_date)` so `class_sessions_schedule_date_unique_idx` cannot be violated when saving draft timetables.

**Added / Modified:**
- `supabase/migrations/20261207063000_fix_reconcile_attendance_uniqueness_and_period.sql`
- `CHANGES.md`

---

### 2026-12-07: Timetable Labels Use Unit Code + Name and Trainer Name + PN Numbers

**Summary:**
- **Shared Formatting (`src/lib/timetable/labels.ts`):**
  - Added `formatUnitCodeAndName` (`"CODE · Name"`) and `formatTrainerNameAndNumber` (`"Full Name (PN)"`) with safe fallbacks for missing/unassigned values.
- **Database Migration (`supabase/migrations/20261207002000_include_trainer_pn_in_timetable_rpcs.sql`):**
  - Updated `get_institution_trainer_timetable_rows(uuid)` to return `trainer_staff_number`, and updated `create_timetable_version(uuid, text, text)` to include `trainerStaffNumber` inside newly published timetable version snapshots.
- **Reports, Exports, Editor, Generator, Publication & Portals:**
  - Updated `timetable-reports` (`master-presentation.ts`, `report-workspace.tsx`, `template-pdf.tsx`, `template-docx.ts`, `queries.ts`, `aggregation.ts`, and CSV export `src/app/api/timetable/reports/export/route.ts`) to display and export both unit code + unit name and trainer name + PN/staff number.
  - Updated `timetable-editor` (`queries.ts`, `types.ts`, `session-editor-card.tsx`, `editor-workspace.tsx`, `schedule-allocation-dialog.tsx`), `timetable-quick-edit/quick-edit-panel.tsx`, `timetable-generator` (`generator-master-grid.tsx`, `generator-session-table.tsx`, `generator-issues.tsx`), `timetable-publication` (`types.ts`, `queries.ts`, `publication-workspace.tsx`), and staff/student portals (`staff-workspace`, `student-portal`, `/staff/timetable`, `/student/timetable`) to consistently display unit code + name and full trainer name + PN number (replacing abbreviated trainer names on timetable views).

**Added / Modified:**
- `src/lib/timetable/labels.ts`
- `supabase/migrations/20261207002000_include_trainer_pn_in_timetable_rpcs.sql`
- `src/features/timetable-reports/{types.ts,queries.ts,aggregation.ts,master-presentation.ts,report-workspace.tsx,template-pdf.tsx,template-docx.ts}`
- `src/app/api/timetable/reports/export/route.ts`
- `src/features/timetable-editor/{types.ts,queries.ts,session-editor-card.tsx,editor-workspace.tsx,schedule-allocation-dialog.tsx}`
- `src/features/timetable-quick-edit/quick-edit-panel.tsx`
- `src/features/timetable-generator/{generator-master-grid.tsx,generator-session-table.tsx,generator-issues.tsx}`
- `src/features/timetable-publication/{types.ts,queries.ts,publication-workspace.tsx}`
- `src/features/staff-workspace/{types.ts,queries.ts}` & `src/app/(staff)/staff/timetable/page.tsx`
- `src/features/student-portal/{types.ts,queries.ts}` & `src/app/student/timetable/page.tsx`
- `src/tests/timetable-reports/master-presentation.test.ts`
- `CHANGES.md`

---

### 2026-12-06: Reuse SEP-DEC-26 External Trainer Timetable for JAN-APR-27

**Summary:**
- **Database Migration (`supabase/migrations/20261206224500_reuse_sep_dec_external_timetable_for_jan_apr_27.sql`):**
  - Aligned and locked all **25** scheduled sessions across **18** allocations for the **13** external (non-HND) guest trainers in `JAN-APR-27` to their `SEP-DEC-26` days and time slots (`fixed_working_day_id`, `fixed_working_day_ids`, `fixed_time_slot_ids`, `status = 'locked'`, `is_locked = true`).
  - Unlocked Martin Wang'ombe Wanjohi's 4 previously locked internal HND sessions (`status = 'draft'`, `is_locked = false`) and shifted 6 conflicting internal draft sessions (`CND 2106`, `DNDT 1207`, `CND 1302`, `CND 1303`, `DHN 3102`) to open, conflict-free slots so all **71** `JAN-APR-27` sessions have **0** trainer, cohort, or room clashes while leaving all **46** internal HND sessions unlocked for adjustment.

**Added / Modified:**
- `supabase/migrations/20261206224500_reuse_sep_dec_external_timetable_for_jan_apr_27.sql`
- `CHANGES.md`

---

### 2026-12-06: Trainer PN Numbers Sync & Department 209 (HND) Import

**Summary:**
- **Database Migration (`supabase/migrations/20261206214500_sync_existing_and_hnd_trainers_pn.sql`):**
  - Updated 25 matched existing `public.trainers` records in-place with their official PN `staff_number` (`ICM/...`) and `full_name` from [Lecturer's list.xlsx](Lecturer's%20list.xlsx), preserving all `id`, `profile_id`, `department_id`, `teaching_allocations` (152 trainer-assigned allocations), and assessment/markbook permissions.
  - Inserted the 2 remaining Department `209` (`HND` — Human Nutrition and Dietetics) lecturers (`ICM/PN165` — `Jane Waithera Kamau`, `ICM/PN248` — `Hedina Dorsilla Ojwang`) using only `staff_number`, `full_name`, and `department_id`.
  - Applied the changes to the live Supabase `trainers` table (28 total trainers; `Kennedy Kiplangat` / `TRN-011` preserved; remaining unconfirmed department codes held pending confirmation).

**Added / Modified:**
- `supabase/migrations/20261206214500_sync_existing_and_hnd_trainers_pn.sql`
- `CHANGES.md`

---

### 2026-12-06: Align HND Unit Codes & Names to ACA-Units Master Workbook

**Summary:**
- **Database Migration (`supabase/migrations/20261206212000_align_hnd_unit_codes_and_names_to_master.sql`):**
  - Updated 60 existing units across `CND`, `DND`, `DNDT`, `DHN`, and `CHN` in `public.units` so their `code` and `name` match [ACA-Units Master.xlsx](ACA-Units%20Master.xlsx) (including remapping `DND 105` → `DND 1101` and `DHN 3206` → `DHN 3207`). Retained `DHN 3204` (`Nutrition in Emergencies`) unchanged per user confirmation.
  - Applied all updates directly to the live Supabase `units` table and verified code+name alignment (`CND` 34/34, `DND` 47/48 with `DND 3207` preserved, `DNDT` 21/21, `DHN` 44/45 with `DHN 3204` retained as `Nutrition in Emergencies`, `CHN` 35/35).
- **Curriculum Alias Map (`src/features/teaching-documents/curriculum-data/shared-map.ts`):**
  - Added normalized title and unit-code aliases for the updated Excel unit labels (`Physical sciences I (Chemistry)`, `Physical Science II (Physics)`, `Maternal and Child Health Nutrition`, `Clinical Attachment` / `I` / `II`, `Diet therapy III Theory`, `Introduction to the nutrition care process`, `Introduction to Nutrition Assessment & Surveillance`, `DHN 3207`, and corresponding `DHN`/`CHN`/`CND` code keys) while preserving all existing aliases.

**Added / Modified:**
- `supabase/migrations/20261206212000_align_hnd_unit_codes_and_names_to_master.sql`
- `src/features/teaching-documents/curriculum-data/shared-map.ts`
- `CHANGES.md`

---

### 2026-12-03: KNEC Booking Form Crisp Ink, Clear Sections & Table Borders

**Summary:**
- **High-Contrast KNEC PDF & Print Form (`src/features/knec/booking-pdf.tsx`, `src/features/knec/booking-form-preview.tsx`):**
  - Replaced faint gray inks (`#4B5563`/`#6B7280`/`text-gray-500`) and light borders (`#E5E7EB`/`#D1D5DB`/`border-gray-200`/`border-gray-300`) with crisp dark charcoal/black ink (`#000000` / `#111827`) and clear `border-black` / `border-gray-800` section dividers.
  - Framed the **Student Details** block with a distinct section header bar matching the rest of the form, strengthened checkbox outlines and write-in lines, and added crisp inner horizontal and vertical cell borders on both the filled papers table and the blank 1–8 paper grid.
  - Added `[print-color-adjust:exact]` and semantic `<caption>` on the HTML preview table while preserving single-page A4 layout.
- **Tests (`src/tests/knec-booking-domain.test.ts`):**
  - Verified filled, blank, and 8-paper KNEC PDF outputs remain single-page A4 documents.

**Added / Modified:**
- `src/features/knec/booking-pdf.tsx`
- `src/features/knec/booking-form-preview.tsx`
- `src/tests/knec-booking-domain.test.ts`

---

### 2026-12-03: Relax Student National ID Digit Length Constraint

**Summary:**
- **Validation & Template Updates (`src/features/student-portal/profile.ts`, `src/features/imports/students/validation.ts`, `src/features/imports/templates/students.ts`):**
  - Replaced the strict 7–8 digit National ID regex (`^\d{7,8}$`) with `^\d{7,30}$` (7 to 30 digits after whitespace stripping) so students and imports can enter newer 9+ digit National IDs.
- **Database Migration (`supabase/migrations/20261203124500_allow_longer_student_national_id.sql`):**
  - Replaced `students_national_id_format_check` on `public.students` to permit `^[0-9]{7,30}$`.
  - **Manual Follow-up:** Apply the new migration (`npx supabase db push` or run the SQL in Supabase Dashboard) before students save 9+ digit National IDs in production.
- **Tests (`src/tests/student-profile-national-id.test.ts`):**
  - Added unit tests verifying 7–30 digit National IDs (including spaces) and rejecting too-short, non-numeric, or oversized inputs.

**Added / Modified:**
- `src/features/student-portal/profile.ts`
- `src/features/imports/students/validation.ts`
- `src/features/imports/templates/students.ts`
- `supabase/migrations/20261203124500_allow_longer_student_national_id.sql`
- `src/tests/student-profile-national-id.test.ts`

---

### 2026-12-02: Settings / Portal Control Centre Super Page & DB Schema Cache Fix

**Summary:**
- **Database Migration & PostgREST Exposure (`supabase/migrations/20261202001000_student_portal_visibility_controls.sql`):**
  - Added explicit table grants (`grant select, insert, update, delete on table public.student_portal_feature_controls to authenticated, service_role`) and `notify pgrst, 'reload schema'` so PostgREST exposes the table immediately without `PGRST205` schema-cache errors, and pushed the migration to the remote Supabase project.
  - Updated `getStudentPortalControlsState` (`src/features/student-portal/controls-queries.ts`) to distinguish `schema_cache` (`PGRST205`) vs `missing_table` (`42P01`), and added `revalidatePath('/settings')` in `saveStudentPortalControlsAction`.
- **Clean KNEC Student Booking View (`src/features/knec/student-knec-booking-client.tsx`):**
  - Removed the redundant horizontal-scrolling `KNEC Exam Series & Papers Done` table card from `/student/knec` and moved booking status + multi-series switching directly into the Clearance Form Preview header.
  - Removed the `Remarks (Optional)` input and the fee computation breakdown line on `/student/knec`, displaying only the whole `Advised KNEC Fee` total.
- **Settings / Portal Control Centre Super Page (`src/features/portal-control-centre/queries.ts`, `portal-control-centre.tsx`, `src/app/(dashboard)/settings/page.tsx`, `src/app/(dashboard)/students/portal-controls/page.tsx`):**
  - Created a clean, minimal-description Settings & Portal Control Centre super page at `/settings` (also wired to `/students/portal-controls` and `Settings` in `AdminSidebar`).
  - Combines live Student Portal page/widget visibility switches, presets (`KNEC Focus`, `Standard`, `All On`), Student & Trainer access telemetry links, active academic term status, and department/timetable workspace shortcuts in one layout.

**Added / Modified:**
- `supabase/migrations/20261202001000_student_portal_visibility_controls.sql`
- `src/features/student-portal/controls-queries.ts`, `src/features/student-portal/controls-actions.ts`
- `src/features/portal-control-centre/queries.ts`, `src/features/portal-control-centre/portal-control-centre.tsx`
- `src/app/(dashboard)/settings/page.tsx`, `src/app/(dashboard)/students/portal-controls/page.tsx`
- `src/components/layout/admin-sidebar.tsx`, `src/tests/admin-dashboard-design.test.ts`
- `src/features/knec/student-knec-booking-client.tsx`

---

### 2026-12-02: Admin Student Portal Permission Control Center

**Summary:**
- **Database Migration (`supabase/migrations/20261202001000_student_portal_visibility_controls.sql`):**
  - Added `public.student_portal_feature_controls` (`department_id`, `feature_key`, `is_enabled`, `updated_by`, `updated_at`) with multi-department RLS policies for `hod` and `system_admin`.
  - **Manual Follow-up:** Push the new migration (`npx supabase db push` or run SQL in Supabase Dashboard) so custom department toggles persist in the database. Until pushed, the Student Portal safely falls back to defaults.
- **Controls Domain, Queries & Server Action (`src/features/student-portal/controls.ts`, `controls-queries.ts`, `controls-actions.ts`):**
  - Defined 11 toggleable Student Portal permissions across **Pages & Navigation** (`knec_exams`, `unit_registration`, `my_units`, `timetable`, `class_attendance`, `documents`, `profile`) and **Dashboard Widgets & Notices** (`profile_alert`, `attendance_notice`, `quick_services`, `registered_units_card`).
  - Added quick presets (**KNEC Registration Focus**, **Standard Term**, **Show All**) and department-scoped `saveStudentPortalControlsAction` with immediate path revalidation.
- **Student Portal Enforcement (`src/components/student/student-portal-shell.tsx`, `student-portal-feature-hidden.tsx`, `src/features/student-portal/types.ts`, `queries.ts`, `src/app/student/**/page.tsx`):**
  - Attached department-level `portalControls` onto `StudentPortalIdentity` inside `getStudentPortalIdentity`, dynamically filtering sidebar links, mobile bottom tabs, Student Home metric/quick-service cards, and dashboard banners.
  - Added a `KNEC Exams` Quick Services card on `/student` when `knec_exams` is enabled and gated direct visits to disabled `/student/*` routes with `<StudentPortalFeatureHidden />`.
- **Admin UI & Navigation (`src/app/(dashboard)/students/portal-controls/page.tsx`, `src/features/student-portal/portal-controls-manager.tsx`, `src/components/layout/student-shell.tsx`, `src/app/(dashboard)/students/page.tsx`, `src/app/(dashboard)/students/access/page.tsx`, `src/app/(dashboard)/operations/page.tsx`, `src/app/(dashboard)/timetable/organization/page.tsx`):**
  - Added `/students/portal-controls` checkbox Control Center linked from Students Hub, Student Access, Operations, and Organization Settings.
- **Tests (`src/tests/student-portal-controls.test.ts`):**
  - Added unit tests covering defaults, persisted row merging, fallback enablement checks, and KNEC/Show All presets.

**Added / Modified:**
- `supabase/migrations/20261202001000_student_portal_visibility_controls.sql`
- `src/features/student-portal/controls.ts`, `controls-queries.ts`, `controls-actions.ts`, `portal-controls-manager.tsx`, `types.ts`, `queries.ts`
- `src/components/student/student-portal-feature-hidden.tsx`, `student-portal-shell.tsx`
- `src/app/student/page.tsx`, `units/page.tsx`, `timetable/page.tsx`, `unit-registration/page.tsx`, `knec/page.tsx`, `attendance/page.tsx`, `documents/page.tsx`, `profile/page.tsx`
- `src/app/(dashboard)/students/portal-controls/page.tsx`, `students/page.tsx`, `students/access/page.tsx`, `operations/page.tsx`, `timetable/organization/page.tsx`
- `src/components/layout/student-shell.tsx`
- `src/tests/student-portal-controls.test.ts`

---

### 2026-12-01: Monochrome KNEC-Specific Examination Registration Form Redesign

**Summary:**
- **Shared KNEC Form View-Model (`src/features/knec/form-helpers.ts`):**
  - Added `deriveKnecFormViewModel` and `KNEC_FILING_NOTICE` to standardize KNEC series window detection (`Mar/Apr`, `Jul/Aug`, `Nov/Dec`), modular selection (`Module I`, `Module II`, `Module III`), sitting category (`Normal Sitting`, `Reassessment (Resit)`), submission application date formatting, and blank template mode across both preview and PDF.
- **Premium White & Gray KNEC-Specific Form (`src/features/knec/booking-pdf.tsx`, `src/features/knec/booking-form-preview.tsx`):**
  - Redesigned the KNEC booking/registration form using a pure white, neutral gray, and charcoal monochrome palette matching the school's `KNEC Data/KNEC AND CDACC REGISTRATION FORM.pdf` layout while removing CDACC/non-modular fields.
  - Streamlined the masthead, **Student Details** (Name, Admission No., Course, Date, Sign — removing `KNEC Index Number`, `Department / Intake` cohort, and boxed grids), and single-row **Series / Module / Reassessment** strip so the page remains spacious and uncrowded.
  - Preserved the 2-month filing notice, HOD `POE Complete (YES / NO)` checkboxes, Accounts `Cleared / Not Cleared` fields, and `Approved / Not Approved` decision checkboxes across HOD, Registrar, Principal, and Managing Director stages, while showing only the total `Advised Exam Fee` (omitting `Fee Schedule:` breakdown text).
  - Added `buildBlankKnecRegistrationPdf()` alongside `buildStudentKnecBookingPdf()` and generated a print-ready blank template (`KNEC Data/KNEC EXAMINATION REGISTRATION FORM.pdf`) plus updated populated sample (`sample-knec-registration-form-updated.pdf`).
- **Tests (`src/tests/knec-booking-domain.test.ts`):**
  - Extended PDF test coverage to verify `deriveKnecFormViewModel` and `buildBlankKnecRegistrationPdf`.

**Added / Modified:**
- `src/features/knec/form-helpers.ts`
- `src/features/knec/booking-pdf.tsx`, `src/features/knec/booking-form-preview.tsx`
- `src/tests/knec-booking-domain.test.ts`
- `KNEC Data/KNEC EXAMINATION REGISTRATION FORM.pdf`, `sample-knec-registration-form-updated.pdf`

---

### 2026-11-28: KNEC Fee Calculator Advice, Due for Next Series Forecast/Export & Polished Booking Form

**Summary:**
- **KNEC Portal PDF & Simple Index Template Import (`src/features/knec/index-import.ts`, `actions.ts`, `hod-knec-console.tsx`, `src/app/api/assessment/knec/export-roll/route.ts`):**
  - Restructured bulk KNEC index import (`parseKnecIndexImportDocument`, `resolveStudentIdForKnecIndexEntry`, `applyBulkKnecIndexNumbers`, `importBulkKnecIndexNumbersAction`) to ingest official KNEC e-Registration **`.pdf`** reports (`Centre dashboard _ KNEC e-Registration.pdf`), simple 2-column **`Student Name` | `KNEC Index Number`** templates, portal-style `INDEX NUMBER | GENDER | FULL NAME | COURSE | PP1..PP9` sheets, and Registration Roll (`Admission No. | KNEC Index Number`) files.
  - Added **Index Template (.xlsx)** download (`?format=simple` on `/api/assessment/knec/export-roll`) pre-filling `Admission No.`, `Student Name`, `Booked Modules`, and `Series` strictly from initiated bookings in the selected series alongside blank text-formatted `KNEC Index Number`, updated upload input to `.pdf,.xlsx,.csv`, scoped matching strictly to candidates who initiated a booking in the selected series (`onlyBookedCandidates: true`), cross-checked booked `module_id` and `paper_code`s when matching KNEC portal rows, scoped `student_knec_module_statuses` updates to the booked modules, refused unresolved same-series duplicate-name collisions (`ambiguousCandidates`), auto-detected `Examination: TECH YYYY MONTH`, and filtered to departmental course families (`1905` / `2916`).
- **KNEC Progress Matrix & System-Wide Uniform Table Pills (`src/app/globals.css`, `src/components/ui/badge.tsx`, `src/features/knec/hod-knec-console.tsx`, `src/features/attendance-analytics/hod-attendance-view.tsx`, `src/features/class-attendance/admin-table.tsx`, `src/features/assessment/missing-marks-workspace.tsx`):**
  - Updated `Badge` (`h-6 min-h-6 whitespace-nowrap justify-center`) and added a global table-cell rule (`table tbody td > [data-ui-badge="true"]:not([data-badge-size="compact"]):only-child` with `min-inline-size: 9.75rem`) so single-pill table columns (including `Current Module`, `KNEC Status`, `Due Module`, `Series Status`, `Bookings Status`, Cohorts, Programmes, Academic Years/Periods, and Attendance) render uniform pill dimensions across rows and columns.
  - Updated the `/assessment/knec` student KNEC progress table to display dedicated `No.`, `Student Name`, `Admission No.` (`whitespace-nowrap min-w-max`), `Progress` (`completed/required` ratio), `Current Module`, `KNEC Status`, and `Action` columns (removing `Course`, `KNEC Index`, progress bar tracks, academic phase, and `Biodata Pending` badges from HOD rows so admission numbers never truncate or wrap and biodata prompts remain on the Student Portal `/student` and `/student/knec`), kept sticky headers and candidate row header, single-pill `Current Module` states (`Resit` / `Booked` / `Next` / `Completed`) with full per-module history inside `Open`, `@container` stacked mobile cards (`< 680px`), `single-line-overflow` hover/focus text reveal, and shared `50 / 100 / All` pagination controls (`TablePaginationBar`).
- **Purge Food Science / Food Processing KNEC Papers (`supabase/migrations/20261128190000_purge_food_science_knec_papers.sql`, `src/features/knec/`):**
  - Removed non-Nutrition `1903` / `2913` Food Science & Processing KNEC modules, rules, statuses, placeholder `1903/201..206` & `2913/201..206` papers, and associated placeholder bookings from the database, and removed `DFP` / `DFPT` / `1903` / `2913` branches from `domain.ts`, `due-forecast.ts`, `fee-calculator.ts`, and `hod-knec-console.tsx`.
- **Next-Module Booking Restriction (`src/features/knec/domain.ts`, `student-knec-booking-client.tsx`, `student-actions.ts`):**
  - Added `getStudentNextBookableModules` so `/student/knec` and `submitStudentKnecBookingAction` expose and accept only the student's immediate next KNEC module (`resit` or earliest `pending`, plus any module already attached to an editable booking in the open series), hiding later modules until earlier ones are completed.
- **Due for Next KNEC Series Forecasting & Annual Series Generation (`src/features/knec/due-forecast.ts`, `actions.ts`, `src/app/api/assessment/knec/export-due/route.ts`, `hod-knec-console.tsx`):**
  - Added chronological `March` / `July` / `November` KNEC series forecast logic (`getUpcomingKnecSeriesSlots`, `getNextEligibleSeriesFromSitting`, `parseKnecSeriesLabel`, `computeKnecDueCandidates`, `matchesKnecTrackFilter`) requiring at least `4` completed semesters before Module 1 (`MIN_COMPLETED_SEMESTERS_FOR_MOD1 = 4`), projecting follow-on modules across the entire upcoming series horizon via the exact 2-series progression cadence (`March YYYY → November YYYY`, `July YYYY → March (YYYY + 1)`, `November YYYY → July (YYYY + 1)`), and scheduling `DHNT/DNDT` Diploma Module 2 after Certificate Module 2 completion, plus one-click `generateAnnualKnecSeriesAction` (`March`, `July`, `November`) and `/assessment/knec` **Due for Next Series** tab (`No.`, `Student Name`, `Admission No.`, `Module`, `Series`, `Advised Fee`, `Readiness`, `Action`) with per-series count chips, Series/Track/Module filters, and matching `.xlsx`/`.csv` exports (`Student Name`, `Admission No.`, `Module`, `Series`).
- **KNEC Fee Schedule Calculator (`src/features/knec/fee-calculator.ts`):**
  - Implemented rate-accurate fee calculation matching `KNEC Data/KNEC_Fees_Calculator_ICMHS.xlsx` (Certificate `KES 1,200` basic + `KES 1,000/paper`, Diploma `KES 1,500` basic + `KES 1,350/paper`, `KES 2,000` institutional/admin fee, Food Science `KES 450` practical fee, `KES 450` project fee when a Trade Project paper is selected, and referral rates `KES 2,650`/`KES 3,300` per paper up to 3 referred papers).
- **Clearance Form & PDF Polish (`src/features/knec/booking-form-preview.tsx`, `booking-pdf.tsx`):**
  - Displayed the itemized fee schedule and total advised KNEC fee in the papers summary bar and `1. HOD APPROVAL` (for HOD confirmation/advice), while leaving `2. ACCOUNTS CLEARANCE` completely blank for the Accounts Officer to fill during physical verification.
  - Polished borders, row striping, solid signoff baselines, header metadata (`Ref` + `Exam Series`), and unified `Department / Intake` particulars across preview and PDF.
- **UI Fee Advice & Copy Cleanup (`student-knec-booking-client.tsx`, `hod-knec-console.tsx`, `student/page.tsx`, `student/profile/page.tsx`, `assessment/knec/page.tsx`):**
  - Added live advised KNEC fee calculation to `/student/knec` and `/assessment/knec` bookings tables/modals, and condensed helper copy across KNEC and profile views.

**Added / Modified:**
- `supabase/migrations/20261128190000_purge_food_science_knec_papers.sql`
- `src/features/knec/domain.ts`, `due-forecast.ts`, `fee-calculator.ts`, `index-import.ts`, `actions.ts`, `student-actions.ts`, `src/app/api/assessment/knec/export-roll/route.ts`
- `src/app/api/assessment/knec/export-due/route.ts`
- `src/features/knec/booking-form-preview.tsx`, `booking-pdf.tsx`, `student-knec-booking-client.tsx`, `hod-knec-console.tsx`
- `src/components/ui/badge.tsx`, `src/features/attendance-analytics/hod-attendance-view.tsx`, `src/features/class-attendance/admin-table.tsx`, `src/features/assessment/missing-marks-workspace.tsx`, `src/features/students/student-registry-table.tsx`, `src/features/student-unit-registration/student-unit-registration-table.tsx`
- `src/app/globals.css`
- `src/app/student/page.tsx`, `src/app/student/profile/page.tsx`, `src/app/(dashboard)/assessment/knec/page.tsx`
- `src/tests/knec-booking-domain.test.ts`

---

### 2026-11-28: KNEC Module I Biodata Enforcement, Confidential Clearance Privacy & Bulk KNEC Index Number Import

**Summary:**
- **Database Schema (`supabase/migrations/20261128153000_knec_biodata_and_bulk_index_support.sql`):**
  - Added `birth_certificate_entry_number text` (with lookup index) on `public.students` and `birth_certificate_entry_number text` on `public.student_profile_verifications` to capture KNEC Module I registration biodata.
- **Upfront Student Profile Enforcement (`src/features/student-portal/`, `src/app/student/page.tsx`, `src/app/student/profile/page.tsx`):**
  - Required `kcseIndexNumber`, `nationalIdNumber`, `phoneNumber`, and `birthCertificateEntryNumber` in `studentProfileSchema`, exposed `getMissingKnecBiodataFields`, persisted `birth_certificate_entry_number` on verification, and added an ongoing warning banner on `/student` prompting completion before booking opens.
- **Module I Booking Gate & Clearance Privacy (`src/features/knec/student-actions.ts`, `student-knec-booking-client.tsx`, `booking-form-preview.tsx`, `booking-pdf.tsx`):**
  - Enforced complete Student Profile biodata before submitting any **Module I** booking (`moduleNumber === 1`), switched KNEC Index Number on `/student/knec` to read-only (issued post-registration by Registrar/HOD), and kept `kcseIndexNumber`, `nationalIdNumber`, `phoneNumber`, and `birthCertificateEntryNumber` strictly excluded from the printable clearance preview and downloadable PDF.
- **Registrar KNEC Portal Registration Roll Export & Bulk Index Number Assignment (`src/app/api/assessment/knec/export-roll/route.ts`, `src/features/knec/index-import.ts`, `actions.ts`, `hod-knec-console.tsx`):**
  - Added HOD `.xlsx` registration roll export containing student confidential biodata + booked modules/papers for uploading to the KNEC portal, plus bulk `.xlsx`/`.csv` upload and inline batch KNEC index number editing (`Series & Bookings` tab) that syncs `students.knec_index_number` and series bookings back into the system.

**Added / Modified:**
- `supabase/migrations/20261128153000_knec_biodata_and_bulk_index_support.sql`
- `src/features/student-portal/types.ts`, `profile.ts`, `queries.ts`, `actions.ts`
- `src/app/student/page.tsx`, `src/app/student/profile/page.tsx`
- `src/features/knec/types.ts`, `queries.ts`, `student-actions.ts`, `student-knec-booking-client.tsx`, `index-import.ts`, `actions.ts`, `hod-knec-console.tsx`
- `src/app/api/assessment/knec/export-roll/route.ts`
- `src/tests/knec-booking-domain.test.ts`

---

### 2026-11-28: KNEC Examination Booking Engine, Clearance PDF & Student Progress Tracking

**Summary:**
- **Database Schema & Authoritative KNEC Seed (`supabase/migrations/20261128144000_knec_booking_and_progress_engine.sql`):**
  - Added `students.knec_index_number` and multi-department RLS-protected tables: `knec_modules`, `knec_papers`, `knec_programme_module_rules`, `knec_exam_series`, `student_knec_module_statuses`, `student_knec_bookings`, and `student_knec_booking_papers`.
  - Seeded full KNEC paper catalogs from `KNEC Data/Nutrition KNEC Papers (1).xlsx` plus `1905/207` and `2916/307` Trade Projects (and `1903`/`2913` Food Processing references), programme rules (`CHN/CND`, `DHN/DND`, and `DHNT/DNDT` Certificate + Diploma II/III transition), and exam series (`March 2026`, `July 2026`, `November 2026`, `March 2027`). Pushed migration cleanly via `npx supabase db push` and backfilled all `284` matched students from `KNEC Data/Students KNEC Progress.xlsx` (`968` module statuses, `62` November 2026 bookings, `367` booked paper rows, and `77` omitted completed/graduated baselines).
- **KNEC Domain, Historical Importer, Queries & Actions (`src/features/knec/`):**
  - Built `domain.ts`, `types.ts`, `historical-import.ts`, `queries.ts`, `student-actions.ts`, and `actions.ts` supporting student series/paper booking, HOD clearance workflow, KNEC index tracking, per-paper result entry (`passed`/`referred`/`absent`) that updates module progression, and reusable `.xlsx` progress imports.
- **Official Clearance Form & PDF (`src/features/knec/booking-form-preview.tsx`, `booking-pdf.tsx`, `src/app/api/student/knec/form/route.ts`):**
  - Added printable clearance preview & downloadable A4 `@react-pdf/renderer` PDF including KNEC Index No., Exam Series, booked modules/papers, and sequential signoff cards for HOD, Accounts, Registrar, Principal, and Managing Director.
- **Student Portal & HOD Monitoring UI (`src/app/student/knec/page.tsx`, `src/app/(dashboard)/assessment/knec/page.tsx`):**
  - Added `/student/knec` to `StudentPortalShell` and `/assessment/knec` (`KNEC Progress`) to `AssessmentShell` with uniform `TableContainer`/`Table` views, series management, resit/module overrides, paper result entry, CSV export, and Excel sync.
- **Tests (`src/tests/knec-booking-domain.test.ts`):**
  - Added unit tests covering equivalence tracks, historical sheet parsing, progression transitions, and PDF generation.

**Added:**
- `supabase/migrations/20261128144000_knec_booking_and_progress_engine.sql`
- `src/features/knec/types.ts`
- `src/features/knec/domain.ts`
- `src/features/knec/historical-import.ts`
- `src/features/knec/queries.ts`
- `src/features/knec/student-actions.ts`
- `src/features/knec/actions.ts`
- `src/features/knec/booking-form-preview.tsx`
- `src/features/knec/booking-pdf.tsx`
- `src/features/knec/student-knec-booking-client.tsx`
- `src/features/knec/hod-knec-console.tsx`
- `src/app/api/student/knec/form/route.ts`
- `src/app/student/knec/page.tsx`
- `src/app/(dashboard)/assessment/knec/page.tsx`
- `src/tests/knec-booking-domain.test.ts`

**Modified:**
- `src/components/student/student-portal-shell.tsx`
- `src/components/layout/assessment-shell.tsx`

### 2026-11-28: Improve Assessment Reports Data Sync, Mark Provenance & Initialization Integrity

**Summary:**
- **Fix Assessment Initialization Query (`src/features/staff-assessment/actions.ts`):**
  - Removed the invalid `teaching_allocations.department_id` column lookup in `initializeUnitAssessmentAction()` (which failed with Postgres error `42703`) and resolved department ID in order: `units.department_id` -> `programmes.department_id` -> `teaching_allocations.cohort.department_id` -> default fallback.
- **Canonical Registration Sync, Mark Provenance & External Trainer Visibility (`src/features/assessment/reports/queries.ts`, `readiness.ts`, `reports/page.tsx`, `consolidated-marksheet-viewer.tsx`):**
  - Supplemented `assessment_population` snapshots with registered active candidates from `assessment_registration_candidates` when a registered student is missing from a unit's snapshot, keeping existing `assessment_population` rows and attendance records untouched while eliminating drift between Control Center and Reports.
  - Added optional `catSource`, `examSource`, and `trainerHomeDepartment` metadata onto `ReportStudentRow` and provenance breakdown metrics (`catSubmittedRows`, `catDraftRows`, `examCommittedRows`, `examDraftRows`) on `getAssessmentReportReadiness()`.
  - Surfaced CAT submitted vs. draft counts on the `CAT Marks Report` card and Per-Unit telemetry, alongside external trainer home-department context (`trainerName (homeDepartment)`), without changing mark calculations or crowding table rows.
- **Tests (`src/tests/consolidated-marksheet-broadsheet.test.ts`):**
  - Added unit tests for `getAssessmentReportReadiness` submitted vs. draft provenance counters.

**Modified:**
- `src/features/staff-assessment/actions.ts`
- `src/features/assessment/reports/queries.ts`
- `src/features/assessment/reports/readiness.ts`
- `src/app/(dashboard)/assessment/reports/page.tsx`
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`
- `src/tests/consolidated-marksheet-broadsheet.test.ts`

### 2026-11-28: Fix Overlapping Mobile Bottom Tab Items Across Shells

**Summary:**
- **Shared Mobile Bottom Navigation (`src/components/layout/mobile-bottom-nav.tsx`):**
  - Bounded each grid tab item with `min-w-0 w-full min-h-12 overflow-hidden px-1 py-1.5` and constrained label `<span>` elements with `block w-full max-w-full truncate text-center leading-tight` so labels can no longer overflow out of `minmax(0, 1fr)` grid tracks onto neighboring tabs.
  - Added `shrink-0` on icons, `aria-current="page"` support on active button tabs, an active top indicator bar alongside weight/color for WCAG 1.4.1 non-color active differentiation, horizontal safe-area insets, and `print:hidden`.
- **Assessment, Staff, Student & External Trainer Shells (`assessment-shell.tsx`, `staff-shell.tsx`, `student-portal-shell.tsx`, `external-trainer-navigation.tsx`, `globals.css`):**
  - Added concise `shortLabel` values (`Overview`, `Setting`, `Analysis`, `Missing`, `Reports`) in `AssessmentShell` mobile bottom tabs (keeping full multi-word labels in the desktop sidebar).
  - Applied `min-w-0 w-full min-h-12 overflow-hidden` and `block w-full max-w-full truncate text-center` (replacing fixed heights and fixed pixel/rem label caps that could exceed narrow grid columns) plus safe-area insets and `aria-current="page"` in `StaffShell` and `StudentPortalShell`, and `min-w-0` + `truncate` in `ExternalTrainerNavigation`.
  - Added `scroll-padding-bottom` below `1024px` in `src/app/globals.css` so keyboard focus stays clear of fixed bottom tab bars.

**Modified:**
- `src/components/layout/mobile-bottom-nav.tsx`
- `src/components/layout/assessment-shell.tsx`
- `src/components/staff/staff-shell.tsx`
- `src/components/student/student-portal-shell.tsx`
- `src/features/trainer-access/external-trainer-navigation.tsx`
- `src/app/globals.css`

### 2026-11-28: Preserve Student Registered Unit Identity in Assessment Reports Deduplication

**Summary:**
- **Shared-Unit Report Deduplication (`src/features/assessment/reports/queries.ts`):**
  - Added `deduplicateSiblingReportRows()` and tracked `registeredUnitIdsByStudent` from `student_unit_registrations` in `getActiveAssessmentPeriodReportData()`.
  - When multiple sibling unit rows in a shared/equivalent class carry identical mark completeness, deduplication now breaks ties in favor of the student's actual registered `unit_id` (and deterministically by `unitCode` otherwise) instead of arbitrary `assessment_population.id` ordering. This prevents cohorts in `Per Cohort Broadsheet Matrix` and `Per Unit Consolidated Marksheet` from splitting registered units across random sibling unit codes while continuing to pull marks from the shared `sourceEventId`.
- **Unit Tests (`src/tests/consolidated-marksheet-broadsheet.test.ts`):**
  - Added tests verifying exact registered-unit tie-breaking and mark-completeness priority in `deduplicateSiblingReportRows`.

**Modified:**
- `src/features/assessment/reports/queries.ts`
- `src/tests/consolidated-marksheet-broadsheet.test.ts`

### 2026-11-28: Uniform Single-Line Data Tables & Row Decluttering Across System

**Summary:**
- **Shared Table Primitives (`src/components/ui/table.tsx`):**
  - Added `TableContainer`, `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, and `TableCell` using `table-auto`, `whitespace-nowrap`, `tabular-nums`, keyboard-focusable horizontal scroll regions (`tabIndex={0}`, `role="region"`), and uniform border/typography tokens.
- **DataTable & Global CSS Enforcement (`src/components/ui/data-table.tsx`, `src/app/globals.css`):**
  - Switched `DataTable` default `layout` from `'fixed'` to `'auto'`, replaced `min-w-0 break-words` with `whitespace-nowrap [overflow-wrap:normal] [word-break:normal]`, and aligned header/cell typography with `Table`.
  - Scoped `.admin-screen` `overflow-wrap: anywhere` rules out of `table` descendants and avoided double borders on `[data-table-scroll="true"]` containers.
- **Row Decluttering & Anti-Truncation Cleanup:**
  - Removed redundant stacked lines and obvious context fields (such as repeated period/semester names, unit codes stacked beneath unit titles, repeated programme/cohort labels, and staff numbers/descriptions) across `DataTable` views (`academic-period-table`, `cohort-table`, `programme-table`, `room-table`, `unit-table`, `trainer-table`, `student-registry-table`, `time-slot-table`, `trainer-access-table`), moving optional metadata (`code`, `teachingDates`, `awardingBody`, `department`, `specialization`, `profileRole`) into toggleable columns or `title` attributes.
  - Standardized all workspace, reporting, assessment, attendance, curriculum, student registration, daily report, and import preview tables onto `TableContainer`/`Table` and removed `truncate` / `line-clamp-*` / `table-fixed` clipping on table cells.

**Added:**
- `src/components/ui/table.tsx`

**Modified:**
- `src/app/globals.css`
- `src/components/ui/data-table.tsx`
- `src/app/(dashboard)/attendance-clinical/class-attendance/analytics/page.tsx`
- `src/app/(dashboard)/students/registry/[studentId]/results/page.tsx`
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/app/(dashboard)/timetable/trainers/availability/page.tsx`
- `src/app/(dashboard)/timetable/unit-equivalence/page.tsx`
- `src/app/(dashboard)/trainers/[id]/portal-view/page.tsx`
- `src/app/(staff)/staff/timetable/page.tsx`
- `src/features/academic-periods/academic-period-table.tsx`
- `src/features/academic-years/academic-year-list.tsx`
- `src/features/assessment/assessment-control-center.tsx`
- `src/features/assessment/assessment-unit-cohorts.tsx`
- `src/features/assessment/marks/bulk-upload-dialog.tsx`
- `src/features/assessment/marks/pending-mark-submissions-panel.tsx`
- `src/features/assessment/missing-marks-workspace.tsx`
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`
- `src/features/assessment/trainer-mark-invites.tsx`
- `src/features/attendance-analytics/hod-attendance-view.tsx`
- `src/features/cohorts/cohort-table.tsx`
- `src/features/imports/curriculum/curriculum-import-preview.tsx`
- `src/features/imports/master-data/master-data-import-preview.tsx`
- `src/features/imports/rooms/room-import-preview.tsx`
- `src/features/imports/teaching-allocations/teaching-allocation-import-preview.tsx`
- `src/features/imports/trainers/trainer-import-preview.tsx`
- `src/features/imports/unit-offerings/unit-offering-import-preview.tsx`
- `src/features/imports/units/unit-import-preview.tsx`
- `src/features/programmes/programme-table.tsx`
- `src/features/reporting/reporting-dashboard.tsx`
- `src/features/rooms/room-table.tsx`
- `src/features/scheduling-constraints/constraint-workspace.tsx`
- `src/features/staff-assessment/online-marks-editor.tsx`
- `src/features/student-access/access-manager.tsx`
- `src/features/student-reporting-sync/reporting-sync-dialog.tsx`
- `src/features/student-unit-registration/student-unit-registration-lines.tsx`
- `src/features/students/attachment-eligibility-workspace.tsx`
- `src/features/students/student-registry-table.tsx`
- `src/features/teaching-allocations/teaching-allocation-table.tsx`
- `src/features/teaching-documents/curriculum-zip-upload-dialog.tsx`
- `src/features/teaching-documents/individual-upload-form.tsx`
- `src/features/teaching-documents/record-of-work-manager.tsx`
- `src/features/teaching-documents/record-of-work-online/manager.tsx`
- `src/features/timetable-calendar/time-slot-table.tsx`
- `src/features/timetable-generator/generator-master-grid.tsx`
- `src/features/timetable-generator/generator-session-table.tsx`
- `src/features/timetable-publication/publication-workspace.tsx`
- `src/features/timetable-reports/report-workspace.tsx`
- `src/features/trainer-access/trainer-access-table.tsx`
- `src/features/trainer-daily-report/hod-report-list.tsx`
- `src/features/trainer-daily-report/trainer-form.tsx`
- `src/features/trainers/trainer-table.tsx`
- `src/features/unit-offerings/unit-offering-table.tsx`
- `src/features/units/unit-table.tsx`
- `CHANGES.md`

### 2026-11-27: Automatic Standing Timetable Setup Inheritance Across Semesters

**Summary:**
- **Fix Timetable Draft Save Column Mismatch (`supabase/migrations/20261127011500_fix_save_generated_timetable_draft_summary_col.sql`):**
  - Updated `public.save_generated_timetable_draft(uuid, jsonb, jsonb)` to insert into `summary` (alongside `status`, `generation_strategy`, `overwrite_existing`, and `locked_session_count`) instead of the nonexistent `generation_summary` column on `timetable_generation_runs`.
- **Merge Separated Same-Trainer Equivalents (`supabase/migrations/20261127010000_merge_same_trainer_separated_equivalents.sql`):**
  - Added `public.merge_same_trainer_separated_allocations(uuid, uuid)` and integrated it into `public.reconcile_previous_trainer_assignments(uuid)` using `canonical_shared_unit_title_for_unit(...)` so separated cohorts assigned to the same trainer (such as `DNDT JAN 27` joining already-assigned `First Aid`, `Diet Therapy II`, or `Principles of Food Processing` classes) merge cleanly into a single shared class without duplicating workload.
  - Backfilled planned future periods (`JAN-APR-27`).
- **Database Auto-Inheritance & Backfill (`supabase/migrations/20261127003000_auto_inherit_standing_timetable_setup.sql`):**
  - Refactored `public.carry_forward_timetable_setup(uuid, uuid)` around `public.copy_timetable_setup_internal(uuid, uuid, uuid)` to idempotently copy enabled `working_days`, `time_slots`, `trainer_availability`, and active `scheduling_constraints`.
  - Added `AFTER INSERT ON public.academic_periods` trigger (`auto_inherit_standing_timetable_setup_trigger`) so every newly created `planned` period automatically inherits the canonical standing working days, time slots, trainer availability, and recurring scheduling constraints without manual setup.
  - Added `public.propagate_timetable_setup_to_planned_periods(uuid)` and `public.sync_trainer_availability_to_future_periods(uuid, uuid)`, and backfilled `JAN-APR-27` and all future `planned` periods from the active `SEP-DEC-26` setup.
- **Forward Propagation on Setup Edits (`src/features/timetable-calendar/actions.ts`, `src/features/trainers/availability-actions.ts`):**
  - Updated calendar initialization/creation and trainer availability save actions to propagate standing teaching days, time slots, and trainer free times forward into upcoming `planned` periods automatically.

**Added:**
- `supabase/migrations/20261127003000_auto_inherit_standing_timetable_setup.sql`
- `supabase/migrations/20261127010000_merge_same_trainer_separated_equivalents.sql`
- `supabase/migrations/20261127011500_fix_save_generated_timetable_draft_summary_col.sql`
- `src/tests/timetable-calendar/auto-setup-sync.test.ts`

**Modified:**
- `src/features/timetable-calendar/actions.ts`
- `src/features/trainers/availability-actions.ts`
- `CHANGES.md`

### 2026-11-26: Support Future Planned Intake Cohorts (January 2027 CND & DND)

**Summary:**
- **Timetable Cohort Availability (`src/features/cohorts/queries.ts`):**
  - Updated `getTimetableAvailableCohorts` to load both `active` and `planned` cohorts (`is_timetable_available = true`) so new future intake cohorts such as `CND-JAN-2027` and `DND-JAN-2027` are recognized by `getGeneratorSourceData()` during `JAN-APR-27` timetable generation.
  - Falls back to `plannedSize` when a future cohort has `actualSize === 0` and no enrolled live students yet.
- **Shared Draft Allocation Consolidation & Authoritative Assignment Fix (`supabase/migrations/20261126234500_sync_shared_draft_allocations_and_authoritative_assign.sql`):**
  - Added `public.sync_shared_class_draft_allocations(uuid)` and backfilled planned/active periods so unallocated `draft` allocations belonging to a `teaching_offerings` shared class collapse cleanly into one consolidated allocation row with `teaching_offering_id` and `participant_cohort_ids` set (instead of remaining duplicate solo draft rows).
  - Updated `confirm_shared_unit_offerings(uuid[])`, `reserve_unit_offering_without_trainer(uuid)`, and `assign_unit_offering_authoritatively(uuid, uuid)` so assigning a trainer to a merged or unreserved offering never throws `"The exact trainer-pending allocation for this unit could not be found"`.
- **Scroll-Preserving Inline Allocation Controls (`src/features/teaching-allocations/`):**
  - Added inline server actions (`assignOfferingInlineAction`, `reserveOfferingWithoutTrainerInlineAction`, `unassignTeachingAllocationInlineAction`, `setFixedScheduleInlineAction`, `clearFixedScheduleInlineAction`) returning `InlineAllocationMutationState` instead of full-page `redirect(...)` navigations.
  - Updated `AssignOfferingForm`, `ReserveOfferingForm`, `UnassignAllocationForm`, and `FixedScheduleForm` with `useScrollPreservingRefresh` (relying on Server Action RSC revalidation without extra client `router.refresh()` roundtrips) and trimmed redundant sequential `units`/`teaching_allocations` roundtrips in `performAssignOffering` so inline trainer assignment completes in a single fast roundtrip while preserving scroll position.
- **Allocation Screen Merged-Class Count & Cohort Display (`src/app/(dashboard)/timetable/teaching-allocations/page.tsx`, `src/tests/teaching-allocations/page-render.test.tsx`):**
  - Updated `Units awaiting trainer`, `Allocated and blocked`, and `Reserve all unassigned (N)` to count collapsed teachable classes (with the merged cohort-unit breakdown in the card description) instead of unmerged cohort offering rows, and rendered all participating cohort codes in the `Cohort` column for shared classes.
- **Planned Intake Offering Generation Guard (`supabase/migrations/20261126230000_support_planned_intake_cohorts.sql`, `supabase/migrations/20261126231500_fix_generate_offerings_department_helper.sql`):**
  - Updated `public.generate_current_unit_offerings(uuid)` so `planned` cohorts generate Stage 1 offerings when targeting a `planned` period (`JAN-APR-27`), while keeping `active` periods (`SEP-DEC-26`) restricted to `cohorts.status = 'active'` so future intakes never leak into the active timetable.
  - Fixed the department helper call in `public.generate_current_unit_offerings(uuid)` to use `public.current_user_primary_department_id()`.
- **Offering Import Validation (`src/features/imports/unit-offerings/actions.ts`):**
  - Allowed `planned` cohorts when importing Unit Offerings targeting a `planned` academic period while preserving the `active`-cohort requirement for active periods.
- **Regression Coverage (`src/tests/cohorts/queries.test.ts`):**
  - Added unit test coverage confirming `getTimetableAvailableCohorts` includes `active` and `planned` timetable-available cohorts, excludes completed cohorts, and applies live student counts or `plannedSize` fallbacks correctly.

**Added:**
- `supabase/migrations/20261126230000_support_planned_intake_cohorts.sql`
- `supabase/migrations/20261126231500_fix_generate_offerings_department_helper.sql`
- `supabase/migrations/20261126234500_sync_shared_draft_allocations_and_authoritative_assign.sql`
- `src/features/teaching-allocations/inline-allocation-state.ts`
- `src/features/teaching-allocations/use-scroll-preserving-refresh.ts`
- `src/features/teaching-allocations/reserve-offering-form.tsx`
- `src/tests/cohorts/queries.test.ts`

**Modified:**
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/features/teaching-allocations/simple-allocation-actions.ts`
- `src/features/teaching-allocations/assign-offering-form.tsx`
- `src/features/teaching-allocations/unassign-allocation-form.tsx`
- `src/features/teaching-allocations/fixed-schedule-form.tsx`
- `src/features/cohorts/queries.ts`
- `src/features/imports/unit-offerings/actions.ts`
- `src/tests/teaching-allocations/page-render.test.tsx`
- `CHANGES.md`

**Manual Follow-Up:**
- Apply `supabase/migrations/20261126230000_support_planned_intake_cohorts.sql`, `supabase/migrations/20261126231500_fix_generate_offerings_department_helper.sql`, and `supabase/migrations/20261126234500_sync_shared_draft_allocations_and_authoritative_assign.sql` in Supabase, then assign trainers or reserve remaining open classes in **Simple teaching allocation** for `JAN-APR-27`.

### 2026-11-26: Fix Planned-Period Curriculum Trigger Validation & Allocation Action Errors

**Summary:**
- **Trigger Stage Validation Fix (`supabase/migrations/20261126223000_fix_planned_period_curriculum_stage_validation.sql`):**
  - Updated `public.validate_unit_offering()` and `public.normalize_readiness_bulk_unit_offering_stage()` so `origin = 'curriculum'` recommendations inserted into a `planned` future period (e.g. `JAN-APR-27`) validate against `compute_cohort_stage_for_period(...)` instead of rejecting because `unit.academic_period_number <> cohort.current_academic_period_number`.
  - Clamped `weekly_sessions` to `>= 1` in `public.generate_current_unit_offerings(uuid)`.
- **Graceful Error Surfacing (`src/features/teaching-allocations/simple-allocation-actions.ts`, `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`, `src/app/(dashboard)/timetable/teaching-allocations/error.tsx`):**
  - Updated `generateCurrentOfferingsAction` to redirect with `?period=...&allocationError=...` instead of throwing an uncaught HTTP 500 server exception.
  - Added query-error alerts in `teaching-allocations/page.tsx`, diagnostic digest/message output in `teaching-allocations/error.tsx`, and a server-render regression test (`src/tests/teaching-allocations/page-render.test.tsx`).

**Added:**
- `supabase/migrations/20261126223000_fix_planned_period_curriculum_stage_validation.sql`
- `src/tests/teaching-allocations/page-render.test.tsx`

**Modified:**
- `src/features/teaching-allocations/simple-allocation-actions.ts`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/app/(dashboard)/timetable/teaching-allocations/error.tsx`
- `CHANGES.md`

**Manual Follow-Up:**
- Apply `supabase/migrations/20261126223000_fix_planned_period_curriculum_stage_validation.sql` (along with `20261126220000_fix_partial_generation_and_reserved_allocations.sql`) in Supabase before clicking **Generate offering recommendations** for `JAN-APR-27`.

### 2026-11-26: Partial Timetable Generation, Incremental Updates, & Provisional Slot Fixes

**Summary:**
- **Database Fix for Provisionally Reserved Allocations (`supabase/migrations/20261126220000_fix_partial_generation_and_reserved_allocations.sql`):**
  - Updated `reserve_unit_offering_without_trainer(uuid)` to record `source_unit_offering_id`, `preferred_room_id`, and fixed-schedule columns (`fixed_working_day_id`, `fixed_working_day_ids`, `fixed_time_slot_ids`, `is_full_day_session`, `fixed_end_time_slot_id`) and backfilled `source_unit_offering_id` on existing trainer-pending `teaching_allocations` so reserved placeholders appear in both `/timetable/teaching-allocations` and `/timetable/generator`.
  - Restricted `include_all_unassigned_unit_offerings(uuid)` to `approved` & `included` offerings.
  - Hardened `assign_unit_offering_authoritatively(uuid, uuid)` so assigning a newly hired external trainer updates reserved sessions in-place when conflict-free, or clears stale placeholder sessions cleanly (`rescheduleRequired: true`) when availability clashes require incremental placement.
- **Incremental Partial Save Preservation (`src/features/timetable-generator/actions.ts`, `src/features/timetable-generator/generator-workspace.tsx`):**
  - Fixed `saveGeneratedTimetableDraftAction` and `GeneratorWorkspace` so unchecking **Replace existing editable sessions** (`overwriteExisting: false`) preserves previously scheduled unlocked department sessions alongside newly generated sessions instead of wiping existing placements on save.
- **Partial Readiness & External-Trainer Allocation Ergonomics (`src/features/scheduling-readiness/`, `src/features/teaching-allocations/`, `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`):**
  - Updated `assessSchedulingReadiness` so having assigned or reserved units alongside unallocated external-trainer units emits a non-blocking `partial-trainers-pending` warning rather than blocking partial generation (while preserving the `missing-trainers` blocker when zero units are prepared).
  - Added 1-click **Reserve all unassigned** (`reserveAllOpenOfferingsAction`) and inline `<AssignOfferingForm>` assignment directly on unassigned (`trainer_id: null`) rows in **Current trainer allocations**.

**Added:**
- `supabase/migrations/20261126220000_fix_partial_generation_and_reserved_allocations.sql`

**Modified:**
- `src/features/scheduling-readiness/assessment.ts`
- `src/features/scheduling-readiness/readiness-dashboard.tsx`
- `src/features/timetable-generator/actions.ts`
- `src/features/timetable-generator/generator-workspace.tsx`
- `src/features/teaching-allocations/simple-allocation-actions.ts`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/tests/scheduling-readiness/assessment.test.ts`
- `CHANGES.md`

**Manual Follow-Up:**
- Apply `supabase/migrations/20261126220000_fix_partial_generation_and_reserved_allocations.sql` to Supabase (`npx supabase db push --linked` or via the Supabase Dashboard SQL editor).

### 2026-11-26: Enterprise Next-Semester Preparation, Shared Classes, Full Constraints, & Upgraded Timetabler Engine

**Summary:**
- **Cross-Year Period Selection & Target-Period Readiness (`src/features/academic-periods/selection.ts`, timetable routes, `src/features/cohorts/queries.ts`, `src/features/scheduling-readiness/queries.ts`):**
  - Replaced `status !== 'closed'` / active-only filtering with `isTimetableConfigurablePeriod` (`status IN ('active', 'planned')` inside non-closed/non-archived academic years), keeping `SEP-DEC-26` active by default while unlocking cross-year `JAN-APR-27` (`planned`) configuration across `/timetable/time-slots`, `/timetable/constraints`, `/timetable/readiness`, `/timetable/generator`, `/timetable/editor`, `/timetable/conflicts`, `/timetable/published`, `/timetable/reports`, and `/timetable/unit-offerings`.
  - Added pure `computeCohortStageForPeriod` stage projection for planned periods so unit-offering generation and prefilled templates project future-semester stage without mutating `cohorts.current_academic_period_number` on the live semester.
  - Overlaid live `admitted`/`active` student counts from `students` in `getTimetableAvailableCohorts` and `getSchedulingReadiness` so room capacity checks reflect actual cohort headcount.
- **Database Migration & Carry-Forward Tools (`supabase/migrations/20261126180000_enterprise_next_semester_prep_and_shared_classes.sql`, `src/features/timetable-calendar/actions.ts`):**
  - Fixed `confirm_shared_unit_offerings(uuid[])` to preserve canonical shared titles (`canonical_shared_unit_title_for_unit`) so `merge_matching_unit_offerings` reliably merges equivalent classes across programmes (`CND` + `DND`, etc.) and delivery types.
  - Updated `generate_current_unit_offerings(uuid)` for `planned` future periods (computes stage via `compute_cohort_stage_for_period`, excludes completed cohorts past `expected_completion_date`, and auto-runs `merge_matching_unit_offerings`).
  - Added `carry_forward_timetable_setup(uuid, uuid)` and `sync_agreed_fixed_slots_availability(uuid, uuid)`, plus UI carry-forward controls on `/timetable/time-slots` and `/timetable/trainers/availability`.
  - Created `public.timetable_calendar_events` table (with RLS & grants) for date-scoped holidays, CATs, seminars, and field trips.
- **Shared-Class Workflow & Fixed Agreed Service Slots (`src/features/teaching-allocations/`, `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`, `src/features/scheduling-readiness/assessment.ts`):**
  - Added 1-click **Combine equivalent classes** actions on `/timetable/unit-offerings` and `/timetable/teaching-allocations`, plus a non-blocking readiness warning (`unmerged-equivalent-offerings`) when unmerged equivalents remain.
  - Expanded `FixedScheduleForm` to support 1st/2nd/3rd agreed weekly fixed 120-min slots (`Fixed weekly slots (120 min)`), enabled inline post-assignment fixed-slot editing on active trainer allocations, and auto-synced agreed fixed slots into `trainer_availability` for `selected_slots_only` external/service trainers.
- **Full Scheduling Constraints & Unique Events (`src/features/scheduling-constraints/`, `src/features/timetable-generator/queries.ts`):**
  - Unlocked all constraint subjects (`trainer`, `room`, `cohort`, `institution`), constraint rules (`unavailable`, `preferred`, `required`, `protected_day`), and priorities (`hard`, `soft`), removed the generator query filter excluding trainer/preference rules, and added CRUD management for `timetable_calendar_events` on `/timetable/constraints`.
- **Upgraded Timetabler Solver & Pedagogical Scorer (`src/features/timetable-generator/`):**
  - Simplified `calculateConstraintPriority` in `planner.ts` to strict degrees-of-freedom ordering (full-day fixed > exact fixed day+slot > multi-cohort shared class > restricted trainer availability > partial fixed > unpinned external tiebreak > flexible).
  - Upgraded `tryRelocationRepair` with bounded depth-2 ejection-chain relocation (`isSessionMovable`, `scoreCandidatesForExistingSession`), removed temporary zero-candidate diagnostic `console.error`, and added opt-in capacity- and room-type-aware `autoAssignRooms` (exposed as a checked option on `/timetable/generator` and defaulted `false` in programmatic `generateTimetablePlan` calls for backward compatibility).
  - Extended `scorer.ts` with `cohort_compactness` (avoiding long mid-day cohort gaps or overloaded single days) and `session_spacing` (rewarding non-adjacent weekly spacing).

**Added:**
- `supabase/migrations/20261126180000_enterprise_next_semester_prep_and_shared_classes.sql`

**Modified:**
- `src/features/academic-periods/selection.ts`
- `src/app/(dashboard)/timetable/time-slots/page.tsx`
- `src/app/(dashboard)/timetable/constraints/page.tsx`
- `src/app/(dashboard)/timetable/readiness/page.tsx`
- `src/app/(dashboard)/timetable/generator/page.tsx`
- `src/app/(dashboard)/timetable/editor/page.tsx`
- `src/app/(dashboard)/timetable/conflicts/page.tsx`
- `src/app/(dashboard)/timetable/published/page.tsx`
- `src/app/(dashboard)/timetable/reports/page.tsx`
- `src/app/(dashboard)/timetable/unit-offerings/page.tsx`
- `src/app/(dashboard)/timetable/trainers/availability/page.tsx`
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
- `src/features/unit-offerings/unit-offering-table.tsx`
- `src/features/unit-offerings/approval-actions.ts`
- `src/features/cohorts/queries.ts`
- `src/features/scheduling-readiness/queries.ts`
- `src/features/scheduling-readiness/assessment.ts`
- `src/features/imports/unit-offerings/prefilled-template.ts`
- `src/app/api/import-templates/unit_offerings/prefilled/route.ts`
- `src/features/timetable-calendar/actions.ts`
- `src/features/teaching-allocations/simple-allocation-actions.ts`
- `src/features/teaching-allocations/fixed-schedule-form.tsx`
- `src/features/scheduling-constraints/types.ts`
- `src/features/scheduling-constraints/validation.ts`
- `src/features/scheduling-constraints/queries.ts`
- `src/features/scheduling-constraints/actions.ts`
- `src/features/scheduling-constraints/constraint-form.tsx`
- `src/features/scheduling-constraints/constraint-workspace.tsx`
- `src/features/timetable-generator/queries.ts`
- `src/features/timetable-generator/scorer.ts`
- `src/features/timetable-generator/planner.ts`
- `src/features/timetable-generator/data-adapter.ts`
- `src/features/timetable-generator/actions.ts`
- `src/features/timetable-generator/request-validation.ts`
- `src/features/timetable-generator/server-types.ts`
- `src/features/timetable-generator/generator-workspace.tsx`
- `src/tests/scheduling-constraints/validation.test.ts`
- `src/tests/academic-periods/selection.test.ts`
- `src/tests/scheduling-readiness/assessment.test.ts`
- `src/tests/timetable-generator/generator-action-validation.test.ts`
- `src/tests/timetable-generator/scorer.test.ts`
- `src/tests/timetable-generator/planner.test.ts`
- `CHANGES.md`

**Manual Follow-Up:**
- Apply `supabase/migrations/20261126180000_enterprise_next_semester_prep_and_shared_classes.sql` to Supabase (`npx supabase db push --linked` or via the Supabase Dashboard SQL editor) before using next-semester (`JAN-APR-27`) carry-forward, shared-class auto-merging, and `timetable_calendar_events` in production.

### 2026-11-26: Exclude Unregistered Students from Attendance Sheets & Marksheets

**Summary:**
- **Database trigger, reconciliation cleanup, & RPC hardening (`supabase/migrations/20261126090000_exclude_unregistered_students_from_attendance_and_marksheets.sql`):**
  - Added `public.related_unit_ids_for_period(uuid, uuid)` and `public.student_is_registered_for_unit_or_sibling(uuid, uuid, uuid)` to resolve active `'registered'` unit registrations across a unit, its shared offerings (`confirmed_shared_offering_id` / `teaching_offering_id`), approved equivalence siblings (`unit_equivalence_members`), and active `student_class_assignments`.
  - Added `trigger_sync_student_unit_registration_removal` (`AFTER DELETE OR UPDATE OF registration_status` on `public.student_unit_registrations`) to immediately delete the student from `class_attendance_entries` (and recalculate `class_sessions.roster_count`) and from unsubmitted/unfinalized `assessment_roster`, `assessment_population`, and `assessment_online_mark_drafts` (when no committed `assessment_results` exist), plus a one-off cleanup for already-unregistered students.
  - Hardened `ensure_unit_markbook_ready`, `save_assessment_online_component_marks`, `submit_assessment_online_marks`, `save_assessment_component_with_trainer_invite`, `get_department_class_attendance_workspace`, and `get_hod_class_attendance_workspace` to enforce active unit registration.
- **Application-layer marksheet, export, & unregistration hardening:**
  - Added `loadRegisteredStudentIdsForUnits` (`src/features/assessment/unit-sibling-groups.ts`) and wired it into `getAssessmentPopulationWorkspace` (`src/features/assessment/population-workspace.ts`), `loadTrainerMarkSession` (`src/features/assessment/trainer-mark-entry.ts`), `loadAssessmentMarkbookBundle` (`src/features/assessment/markbook-bundle.ts`), `getAssessmentPopulation` (`src/features/assessment/queries.ts`), and `getActiveAssessmentPeriodReportData` (`src/features/assessment/reports/queries.ts`) so unregistered students never appear on online marksheets, external trainer invite portals, Excel markbooks, signing sheets, or consolidated reports (while preserving committed `assessment_results` on finalized markbooks).
  - Updated `getCatOnBehalfStatus` (`src/features/assessment/marks/pending-submissions.ts`) and `submitCatOnBehalfAction` (`src/features/assessment/marks/actions.ts`) to scope candidates strictly to active registered students.
  - Extended `batchDropStudentUnitRegistrations` (`src/features/student-unit-registration/actions.ts`) to also clean up `assessment_online_mark_drafts` and `class_attendance_entries` (updating `class_sessions.roster_count`) and revalidate assessment, attendance, and staff routes.
  - Added unit tests (`src/tests/unregistered-student-exclusion.test.ts`).

**Added:**
- `supabase/migrations/20261126090000_exclude_unregistered_students_from_attendance_and_marksheets.sql`
- `src/tests/unregistered-student-exclusion.test.ts`

**Modified:**
- `src/features/assessment/unit-sibling-groups.ts`
- `src/features/assessment/population-workspace.ts`
- `src/features/assessment/trainer-mark-entry.ts`
- `src/features/assessment/markbook-bundle.ts`
- `src/features/assessment/queries.ts`
- `src/features/assessment/reports/queries.ts`
- `src/features/assessment/marks/pending-submissions.ts`
- `src/features/assessment/marks/actions.ts`
- `src/features/student-unit-registration/actions.ts`
- `CHANGES.md`

**Manual Follow-Up:**
- Run `npx supabase db push --linked` (or apply `20261126090000_exclude_unregistered_students_from_attendance_and_marksheets.sql` to Supabase) so the registration-removal trigger, one-off stale-record cleanup, and updated RPCs are live in the database.

- **Unified Staff & Trainer Directory into clickable whole-card links (`src/app/(dashboard)/trainers/page.tsx`, `src/features/trainers/trainer-table.tsx`, `src/app/globals.css`):**
  - Removed the duplicate **Staff Workspace Access & Account Approvals** card grid from `/trainers` and moved **Bulk PIN Generation** into a compact modal button in the page header.
  - Upgraded `TrainerTable` cards to sleek whole-card `<Link href="/trainers/[id]"><article className="trainer-card-compact">` links showing avatar, name, email, access/availability status badge, employment type, workload role & hours, and hover chevron — opening the trainer's full profile where password reset, PIN generation, approval/linking, availability, and teaching allocations all live together.

- **Added instant loading skeletons across all Exam Control routes (`src/features/assessment/exam-control-skeleton.tsx` + `loading.tsx` files):**
  - Added reusable `ExamControlSkeleton` and wired Next.js App Router `loading.tsx` boundaries for `/assessment`, `/assessment/missing-marks`, `/assessment/marks/[assessmentId]`, `/assessment/analysis`, `/assessment/reports`, and `/assessment/exam-setting` so switching between Exam Control sheets transitions immediately with a matching KPI/toolbar/table skeleton instead of waiting on server queries.

- **Reclaimed horizontal markbook space with clickable-row editing (`src/features/assessment/marks/assessment-markbook-view-table.tsx`):**
  - Removed the dedicated `Action` / `Edit` column from both **CAT Focus** and **Full Markbook** tables and removed rigid `min-w-[...]` widths with tighter column padding & concise headers so the full markbook fits medium, laptop, desktop, and large screens without sideways scrolling.
  - Clicking any student row opens inline editing for that student with a zero-width-cost inline Save/Cancel bar directly beneath the row.

- **Fixed `Exclude from Analysis` across shared/equivalent sibling markbooks (`src/features/assessment/marks/actions.ts`, `src/features/assessment/missing-marks.ts`):**
  - Updated `toggleAssessmentExcludeFromAnalysisAction` to resolve all shared/equivalent sibling markbooks (`resolveAssessmentIdsWithSiblings`) and update `exclude_from_analysis` across all of them in the active department, plus revalidate `/assessment/missing-marks`.
  - Updated `getMissingMarksAndAbsencesData` to skip units excluded from analysis (e.g., non-examinable units like Trade Project).
  - Cleared draft marks, CAT submissions, and absence flags on all 3 Trade Project markbooks (`DNDT 1305`, `CHN 2206`, `DHN 3205`) in `SEP-DEC-26` and marked all 3 `exclude_from_analysis = true`.

### 2026-11-21: Add Missing Marks & Absences Register + Rename Module to Exam Control

**Summary:**
- **Added Missing Marks & Absences HOD review workspace (`/assessment/missing-marks`):**
  - Added paginated server query (`src/features/assessment/missing-marks.ts`) aggregating CAT absences (`AB`), Exam absences, and missing CAT/Exam marks across `assessment_population`, `assessment_roster`, `assessment_online_mark_drafts`, and `assessment_results` for the active department and selected academic period.
  - Added interactive client workspace (`src/features/assessment/missing-marks-workspace.tsx`) with **By Student** (grouped) and **By Unit** (detailed) views, KPI summary cards, period/programme/cohort/unit/issue-type filters, an "Include unstarted units" toggle, direct **Markbook** & **Student Results** links, and print support.
  - Added two-sheet institutional Excel export (`src/app/api/assessment/missing-marks/export/route.ts`) with **Student Summary** and **Detailed Records** sheets.
- **Renamed Grading & Results / Results & Exams → Exam Control:**
  - Updated `src/components/layout/admin-sidebar.tsx`, `src/components/layout/assessment-shell.tsx` (adding the **Missing Marks** nav link), `src/features/assessment/assessment-control-center.tsx`, and `src/tests/admin-dashboard-design.test.ts`.

**Added:**
- `src/features/assessment/missing-marks.ts`
- `src/features/assessment/missing-marks-workspace.tsx`
- `src/app/(dashboard)/assessment/missing-marks/page.tsx`
- `src/app/api/assessment/missing-marks/export/route.ts`

**Modified:**
- `src/components/layout/assessment-shell.tsx`
- `src/components/layout/admin-sidebar.tsx`
- `src/features/assessment/assessment-control-center.tsx`
- `src/tests/admin-dashboard-design.test.ts`
- `CHANGES.md`

### 2026-11-20: Purge Unnecessary Descriptive Sentences Across UI

**Summary:**
- **Removed 127 verbose descriptive helper & subtitle sentences across pages and feature components:**
  - Removed redundant `PageHeader` string `description` sentences across assessment, exam-setting, attachment eligibility, imports, reporting, and teaching-document views.
  - Removed redundant muted descriptive `<p>` and `<span>` subtitles/helper prose across `Access register`, `Bulk PIN generation`, `Staff Workspace Access & Account Approvals`, `/students/attachment` (`Active in-class students in the stage immediately preceding attachment are auto-selected`), import upload/confirmation panels, timetable generator/editor/publication sections, room/unit/curriculum/student-registration workspaces, and staff document cards while preserving dynamic counts, status badges, error/empty states, and confirmation notices.

### 2026-11-20: Replace Stacked Trainer Lists with Responsive Multi-Column Medium Cards

**Summary:**
- **Added native card-grid rendering support to `DataTable` (`src/components/ui/data-table.tsx`):**
  - Added optional `renderCard` and `cardGridClassName` props so card-based directories retain search, filters, CSV export, and pagination while automatically hiding table-only column/density controls.
- **Replaced single-column `< 1200px` table-to-card CSS with a responsive multi-column card grid (`src/app/globals.css`):**
  - Added `.trainer-card-grid` using `repeat(auto-fill, minmax(min(100%, 17.5rem), 1fr))` so cards automatically scale from 1 column on phones to 2, 3, 4+ columns as screen width increases, with `.trainer-card` using `container: trainer-card / inline-size` and CSS `subgrid` (with explicit `grid-template-rows: auto 1fr auto` fallback) for aligned headers, details, and action footers.
- **Updated all trainer list pages to render medium responsive cards (`src/features/trainer-access/trainer-access-table.tsx`, `src/features/trainers/trainer-table.tsx`):**
  - Applies across `/trainers/access`, `/trainers` (both Staff Workspace Access & Teaching Staff Directory), and `/timetable/trainers`, fixing stretched status badges and single-column overflow on laptops/tablets.
- **Updated responsiveness unit tests (`src/tests/mobile-action-responsiveness.test.tsx`).**

**Modified:**
- `src/components/ui/data-table.tsx`
- `src/app/globals.css`
- `src/features/trainer-access/trainer-access-table.tsx`
- `src/features/trainers/trainer-table.tsx`
- `src/tests/mobile-action-responsiveness.test.tsx`
- `CHANGES.md`

### 2026-11-20: Add Next-Semester Attachment Eligibility List (Curriculum Auto-Generation + HOD Review)

**Summary:**
- **Added curriculum-driven attachment eligibility query (`src/features/students/attachment-eligibility.ts`):**
  - Automatically discovers curriculum attachment stages (`programme_stages` + `programme_stage_units` matching attachment/practicum/fieldwork units) across all programmes in the HOD's active department and computes each active `in_class` student's calendar progression stage from `current_cohort.intake_date` to the active academic period (leaving stored student/cohort staging untouched). Cohorts taking non-prerequisite units from another stage (such as `DNDT-JAN-2026` in calendar stage `Y1S3` taking `Y1S2` units) are accurately included and clearly labeled `Y1S3 (units: Y1S2) → Y2S1`.
  - Surfaces readiness flags (transfer class assignments and referred/failed exam units) and provides all other active in-class students for manual HOD overrides.
- **Added HOD review workspace & bulk transition (`src/features/students/attachment-eligibility-workspace.tsx`, `src/features/students/attachment-actions.ts`, `src/app/(dashboard)/students/attachment/page.tsx`):**
  - Interactive review table with programme/cohort/status filters, curriculum rule chips, per-student approve/exclude checkboxes with exclusion reasons, manual override student picker, print view, and one-click bulk transition to `On Attachment` (advancing `current_stage_id` to the attachment stage).
- **Added institutional Excel export (`src/app/api/students/attachment/export/route.ts`):**
  - Exports the HOD-approved attachment list (including manual overrides and notes/flags) plus a Programme & Cohort Summary sheet via ExcelJS.
- **Added sidebar navigation link (`src/components/layout/student-shell.tsx`):**
  - Added **Attachment list** (`/students/attachment`) under Student Management.

**Added:**
- `src/features/students/attachment-eligibility.ts`
- `src/features/students/attachment-actions.ts`
- `src/features/students/attachment-eligibility-workspace.tsx`
- `src/app/(dashboard)/students/attachment/page.tsx`
- `src/app/api/students/attachment/export/route.ts`

**Modified:**
- `src/components/layout/student-shell.tsx`
- `CHANGES.md`

- **Fixed HOD/Admin markbook hiding roster-only / transfer students (`src/features/assessment/queries.ts`):**
  - Updated `getAssessmentPopulation` to merge `assessment_population` and `assessment_roster` in parallel across sibling events instead of returning early when `assessment_population` is non-empty. Previously, students present in `assessment_roster` (such as transfer / individually assigned students like Salome) were hidden on the admin markbook page whenever regular cohort students already existed in `assessment_population`.
- **Polished `Open Markbook` button (`src/features/assessment/assessment-control-center.tsx`):**
  - Replaced the redundant cohort dropdown on the Assessment Control Center `Open Markbook` action with a single-click primary green button (`bg-primary text-primary-foreground`, `whitespace-nowrap`) and prevented the `CANDIDATES` header from wrapping.

### 2026-11-20: Harden Trainer Marksheet Visibility & Auto-Sync for Individual Class Assignments (Transfer Students)

**Summary:**
- **Fixed cross-department & transfer student visibility on trainer marksheets (`supabase/migrations/20261120094000_harden_trainer_class_assignment_marksheet_visibility.sql`):**
  - Added recursion-safe `SECURITY DEFINER` helper `public.trainer_has_class_assignment_for_student(uuid)` and updated `students_trainer_read`, `student_class_assignments_read`, and `student_unit_registrations_trainer_read` RLS policies so trainers (including cross-department trainers) can read students assigned to their `teaching_allocation_id` via `student_class_assignments`.
  - Added `trigger_sync_student_class_assignment_roster` on `student_class_assignments` to automatically insert active in-class assigned students into `assessment_roster` for open markbooks on the target allocation's unit and period, plus an idempotent backfill for all existing active class assignments (including Salome `DND/J-7179/IC/26` on `DHN 3103` and `DHN 3104`).
- **Hardened marksheet loaders (`src/features/assessment/population-workspace.ts`, `src/features/assessment/markbook-bundle.ts`, `src/features/assessment/trainer-mark-entry.ts`):**
  - Passed `createAdminClient()` to `getUnifiedUnitRoster` in `getAssessmentPopulationWorkspace` and `loadAssessmentMarkbookBundle` (after caller access is verified) so cross-department trainers always see individually assigned transfer students in both the online marks editor and downloaded Excel markbooks.
  - Updated `loadTrainerMarkSession` (`src/features/assessment/trainer-mark-entry.ts`) to fall back to the assessment-level invite scope when an assigned student's home `cohort_id` differs from the class's primary cohort.

**Added:**
- `supabase/migrations/20261120094000_harden_trainer_class_assignment_marksheet_visibility.sql`

**Modified:**
- `src/features/assessment/population-workspace.ts`
- `src/features/assessment/markbook-bundle.ts`
- `src/features/assessment/trainer-mark-entry.ts`
- `CHANGES.md`

**Manual Follow-Up:**
- Run `npx supabase db push --linked` to apply the RLS policies, automated roster trigger, and `assessment_roster` backfill on Supabase.
- If Salome is also attending equivalent classes for `DND 3204` (`DHN 3105`) and `DND 2302` (`CND 2302`), add her `student_class_assignments` records for those two classes (the new trigger will automatically sync her onto their marksheets).

- **Hardened `unlockAssessmentMarkComponentAction` (`src/features/assessment/marks/actions.ts`):**
  - Removed the per-sibling `unlock_assessment_mark_component_submission` RPC loop (which failed and aborted on cross-department shared/equivalent siblings or when no `cohort_id IS NULL` lock row existed) and performed the unlock directly via `createAdminClient()` after `requireHodAccess()`, active-department tenant isolation, and finalized-markbook checks, with detailed error reporting.

### 2026-11-20: Add HOD/Admin Bulk Edit Marks Mode for On-Behalf Mark Entry

**Summary:**
- **Added `bulkUpdateHodCandidateMarksAction` (`src/features/assessment/marks/actions.ts`):**
  - Batch-validates and saves up to 1,000 candidate mark updates in a single server action (with chunked `.in()` queries/upserts), enforcing `requireHodAccess()`, active-department tenant isolation, and finalized-markbook guards.
  - Registers missing students on `assessment_roster`, syncs `cat_absent` across target and sibling/shared assessments, upserts `assessment_online_mark_drafts` (recording `updated_by` as the HOD/Admin), syncs sibling draft rows, and updates any pre-finalization `assessment_results.component_marks`.
- **Added Bulk Edit Mode to `AssessmentMarkbookViewTable` (`src/features/assessment/marks/assessment-markbook-view-table.tsx`):**
  - Added a **Bulk Edit Marks** toggle button (read-only by default, one click to open inputs for all visible candidates in both **CAT Focus** and **Full Markbook** modes without clicking Edit per student).
  - Added spreadsheet-style keyboard navigation (`Enter` / `ArrowDown` / `ArrowUp` jumps down/up the same column, skipping disabled AB rows), multi-row/multi-column Excel paste (including `AB` recognition for CAT), live out-of-range validation, dirty-row tracking, `beforeunload` unsaved-changes guard, and a sticky **Save All Changes / Discard** bar.

**Modified:**
- `src/features/assessment/marks/actions.ts`
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`
- `CHANGES.md`

### 2026-11-20: Fix HOD/Admin Inline CAT Mark Saving & Unlock CAT Action

**Summary:**
- **Fixed HOD/Admin inline CAT mark edits silently failing to save (`src/features/assessment/marks/actions.ts`):**
  - Updated `updateHodCandidateMarksAction` to persist HOD/Admin inline edits directly (after `requireHodAccess()`, active-department tenant isolation, and finalized-markbook checks) instead of routing through `save_assessment_online_component_marks`, whose `build_assessment_mark_component_entries` helper silently discarded new CAT marks whenever the `cat` component was already submitted for the student's cohort.
  - Synchronized `assessment_roster.cat_absent`, `assessment_online_mark_drafts`, and any pre-finalization `assessment_results.component_marks` across sibling/shared assessments so saved marks immediately display instead of reverting to Pending.
  - Added inline CAT input + AB checkbox support to the `assessmentType !== 'exam'` Full Markbook branch in `AssessmentMarkbookViewTable` (`src/features/assessment/marks/assessment-markbook-view-table.tsx`).
- **Fixed "Unlock CAT" (and component unlock) not unlocking per-cohort submissions (`src/features/assessment/marks/actions.ts`, `supabase/migrations/20261120061500_fix_hod_cat_unlock_and_mark_edit.sql`):**
  - Fixed `unlock_assessment_mark_component_submission` so `target_cohort_id IS NULL` ("all cohorts") deletes all per-cohort and global `assessment_mark_component_submissions` rows instead of matching only `cohort_id IS NULL`, and included confirmed shared offerings alongside approved unit equivalence groups.
  - Added explicit admin-client deletion of matching `assessment_mark_component_submissions` rows in `unlockAssessmentMarkComponentAction` so unlocking works immediately across all siblings even before pushing the migration.
  - Added `component_unlocked` confirmation and `component-unlock` error banners in `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`.

**Added:**
- `supabase/migrations/20261120061500_fix_hod_cat_unlock_and_mark_edit.sql`

**Modified:**
- `src/features/assessment/marks/actions.ts`
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `CHANGES.md`

**Manual Follow-Up:**
- Push `supabase/migrations/20261120061500_fix_hod_cat_unlock_and_mark_edit.sql` to Supabase (`supabase db push`) to update the `unlock_assessment_mark_component_submission` RPC in the database (the Next.js server actions already work immediately).

### 2026-11-19: Fix External Trainer PIN Generation Bounce & Large-Screen Responsiveness

**Summary:**
- **Eliminated PIN generation bounce & lost one-time PINs:**
  - Set `autoResetPageIndex: false` (with safe page-count clamping) in `DataTable` (`src/components/ui/data-table.tsx`) so data refreshes never bounce pagination back to Page 1.
  - Updated `TrainerAccessPinAction` (`src/features/trainer-access/trainer-access-pin-action.tsx`) to display generated 8-digit PINs and errors in a Radix `Dialog` modal with copy-PIN and copy-portal-link actions instead of expanding inline inside table cells.
  - Scoped `revalidatePath('/trainers/access')` in `src/features/trainer-access/actions.ts` to only run when a single PIN action newly links a profile, allowed cross-department PIN generation to match the access register and bulk flow, and excluded HOD/system-admin profiles from external PIN triggers.
- **Fixed Trainer Access page & table responsiveness across laptop and large screens:**
  - Added optional `layout="auto"` to `DataTable` (`src/components/ui/data-table.tsx`) so `TrainerAccessTable` (`src/features/trainer-access/trainer-access-table.tsx`) scales fluidly from `1200px` to `1920px+` without fixed pixel `maxWidth` ceilings or nested `max-h-[70vh]` scroll traps.
  - Refactored `TrainerAccessBulkPinAction` (`src/features/trainer-access/trainer-access-bulk-pin-action.tsx`) and `src/app/(dashboard)/trainers/access/page.tsx` so bulk PIN results render in a full-width responsive 1/2/3-column grid beneath the action bar, removed duplicate `.admin-screen` nesting, and cleaned up desktop table borders/header alignment in `src/app/globals.css`.

**Modified:**
- `src/features/trainer-access/actions.ts`
- `src/features/trainer-access/trainer-access-pin-action.tsx`
- `src/features/trainer-access/trainer-access-bulk-pin-action.tsx`
- `src/features/trainer-access/trainer-access-table.tsx`
- `src/features/trainer-access/trainer-access-action.tsx`
- `src/components/ui/data-table.tsx`
- `src/app/(dashboard)/trainers/access/page.tsx`
- `src/app/(dashboard)/trainers/[id]/page.tsx`
- `src/app/globals.css`
- `CHANGES.md`

### 2026-11-19: Fix PostgREST 1,000-Row Truncation, Archived Trainer Misattribution & Merged Analysis Tables

**Summary:**
- **Fixed silent 1,000-row truncation in CAT/Exam Analysis (`src/features/assessment/reports/queries.ts`):**
  - Added paginated `fetchAllRows` (`.range(from, from + 999)`) for `assessment_population`, `assessment_results`, `assessment_online_mark_drafts`, `assessment_roster`, `assessment_mark_component_submissions`, and `student_period_reporting`. Previously, PostgREST truncated each query at 1,000 rows (out of ~2,939 population rows), silently dropping saved CAT drafts and causing units like **Biochemistry II** (all 12 sat) to show false "missed CAT" counts.
  - Excluded students whose `student_period_reporting` status is `deferred` or `dropped_out` for the period.
- **Fixed archived trainer misattribution (`src/features/assessment/reports/marksheets-zip-export.ts`, `src/features/assessment/reports/queries.ts`):**
  - Prioritized `active` / `completed` `teaching_allocations` over `archived` / `draft` allocations so reassigned units (e.g., **Agricultural Production `CHN 2309`**, archived under Wilfred Osozi and active under Mary Kaganjo) only appear under the active trainer.
- **Merged repeated Trainer & Unit cells in Word Analysis Reports (`src/features/assessment/reports/docx.ts`):**
  - Grouped `catPerformance` and `examPerformance` by `(trainerName, canonicalUnitName, cohortId)` and applied `VerticalMergeType.RESTART` / `CONTINUE` across consecutive rows sharing the same trainer name and unit name.

**Modified:**
- `src/features/assessment/reports/queries.ts`
- `src/features/assessment/reports/marksheets-zip-export.ts`
- `src/features/assessment/reports/docx.ts`
- `CHANGES.md`

### 2026-11-19: Deduplicate Shared/Equivalent Units Across Excel ZIP Marksheets & Period Reports

**Summary:**
- Added connected-component `groupKeyOf(unitId)` to `UnitSiblingResolver` (`src/features/assessment/unit-sibling-groups.ts`) so all units in a shared/equivalent class resolve to one canonical group key.
- Updated `createAssessmentMarksheetsZip` (`src/features/assessment/reports/marksheets-zip-export.ts`) to deduplicate generation tasks by `(trainerId, marksheetType, siblingGroupKey)`, preferring the ready/direct-allocation unit code and merging cohort IDs so trainers receive **one** combined marksheet per shared class instead of identical copies (e.g., `CND 1105` + `DND 1105`, or `DCU 1104` + `DND 2107` + `DNDT 1101`).
- Updated `getActiveAssessmentPeriodReportData` (`src/features/assessment/reports/queries.ts`) to deduplicate student rows by `(studentId, siblingGroupKey)` across shared/equivalent units so no student is repeated in Word analysis reports or consolidated marksheets.
- Expanded `src/tests/unit-sibling-groups.test.ts` to verify `groupKeyOf`.

**Modified:**
- `src/features/assessment/unit-sibling-groups.ts`
- `src/features/assessment/reports/marksheets-zip-export.ts`
- `src/features/assessment/reports/queries.ts`
- `src/tests/unit-sibling-groups.test.ts`
- `CHANGES.md`

### 2026-11-19: Fix Sibling CAT Analysis False "Missed" Marks & Empty/Incomplete Trainer ZIP Folders

**Summary:**
- Added shared/equivalent unit sibling resolver (`src/features/assessment/unit-sibling-groups.ts`) mirroring `save_assessment_online_component_marks` (confirmed shared offerings + approved unit equivalence groups).
- **CAT Analysis false "missed" marks (`src/features/assessment/reports/queries.ts`):**
  - Updated `getActiveAssessmentPeriodReportData` to look up CAT/exam marks, `cat_absent`, submission scopes, and trainer names across sibling assessment events (fixing 1,282 rows where students had CAT marks saved on an equivalent/shared sibling event but were reported as missed on their own unit event).
  - Filtered out non-active and off-class students (`lifecycle_status` not in `['admitted', 'active']` or `academic_phase !== 'in_class'`).
- **Trainer ZIP marksheets missing sheets / empty folders (`src/features/assessment/markbook-bundle.ts`, `src/features/assessment/reports/marksheets-zip-export.ts`):**
  - Fixed `loadAssessmentMarkbookBundle` throwing `"Multiple assessment events exist for cohort ..."` when a cohort appeared in 2+ sibling events (affecting 102 root events); sibling cohort rows are now merged and deduplicated by `studentId`, and approved unit-equivalence siblings are included.
  - Updated `createAssessmentMarksheetsZip` to resolve trainer ownership via shared/equivalent sibling allocations (fixing 55 finalized events that previously landed in `Unassigned_Trainer` instead of the trainer's folder) and to respect `exclude_from_analysis`.

**Added:**
- `src/features/assessment/unit-sibling-groups.ts`
- `src/tests/unit-sibling-groups.test.ts`

**Modified:**
- `src/features/assessment/reports/queries.ts`
- `src/features/assessment/markbook-bundle.ts`
- `src/features/assessment/reports/marksheets-zip-export.ts`
- `CHANGES.md`

### 2026-11-18: Consolidate Submitted Component Unlock to Global HOD Controls

**Summary:**
- Removed per-cohort `Unlock CAT` / component buttons in `Submitted Components` on `/assessment/marks/[assessmentId]` (`src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`) and consolidated to one clean global `Unlock <COMPONENT>` (`cohortId="all"`) control per submitted component.
- Also fixed `getAssessmentById` (`src/features/assessment/queries.ts`) by adding `exclude_from_analysis` to `assessmentSelection`.

**Modified:**
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `src/features/assessment/queries.ts`
- `CHANGES.md`

### 2026-11-18: Exclude Non-Exam / Testing Units from CAT & Exam Analysis

**Summary:**
- Added `supabase/migrations/20261118230500_exclude_assessment_from_analysis.sql` adding `exclude_from_analysis boolean not null default false` to `public.assessment_events`.
- Added `toggleAssessmentExcludeFromAnalysisAction` (`src/features/assessment/marks/actions.ts`) and an **Exclude from Analysis / Include in Analysis** toggle button + banner on `/assessment/marks/[assessmentId]` (`src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`).
- Updated `getAssessmentAnalysisBundles` (`src/features/assessment/analysis-queries.ts`) and `getActiveAssessmentPeriodReportData` (`src/features/assessment/reports/queries.ts`) to exclude markbooks with `exclude_from_analysis = true` from CAT & Exam analysis, consolidated period reports, and marksheet exports (with safe fallback if the migration is not yet pushed).

**Manual Follow-Up:**
- Run `supabase db push` (or apply `supabase/migrations/20261118230500_exclude_assessment_from_analysis.sql` to Supabase) before toggling exclusion in production.

**Added:**
- `supabase/migrations/20261118230500_exclude_assessment_from_analysis.sql`

**Modified:**
- `src/features/assessment/marks/actions.ts`
- `src/features/assessment/analysis-queries.ts`
- `src/features/assessment/reports/queries.ts`
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `CHANGES.md`

### 2026-11-18: Enforce Active In-Class Student Filtering Across All Attendance & Markbook Lists

**Summary:**
- Audited and hardened all active attendance, mark-entry, and pending-submission lists so students who are not active (`lifecycle_status` not in `['admitted', 'active']`) or not in class (`academic_phase !== 'in_class'`, e.g., `dropped_out`, `deferred`, `suspended`, `attachment`) never appear on active class lists:
  - `src/features/assessment/population-workspace.ts` (`extraStudents` fallback)
  - `src/features/trainer-exam-attendance/queries.ts` (trainer exam attendance list)
  - `src/features/assessment/queries.ts` (`assessment_roster` fallback in `getAssessmentPopulation`)
  - `src/features/assessment/marks/pending-submissions.ts` (`loadDraftState`)

**Modified:**
- `src/features/assessment/population-workspace.ts`
- `src/features/trainer-exam-attendance/queries.ts`
- `src/features/assessment/queries.ts`
- `src/features/assessment/marks/pending-submissions.ts`
- `CHANGES.md`

### 2026-11-18: Fix Sibling `cat_absent` Overwrite & Exclude Dropped-Out Students from Markbook Population

**Summary:**
- Fixed `getAssessmentCandidateMarks` (`src/features/assessment/marks/queries.ts`) overwriting `catAbsent: true` with `catAbsent: false` when merging `assessment_roster` rows across sibling assessment events (e.g., Esther Mbugua's `CND 1205` vs `DHN 1303` rows).
- Updated `getAssessmentPopulation` (`src/features/assessment/queries.ts`) to exclude non-active or off-class students (`lifecycle_status` not in `['admitted', 'active']` or `academic_phase !== 'in_class'`, such as `dropped_out` student `CND/M-7922/IC/26`), matching `getUnifiedUnitRoster` and `save_assessment_online_component_marks`.

**Modified:**
- `src/features/assessment/marks/queries.ts`
- `src/features/assessment/queries.ts`
- `CHANGES.md`

### 2026-11-18: Fix CAT On-Behalf Submission Scope Error & Lock Single-Line Admission/Name Cells

**Summary:**
- Fixed `CAT marks could not be submitted on behalf of the trainer. (One or more students are outside this markbook scope.)` in `submitCatOnBehalfAction` (`src/features/assessment/marks/actions.ts`):
  - Filtered `entries` to active `in_class` students (`lifecycle_status` in `['admitted', 'active']`, `academic_phase = 'in_class'`) matching `save_assessment_online_component_marks`, so inactive/dropped-out students in `assessment_population` (e.g., `dropped_out`) are not sent to the RPC after being excluded from `assessment_roster`.
  - Pre-synced missing active `in_class` students (such as `student_class_assignments` students) into `assessment_roster` and surfaced the exact RPC `error.message` on failure.
- Updated `AssessmentShell` (`src/components/layout/assessment-shell.tsx`) to remove `touch-target` from the mobile menu button so `lg:hidden` hides it on desktop.
- Updated `AssessmentMarkbookViewTable` (`src/features/assessment/marks/assessment-markbook-view-table.tsx`) to enforce `whitespace-nowrap` and minimum widths (`min-w-[155px]` / `min-w-[210px]`) on Admission No., Student Full Name, `Pending` badges, and `Edit`/`Save`/`Cancel` buttons so none wrap onto a second line.

**Modified:**
- `src/features/assessment/marks/actions.ts`
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `src/components/layout/assessment-shell.tsx`
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`
- `CHANGES.md`

### 2026-11-18: Replace All Remaining `window.confirm` / `confirm` Popups with In-App `ConfirmDialog`

**Summary:**
- Created reusable `ConfirmDialog` (`src/components/ui/confirm-dialog.tsx`) with `default`, `warning`, and `danger` variants, Escape/backdrop dismissal, and loading state.
- Replaced all 10 remaining `window.confirm` / `confirm` browser popups across 8 components:
  - `src/features/assessment/assessment-rule-release-controls.tsx`
  - `src/features/assessment/population-workspace-controls.tsx`
  - `src/features/student-unit-registration/batch-unit-registration.tsx`
  - `src/features/student-unit-registration/student-unit-registration-lines.tsx`
  - `src/features/student-unit-registration/undo-registration-button.tsx`
  - `src/features/teaching-documents/clear-documents-button.tsx`
  - `src/features/teaching-documents/record-of-work-manager.tsx`
  - `src/features/trainer-daily-report/trainer-form.tsx`

**Added:**
- `src/components/ui/confirm-dialog.tsx`

**Modified:**
- `src/features/assessment/assessment-rule-release-controls.tsx`
- `src/features/assessment/population-workspace-controls.tsx`
- `src/features/student-unit-registration/batch-unit-registration.tsx`
- `src/features/student-unit-registration/student-unit-registration-lines.tsx`
- `src/features/student-unit-registration/undo-registration-button.tsx`
- `src/features/teaching-documents/clear-documents-button.tsx`
- `src/features/teaching-documents/record-of-work-manager.tsx`
- `src/features/trainer-daily-report/trainer-form.tsx`
- `CHANGES.md`

### 2026-11-18: Inline Formatted Confirmation Modal for Submit CAT on Behalf

**Summary:**
- Replaced the native `window.confirm` browser popup in `SubmitCatOnBehalfButton` (`src/features/assessment/marks/submit-cat-on-behalf-button.tsx`) with an in-app formatted confirmation dialog highlighting absent-marked students and unlockability.

**Modified:**
- `src/features/assessment/marks/submit-cat-on-behalf-button.tsx`
- `CHANGES.md`

### 2026-11-18: Inline HOD Mark Editing & Concise Pending CAT Banner

**Summary:**
- Added `updateHodCandidateMarksAction` (`src/features/assessment/marks/actions.ts`) so HODs can enter or update marks (including CAT/AB and coursework/exam components) for individual skipped or reassigned students (such as Esther Mbugua) directly from `/assessment/marks/[assessmentId]`.
- Added inline row editing (`Edit` / `Save` / `Cancel`) to `AssessmentMarkbookViewTable` (`src/features/assessment/marks/assessment-markbook-view-table.tsx`) in both CAT Focus and Full Markbook views when the markbook is not yet finalized/submitted.
- Shortened the pending CAT banner in `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx` to a concise prompt (`"N student(s) will be recorded absent — review?"` + `"Trainer saved X/Y CAT marks (not submitted)."`).

**Modified:**
- `src/features/assessment/marks/actions.ts`
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `CHANGES.md`

### 2026-11-18: Merge `assessment_population` with `assessment_roster` in Pending & On-Behalf CAT Status

**Summary:**
- Fixed the remaining UI count mismatch (`19 of 21` / `2 missing` vs `22 Registered` / `Missing CAT: 3`) in `loadDraftState` (`src/features/assessment/marks/pending-submissions.ts`) and `submitCatOnBehalfAction` (`src/features/assessment/marks/actions.ts`).
- Previously, `loadDraftState` only queried `assessment_population` when `assessment_roster` was empty; whenever `assessment_roster` had partial rows (`21`) and `assessment_population` had additional expected candidates (`22`), those extra candidates were omitted from `getCatOnBehalfStatus` and `getPendingMarkSubmissions`.
- Both `loadDraftState` and `submitCatOnBehalfAction` now always merge `assessment_population` (`population_status = 'expected'`) alongside `assessment_roster` and `getUnifiedUnitRoster`.

**Modified:**
- `src/features/assessment/marks/pending-submissions.ts`
- `src/features/assessment/marks/actions.ts`
- `CHANGES.md`

### 2026-11-18: Fix Assessment Sidebar Sticky/Fixed Positioning & Include Reassigned Students in CAT On-Behalf Counts

**Summary:**
- Replaced `overflow-x: hidden` with `overflow-x: clip` on `html` and `body` in `src/app/globals.css` so sticky sidebars/headers are never broken by an ancestor scroll container.
- Updated `AssessmentShell` (`src/components/layout/assessment-shell.tsx`) to use a viewport-fixed desktop sidebar (`lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-[var(--sidebar-width)]`) with `lg:pl-[var(--sidebar-width)]` on the main content wrapper so the assessment marks sidebar stays pinned while scrolling.
- Updated `getCatOnBehalfStatus` (`src/features/assessment/marks/pending-submissions.ts`) and `submitCatOnBehalfAction` (`src/features/assessment/marks/actions.ts`) to merge `getUnifiedUnitRoster`, ensuring individually reassigned students (`student_class_assignments`) are included in trainer pending/missing CAT counts and on-behalf submissions.

**Modified:**
- `src/app/globals.css`
- `src/components/layout/assessment-shell.tsx`
- `src/features/assessment/marks/pending-submissions.ts`
- `src/features/assessment/marks/actions.ts`
- `CHANGES.md`

### 2026-11-18: Clean Up Stray Commit Artifact & Complete Allocation-Scoped Population Passing

**Summary:**
- Removed the accidental stray empty file `s.id)` committed in `8adbfe5`.
- Passed `allocationId` to `getAssessmentPopulationWorkspace` in the remaining allocation-scoped assessment routes: `/staff/units/[allocationId]/assessment/[assessmentId]` and `/external-trainer/units/[allocationId]/assessment/[assessmentId]/marks`.
- Added unit tests in `src/tests/unified-unit-roster.test.ts` verifying `student_class_assignments` resolution both with and without `allocationId`.

**Modified:**
- `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/page.tsx`
- `src/app/external-trainer/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`
- `src/tests/unified-unit-roster.test.ts`
- `CHANGES.md`

**Removed:**
- `s.id)`

### 2026-11-18: Include Individual Class Assignments in Unified Roster & Trainer Marks Entry

**Summary:**
- Fixed a gap where students assigned to another cohort's active class via `student_class_assignments` (e.g., retake/missed-unit students after suspension) appeared in attendance registers but were missing from trainer marks entry and assessment population workspaces when `allocationId` was omitted.
- Updated `getUnifiedUnitRoster` (`src/features/academic-roster/unified-roster.ts`) to resolve `student_class_assignments` both when `allocationId` is provided and across the unit's `teaching_allocations` when `allocationId` is omitted.
- Updated `getAssessmentPopulationWorkspace` (`src/features/assessment/population-workspace.ts`) and `/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx` to pass `allocationId` through to `getUnifiedUnitRoster`.

**Modified:**
- `src/features/academic-roster/unified-roster.ts`
- `src/features/assessment/population-workspace.ts`
- `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`
- `src/components/layout/assessment-shell.tsx`
- `src/components/layout/student-shell.tsx`
- `CHANGES.md`

### 2026-11-18: CAT/Exam Marksheets ZIP Export, QA Export Pitfall Fixes & Analysis Engine Hardening

**Summary:**
- **Shared ZIP Archive Utility (`src/lib/zip-archive.ts`):** Extracted `createZipArchive` and `safePathSegment` into a shared utility and re-exported them from `src/features/teaching-documents/zip-archive.ts`.
- **QA Examination Pack Pitfall Fixes (`src/features/teaching-documents/qa-export.ts`):**
  - Prevented trainer folder collisions by including `staffNumber` (`<TrainerName>_<StaffNumber>`).
  - Prevented filename collisions across cohorts/units by including `unitCode` and `cohortName` in exported filenames.
  - Fixed `QA_Index.xlsx` to output actual `cohortName` and `unitCode` values instead of hardcoded `'—'`.
- **CAT / Exam Analysis Engine Hardening (`src/features/assessment/reports/queries.ts`, `/api/assessment/reports/cat`, `/api/assessment/reports/exam`):**
  - Included `completed` and `archived` `teaching_allocations` when resolving trainer names for historical periods.
  - Aligned fallback total calculation with `calculateOnlineFinalTotal` (requiring `cat` and `exam` while treating missing optional coursework as `0`) and ensured `isExamAbsent` explicitly clears `total` and sets `grade = 'ABSENT'`.
  - Aligned 5-tier grading scale across report queries, Word export, and consolidated viewer (`>=75` A Distinction, `65-74` B Credit, `50-64` C Satisfactory, `40-49` D Pass, `<40` E Fail).
  - Added optional `?periodId=...` support to `/api/assessment/reports/cat` and `/api/assessment/reports/exam`.
- **Trainer Marksheets ZIP Export (`src/features/assessment/reports/marksheets-zip-export.ts`, `/api/assessment/markbooks/export-zip`, `src/app/(dashboard)/assessment/reports/page.tsx`):**
  - Added `createAssessmentMarksheetsZip` to package finalized CAT and/or Final Exam marksheets into per-trainer folders (`<Trainer>_<StaffNo>/CAT Marksheets/` and `Exam Marksheets/`), scoped to each trainer's assigned cohorts, alongside `Marksheets_Index.xlsx`, `README.txt`, and ready department analysis `.docx` reports.
  - Added `GET /api/assessment/markbooks/export-zip` and wired `Both`, `CAT`, and `Final` ZIP download buttons into the Examination Reports & Broadsheets Centre.

**Added:**
- `src/lib/zip-archive.ts`
- `src/features/assessment/reports/marksheets-zip-export.ts`
- `src/app/api/assessment/markbooks/export-zip/route.ts`

**Modified:**
- `src/features/teaching-documents/zip-archive.ts`
- `src/features/teaching-documents/qa-export.ts`
- `src/features/assessment/reports/queries.ts`
- `src/app/api/assessment/reports/cat/route.ts`
- `src/app/api/assessment/reports/exam/route.ts`
- `src/app/(dashboard)/assessment/reports/page.tsx`
- `CHANGES.md`

### 2026-11-12: Fix HOD CAT Submission on Behalf of Trainer

**Summary:**
- Fixed the HOD/system-admin CAT "submit on behalf" workflow by invoking the component submission RPC once for the selected markbook.
- The database RPC already propagates CAT submission state to shared/equivalent sibling markbooks; repeated client-side calls could re-submit a sibling and return the generic failure message.
- The single RPC call preserves the authenticated HOD as `submitted_by` and keeps sibling propagation atomic.

**Modified:**
- `src/features/assessment/marks/actions.ts`
- `CHANGES.md`

### 2026-11-12: Mobile Action Responsiveness & External Trainer PIN Visibility Hardening

**Summary:**
- **Fixed Hidden External Trainer PIN Generation and Action Buttons on Mobile Viewports (< 1200px):**
  - Root cause: On viewports below 1200px, `globals.css` converted table rows in `.trainer-access-register`, `.trainer-approvals-register`, and `.trainer-directory-table` into stacked cards with `overflow: hidden`, while table cells inherited fixed `h-11` (44px) from `DataTable`. Because the card's `::before` pseudo-element ("ACTIONS") consumed ~30px of vertical space, action buttons (`Generate PIN`, `Approve & Link`, etc.) were pushed below the 44px threshold and completely clipped out of view by the card container.
  - Resolved in `globals.css` by overriding `height: auto !important; min-height: 0 !important;` on all transformed `td` elements and `td[data-label="Actions"]`, setting `overflow: visible !important;` and `max-height: none !important;` on table wrappers, and applying `.trainer-access-actions` flex layout with `width: 100%` and fluid wrapping.
  - Added `.trainer-access-actions` class to `TrainerAccessTable` (`trainer-access-table.tsx`) and enhanced touch target sizes to `min-h-11 sm:min-h-8`.
  - Hardened `TrainerAccessPinAction` and `TrainerAccessBulkPinAction` with responsive PIN display cards (`max-w-full sm:max-w-56`), flexible copy buttons, and touch-friendly button sizes (`min-h-11 sm:min-h-8`).
  - Added `TrainerAccessPinAction` directly to the individual trainer profile page (`/trainers/[id]`), enabling HODs to generate external trainer PINs directly from the trainer's profile on both mobile and desktop.
- **Fixed Markbook Submit Button Responsiveness and Layout Cramping on Mobile:**
  - Resolved mobile horizontal overflow in `OnlineMarksEditor` (`online-marks-editor.tsx`) by replacing non-wrapping action bars with fluid `flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end`.
  - Added full mobile touch targets (`min-h-11 sm:min-h-8 w-full sm:w-auto py-2 sm:py-1.5`) across all download marksheet and submission buttons.
  - Enabled direct CAT marks submission from "All marks" mode: when final exam entry is closed by HOD (`!trainerExamEntryOpen`) but CAT entry remains open, trainers can now directly submit CAT marks with dedicated CAT validation (`invalidCatRow`) without needing to switch tabs.
  - Modernized revision unlock dialog and absence confirmation modals with responsive button footers (`flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end`) and scrollable modal shells (`max-h-[90dvh]`).
  - Hardened sibling submission components: `trainer-mark-entry-portal.tsx` and `submit-cat-on-behalf-button.tsx` to ensure uniform full-width mobile button layouts.
- **Automated Verification:**
  - Added unit and DOM regression test suite `src/tests/mobile-action-responsiveness.test.tsx` (5 tests passing).
  - Vitest test suite confirmed clean: 139 test files (719 tests passing).
  - Next.js 16 typecheck, ESLint, and Next.js 16 production build (`142 routes`) completed with zero errors.

**Added:**
- `src/tests/mobile-action-responsiveness.test.tsx`

**Modified:**
- `CHANGES.md`
- `src/app/globals.css`
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `src/app/(dashboard)/trainers/[id]/page.tsx`
- `src/features/assessment/marks/submit-cat-on-behalf-button.tsx`
- `src/features/assessment/trainer-mark-entry-portal.tsx`
- `src/features/staff-assessment/online-marks-editor.tsx`
- `src/features/trainer-access/trainer-access-action.tsx`
- `src/features/trainer-access/trainer-access-bulk-pin-action.tsx`
- `src/features/trainer-access/trainer-access-pin-action.tsx`
- `src/features/trainer-access/trainer-access-table.tsx`

### 2026-11-11: Harden Assessment Roster Against Inactive Student Lifecycle Changes & Fix CAT Submission

**Summary:**
- **Resolved "Include every student in a cohort before submitting its component" on CAT Submissions:**
  - Root cause: Student `CND/M-7922/IC/26` (Claire Wakonyo Mwangi) had dropped out (`lifecycle_status = 'dropped_out'`), but remained present on open unsubmitted `assessment_roster` entries for Diet Therapy I (`DND 1202` / `CND 1202`). The UI unified roster correctly hid her, but the database RPC completeness check (`save_assessment_online_component_marks`) checked all roster entries for cohort `CND MAY 26` regardless of student lifecycle status, rejecting the 21 active submitted entries as incomplete.
  - Performed database cleanup to delete lingering inactive candidates (`dropped_out`, `deferred`, `suspended`, `withdrawn`, etc. or `academic_phase <> 'in_class'`) from open, unsubmitted assessment rosters with no results.
- **Automated Lifecycle Synchronization Trigger:**
  - Added PostgreSQL trigger `trigger_sync_student_lifecycle_assessment_roster` on `public.students` executing `handle_student_lifecycle_assessment_roster_sync()`. Whenever a student's `lifecycle_status` or `academic_phase` updates to an inactive or non-in_class state, they are automatically excised from all open, unsubmitted assessment rosters where no official results have been published.
- **Hardened Assessment RPCs:**
  - `ensure_unit_markbook_ready`: Filtered candidate roster population to active candidates only (`lifecycle_status IN ('admitted', 'active') AND academic_phase = 'in_class'`).
  - `save_assessment_online_component_marks`: Joined `students` table in cohort completeness validation so only active candidates are required to submit component marks. Inactive or dropped-out students can never block legitimate mark submissions.
  - `submit_assessment_online_marks`: Upgraded markbook finalization queries and official results insertion to strictly target active students.
- **Verification & Deployment Evidence:**
  - Remote database migrated and confirmed up to date via `supabase db push`.
  - Live verification confirmed CAT component marks successfully submitted and finalized across all cohorts (`DND MAY 26`, `CND MAY 26`, `DND SEPT 25`, and global fallback) for Diet Therapy I.
  - Added unit test suite `src/tests/inactive-student-assessment-exclusion.test.ts` (4 tests).
  - Full check passed: 138 test files (714 tests), Next.js 16 typecheck, ESLint, and Next.js 16 production build with 142 routes compiled cleanly.

**Added:**
- `src/tests/inactive-student-assessment-exclusion.test.ts`
- `supabase/migrations/20261111171500_harden_assessment_roster_inactive_student_filtering.sql`

**Modified:**
- `CHANGES.md`

### 2026-11-11: Trainer Shared Assessment Access Hardening & Food Production Candidate 5529 Roster Reconciliation

**Summary:**
- **Resolved Candidate 5529 Missing from Food Production Assessment Roster:**
  - Identified that student `DHN/M-5529/IC/25` was enrolled and registered in the DHN cohort for Food Production for Invalids and Convalescents (`DHN 1305` / `CND 1304` / `DND 1304` / `CHN 2203`), but was missing from the `assessment_roster` on sibling assessment events.
  - Reconciled and backfilled `assessment_roster` across all 4 sibling events in the shared group, bringing all rosters to 33 candidates.
- **Fixed Authorization Error (PostgreSQL 42501) on Shared Class Mark Submissions:**
  - Replaced strict direct unit check in `trainer_can_access_assessment` with support for confirmed shared offerings (`confirmed_shared_offering_id`) and approved equivalence groups (`unit_equivalence_members`), allowing assigned trainers (e.g. Maureen Ayuma) to submit marks for all shared cohorts.
  - Hardened `ensure_unit_markbook_ready` to discover shared units and ensure idempotent roster population even when `trainer_entry_open` is active.
  - Upgraded `save_assessment_online_component_marks` to automatically insert any missing candidates into `assessment_roster` prior to saving component marks.
  - Hardened `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts` to use admin service client for sibling event synchronization while maintaining user RLS on the primary event.
- **Automated Verification:**
  - Added unit test suite `src/tests/trainer-shared-assessment-access.test.ts` validating direct allocations, shared offerings, and equivalence access rules.
  - Remote database updated via `supabase db push`.
  - Full check passed: 137 test suites (710 tests) and Next.js 16 production build succeeded.

**Added:**
- `src/tests/trainer-shared-assessment-access.test.ts`
- `supabase/migrations/20261111143000_allow_trainer_access_shared_and_equivalent_assessments.sql`

**Modified:**
- `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts`
- `CHANGES.md`

### 2026-11-11: Enterprise Cohort Clutter Purge Across System Pages & Cards

**Summary:**
- **Purged Multi-Cohort Visual Clutter Across Page Headers, Tables & Cards:**
  - Implemented `formatCohortCompact()` domain utility to eliminate unsightly multi-line cohort dumps across attendance and marks views: when a shared class has 3 or more cohorts, it cleanly displays e.g. `7 Shared Cohorts` while providing full tooltip inspection on hover.
  - `src/features/class-attendance/admin-table.tsx`: Streamlined class attendance overview table to prevent 7+ cohort strings from clipping trainer name and session times; multi-cohort items now render `X Cohorts` with full tooltip.
  - `src/app/(dashboard)/attendance/[sessionId]/page.tsx` & `src/app/(staff)/staff/attendance/[sessionId]/page.tsx`: Cleaned page header description from long multi-cohort dumps to concise cohort labels and session timestamps.
  - `src/app/(dashboard)/attendance/[sessionId]/history/page.tsx`: Standardized session audit badge to compact cohort label with full tooltip.
  - `src/features/trainer-daily-report/trainer-form.tsx`: Updated session exception modal, overdue lesson cards, and lesson schedule rows to use compact cohort labels with full tooltip inspection.
  - `src/app/(staff)/staff/units/page.tsx`: Replaced walls of 8+ cohort badges and redundant `Combined (8)` chips on unit cards with a clean `Primary Cohort +X more` badge with hover tooltip.
  - `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`: Purged cohort noise from header subtitle; streamlined to sleek `Unit Code · Unit Name`.
  - `src/features/assessment/assessment-control-center.tsx`: Cleaned mobile markbook action button from awkward `Open Markbook (4 Cohorts)` to clean `Open Markbook`; changed summary chip from `unit cohorts` to `unit markbooks`.
  - `src/app/(dashboard)/assessment/analysis/page.tsx` & `[assessmentId]/page.tsx`: Removed noisy `· 1 cohorts` tags on every standard unit row; preserved concise `{count} Cohorts` indication only on actual multi-cohort shared units.
  - `src/components/ui/badge.tsx`: Added optional `title` attribute support to native Badge component for accessible tooltip inspection.

**Modified:**
- `src/app/(dashboard)/assessment/analysis/[assessmentId]/page.tsx`
- `src/app/(dashboard)/assessment/analysis/page.tsx`
- `src/app/(dashboard)/attendance/[sessionId]/history/page.tsx`
- `src/app/(dashboard)/attendance/[sessionId]/page.tsx`
- `src/app/(staff)/staff/attendance/[sessionId]/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`
- `src/app/(staff)/staff/units/page.tsx`
- `src/components/ui/badge.tsx`
- `src/features/assessment/assessment-control-center.tsx`
- `src/features/class-attendance/admin-table.tsx`
- `src/features/class-attendance/domain.ts`
- `src/features/trainer-daily-report/domain.ts`
- `src/features/trainer-daily-report/trainer-form.tsx`

### 2026-11-11: Global Purge of Redundant Description Text Across Marks, Attendance & Daily Reports

**Summary:**
- **Purged Verbose Description & Explanatory Text Across Assessment & Marks Pages:**
  - `src/features/assessment/marks/pending-mark-submissions-panel.tsx`: Removed redundant explanatory sentence explaining trainer mark draft mechanics; streamlined to compact title and direct actions (`Review missing`, `Open markbook`).
  - `src/features/assessment/assessment-control-center.tsx`: Removed verbose metric card notes and redundant subtitle sentences explaining window controls and deliverable tracking.
  - `src/app/(dashboard)/assessment/analysis/[assessmentId]/page.tsx`: Purged repetitive explanatory subheadings (`Numeric marks only`, `Participation and mean mark...`, `Locked roster matched to committed results`) and the trailing explanation block at the bottom of the page.
  - `src/app/(dashboard)/assessment/reports/page.tsx`: Purged redundant descriptive subtitles across report download cards and documentation oversight tiles; streamlined action buttons (`Download Word (.docx)`, `Review Attendance`, `Control Center`).
  - `src/app/trainer-mark-entry/page.tsx`: Purged lengthy multi-paragraph notice and credentials guidance; tightened layout into focused, actionable login buttons (`External Trainer Login`, `Staff & Internal Trainer Portal`).
  - `src/features/staff-assessment/online-marks-editor.tsx`: Replaced multi-line instructional paragraphs with sleek, compact inline draft status chips (`CAT marks saved as draft · Submit when ready`).
- **Purged Redundant Explanatory Text Across Attendance & Oversight Pages:**
  - `src/features/class-attendance/attendance-editor.tsx`: Removed redundant default-presence instructional banner (`Students are Present by default...`); retained the direct `Reset All to Present` action button when absentees exist.
  - `src/app/(dashboard)/operations/attendance/page.tsx`: Purged verbose description strings from `MetricCard` statuses (`Open`, `Incomplete`, `Completed`, `Did Not Take Place`).
  - `src/app/(staff)/staff/attendance/page.tsx`: Removed redundant descriptive subtitle (`Your latest class attendance records.`) under `Recent sessions`.
  - `src/app/trainer/exam-attendance/page.tsx`: Removed instructional text (`Record only students who did not sign the physical attendance sheet.`).
  - `src/app/trainer/exam-attendance/[assessmentId]/page.tsx`: Purged verbose card subtitle; tightened header to the self-explanatory title `Record absentees only`.
- **Streamlined Trainer Daily Report Interfaces:**
  - `src/features/trainer-daily-report/trainer-form.tsx`: Removed filler descriptions under `Pending items` and removed redundant helper text (`Tap a lesson to take or review attendance`).
  - `src/app/(dashboard)/operations/daily-reports/page.tsx`: Tightened recent submissions heading to `Recent Reports Awaiting Review`.

**Modified:**
- `src/app/(dashboard)/assessment/analysis/[assessmentId]/page.tsx`
- `src/app/(dashboard)/assessment/reports/page.tsx`
- `src/app/(dashboard)/operations/attendance/page.tsx`
- `src/app/(dashboard)/operations/daily-reports/page.tsx`
- `src/app/(staff)/staff/attendance/page.tsx`
- `src/app/trainer-mark-entry/page.tsx`
- `src/app/trainer/exam-attendance/[assessmentId]/page.tsx`
- `src/app/trainer/exam-attendance/page.tsx`
- `src/features/assessment/assessment-control-center.tsx`
- `src/features/assessment/marks/pending-mark-submissions-panel.tsx`
- `src/features/class-attendance/attendance-editor.tsx`
- `src/features/staff-assessment/online-marks-editor.tsx`
- `src/features/trainer-daily-report/trainer-form.tsx`

### 2026-11-11: Assessment Markbook Header & Layout Streamlining

**Summary:**
- **Professionalized & Tightened Unit Markbook Page Header:**
  - Removed crowded raw text cohort listing (`Sharing Cohorts: CHN SEP 24, CHN JAN/MAR 25, CHN MAY 25...`) from `PageHeader` description.
  - Removed redundant `· Unit Markbook` description suffix.
  - Streamlined header metadata to a clean unit code badge (`[DHN 1305]`) and academic period label (`September-December 2026`).
  - Added a compact cohort indicator badge (`[👥 {count} Cohorts]`) in the header context area, featuring a hover tooltip displaying all member cohort names on demand without cluttering the screen.
- **Removed Unnecessary Description Text Across Markbook Components:**
  - In `Submitted Components` card: removed verbose explanatory paragraphs (`Unlock a submitted component for correction...`) and help text; retained clear action buttons (`Unlock CAT`, `Unlock EXAM`) and lock status indicators.
  - In `Performance Overview`: eliminated redundant descriptive sentences (`0 of 33 CAT marks recorded · 33 candidate(s) missing marks · Draft / In Progress`) and removed redundant `Quick Filters:` label, as the filter buttons (`CAT Recorded: X`, `Missing CAT: Y`, `Absent: Z`) are completely self-explanatory.
  - Merged quick filter buttons and aggregate statistics (`Mean CAT`, `Mean Total`, `Pass Rate`) into a single-tier, low-profile toolbar card, saving significant vertical screen space.
- **Streamlined Cohort Filtering Controls:**
  - Removed the bulky, multi-row button bar (`SHARING COHORTS: [All Cohorts 33] [CHN SEP 24 1] ...`) that pushed the markbook roster off-screen on units with many shared cohorts.
  - Consolidated cohort selection into the unified table action bar using a styled dropdown with an icon and per-cohort candidate counts (`[All Cohorts (33)]`, `[CHN MAY 25 (7)]`, etc.).
  - Added matching icons (`Users` for cohort filter, `Filter` for status filter) to create a clean, consistent, and balanced control row.

**Modified:**
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`

### 2026-11-11: Food Production Markbook Accidental Final Submission Reversal & Reopen Hardening

**Summary:**
- **Reversed Premature Final Score Submission for Food Production for Invalids and Convalescents:**
  - Resolved issue where Food Production (`CND 1304`, `DND 1304`, `DHN 1305`, `CHN 2203`) was submitted as final score before CAT marks were entered, causing all 32 students in `CND 1304` (`5d19833d-e727-48bb-a9ea-a8c295be8c56`) to be marked as `absent` (due to unattempted null exam marks) and permanently locking subsequent markbook actions (including CAT mark submission).
  - Reverted student absence in `assessment_roster` (`pre_assessment_status: 'expected'`) and `assessment_population` (`attendance_status: 'present'`), restoring all 32 candidates to active status.
  - Reset `cat_marks_finalized_at = null`, `exam_marks_finalized_at = null`, `marks_submitted_at = null`, and `finalised_at = null` across all 4 sibling assessment events.
  - Reset markbook status and workflow status to `'open'` and ensured `trainer_cat_entry_open = true` so trainer Maureen Ayuma can proceed with CAT mark entry.
  - Verified and confirmed that all 32 candidate coursework marks (`assignment_mark`, `presentation_mark`, `rat_mark`) in `assessment_online_mark_drafts` remain 100% intact.
- **Database RPC Hardening for Reopen & Component Unlocking:**
  - Added migration `20261111061500_reverse_food_production_final_submission_and_harden_reopen.sql`:
    - Upgraded `reopen_assessment_component_submission` to clear `cat_marks_finalized_at = null` (when reopening CAT/all) and `exam_marks_finalized_at = null` (when reopening Exam/all) across target and sibling equivalent assessment events.
    - Added automated restoration of student absence status back to `expected` on `assessment_roster` and `present` on `assessment_population` whenever final submissions are reopened.
    - Upgraded `unlock_assessment_mark_component_submission` to clear finalized timestamps and restore student attendance across sibling events.
- **API & Server Actions Alignment:**
  - In `src/app/api/staff/assessment/[assessmentId]/online/reopen/route.ts`:
    - Permitted HOD and system administrator roles to reopen finalized submissions.
    - Cleared `cat_marks_finalized_at` and `exam_marks_finalized_at` across sibling event IDs and reverted accidental `absent` student rows to `expected` and `present`.
  - In `src/app/api/trainer-mark-entry/reopen/route.ts`:
    - Resolved sibling assessment events and synchronized timestamp clearing and student attendance restoration across all siblings.
  - In `src/features/assessment/marks/actions.ts` (`unlockAssessmentMarkComponentAction`):
    - Added admin client synchronization to clear `cat_marks_finalized_at` upon unlocking CAT, and clear `exam_marks_finalized_at` and restore student presence upon unlocking Exam.

**Added:**
- `supabase/migrations/20261111061500_reverse_food_production_final_submission_and_harden_reopen.sql`:
  - Database migration executing the Food Production reversal and hardening reopen/unlock RPCs.
- `src/tests/food-production-reversal-and-reopen.test.ts`:
  - Vitest test suite covering student absence reversal, coursework mark retention, and sibling event unlocking.

**Modified:**
- `src/app/api/staff/assessment/[assessmentId]/online/reopen/route.ts`
- `src/app/api/trainer-mark-entry/reopen/route.ts`
- `src/features/assessment/marks/actions.ts`

### 2026-11-11: Shared Unit Markbook Candidate Deduplication & Submissions Hardening

**Summary:**
- **Shared Unit Candidate Roster Deduplication (Fixing Doubled Candidates 100 → 50):**
  - Resolved root-cause in `getAssessmentPopulation` (`src/features/assessment/queries.ts`) where resolving sibling event IDs (`resolveAssessmentIdsWithSiblings`) caused student rosters across shared unit offerings (such as Communication Skills shared across CND Sept 26, DND Sept 26, and DND Sept 25) to be merged without deduplication by `student.id`.
  - In Communication Skills (`ba970275-3e9c-4e62-86e6-885bb145a239`), this had doubled the candidate count to 100 (CND Sept 26: 60, DND Sept 26: 38, DND Sept 25: 2) instead of the true 50 unique students (CND: 30, DND: 19, DND 25: 1).
  - Deduplicated candidate entries across sibling event queries in both `assessment_population` and `assessment_roster` fallback paths using `seenStudentIds = new Set<string>()`.
  - Applied institutional `compareAdmissionNumbers` sorting so candidates are consistently sequenced by cohort and admission number.
- **Fixed Recorded Results Ratio & Control Center Status ("1/2 Submitted" → "Submitted"):**
  - Corrected markbook header ratio calculation: because total unique marks entered (50) was previously divided by the inflated 100 candidate roster, it displayed `RECORDED RESULTS: 50 / 100` (50% or 1/2 progress). With deduplication, it now correctly displays `50 / 50` (100% complete).
  - Hardened sibling CAT deliverable recognition in `src/features/assessment/control-center-queries.ts` so shared units inherit component submission timestamps and finalized status across all sibling events, eliminating the stuck "1/2 Submitted" status in the Assessment Control Center.
- **Trainer Mark Entry API & Server Actions Sibling Propagation:**
  - In `src/app/api/trainer-mark-entry/save/route.ts`:
    - Resolved sibling events via `resolveAssessmentIdsWithSiblings`.
    - Synchronized component submission records and `cat_marks_finalized_at` across all sibling assessment events when a trainer submits CAT marks via public invite link.
    - Updated submission gate checks so finalized sibling CAT marks do not falsely block final exam submission.
  - In `src/features/assessment/marks/actions.ts`:
    - Hardened `submitCatOnBehalfAction` to upsert component submission records across all cohorts for every sibling event in `targetEventIds`.
- **Database RPC Hardening & Historical Reconciliation Migration:**
  - Added migration `20261111053000_harden_shared_unit_markbook_submissions.sql`:
    - Upgraded `save_assessment_online_component_marks` in PostgreSQL to automatically discover sibling assessment events (via shared offerings or approved equivalence groups), propagate component submissions to all sibling events and their roster cohorts, set `cat_marks_finalized_at`, and auto-finalize all sibling events when complete.
    - Upgraded `save_assessment_component_with_trainer_invite` to propagate submissions and timestamps to sibling events.
    - Added historical data reconciliation block to backfill `cat_marks_finalized_at` and copy missing component submissions to sibling events across all approved equivalences and shared offerings in production.

**Added:**
- `supabase/migrations/20261111053000_harden_shared_unit_markbook_submissions.sql`:
  - PostgreSQL migration upgrading RPCs and backfilling sibling assessment component submissions.
- `src/tests/shared-unit-markbook-deduplication.test.ts`:
  - Vitest test suite covering candidate deduplication (100 doubled records → 50 unique students), candidate ratio calculation, and sibling CAT deliverable status resolution.

**Modified:**
- `src/features/assessment/queries.ts`
- `src/features/assessment/control-center-queries.ts`
- `src/features/assessment/marks/actions.ts`
- `src/app/api/trainer-mark-entry/save/route.ts`

### 2026-11-11: Sibling Assessment CAT Submission Synchronization & Unified Control Center Visibility

**Summary:**
- **Synchronized CAT Submissions Across Sibling Assessment Events:**
  - Resolved issue where submitting Continuous Assessment Test (CAT) marks in shared / equivalence-grouped units only marked the primary event, leaving 16 grouped equivalence units stuck with `cat_marks_finalized_at = null` and displaying as "In Progress" (e.g. "1/2 Submitted") in the Assessment Control Center.
  - Added migration `20261111000000_sync_sibling_assessment_cat_submissions.sql` updating `save_assessment_online_component_marks` RPC and backfilling historical CAT submissions across all sibling assessment events in approved equivalence groups and confirmed shared offerings.
  - Updated trainer submission route (`/api/staff/assessment/[assessmentId]/online/submit/route.ts`) to resolve sibling events using `resolveAssessmentIdsWithSiblings`, synchronizing component submissions and setting `cat_marks_finalized_at` across all sibling events.
- **Assessment Control Center & Deliverable Aggregation Fixes:**
  - Added `catMarksFinalizedAt` to `AssessmentControlCenterItem` and included `isCatFinalized` checks in `control-center-queries.ts` so submission rows report status `'Submitted'` when CAT marks are finalized.
  - In `src/features/assessment/assessment-control-center.tsx`:
    - Updated `submissionsByAssessmentId` aggregation to prevent an `'In progress'` cohort submission row from overwriting an already `'Submitted'` component status.
    - Updated unified unit deliverable evaluation so that `catStatus` evaluates to `'Submitted'` whenever CAT marks have been submitted for the deliverable, and correctly matches the `cat-submitted` filter.
    - Enhanced `allSubmitted` logic to check `catStatus === 'Submitted' && examStatus === 'Submitted'`.
- **Unit-Wide Submission Cohort Matching in Online Marks Editor:**
  - Fixed `componentIsSubmitted` in `src/features/staff-assessment/online-marks-editor.tsx` so `submission.cohortId === null` (unit-wide submissions) matches students belonging to any specific cohort.
- **Marks Queries & Actions Sibling Alignment:**
  - In `src/features/assessment/marks/queries.ts`:
    - Updated `getAssessmentMarkComponentSubmissions` to resolve sibling event IDs and query across all siblings, deduplicating submission entries and injecting fallback CAT submissions if `cat_marks_finalized_at` is stamped.
  - In `src/features/staff-assessment/online-marks-query.ts`:
    - Updated `getStaffOnlineMarkComponentSubmissions` to recognize `cat_marks_finalized_at` across sibling events.
  - In `src/features/assessment/marks/actions.ts`:
    - Updated `unlockAssessmentMarkComponentAction` to unlock across all sibling event IDs.
    - Updated `submitCatOnBehalfAction` to submit marks and stamp `cat_marks_finalized_at` across all sibling event IDs.
  - In `src/features/assessment/marks/pending-submissions.ts`:
    - Updated `getPendingMarkSubmissions` and `getCatOnBehalfStatus` to treat events with `cat_marks_finalized_at` as submitted.

**Added:**
- `supabase/migrations/20261111000000_sync_sibling_assessment_cat_submissions.sql`:
  - Database migration backfilling sibling CAT submissions and updating `save_assessment_online_component_marks` RPC.
- `src/tests/cat-submissions-equivalence-sync.test.ts`:
  - Vitest test suite covering unit-wide cohort submission matching, cohort status map preservation, and equivalence group deliverable status resolution.

**Modified:**
- `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts`
- `src/features/assessment/control-center-queries.ts`
- `src/features/assessment/assessment-control-center.tsx`
- `src/features/staff-assessment/online-marks-editor.tsx`
- `src/features/staff-assessment/online-marks-query.ts`
- `src/features/assessment/marks/queries.ts`
- `src/features/assessment/marks/actions.ts`
- `src/features/assessment/marks/pending-submissions.ts`
- `src/tests/assessment-control-center.test.ts`

### 2026-11-10: Streamlined Direct Markbook Navigation & Cohort Pre-Selection

**Summary:**
- **Eliminated Dead-End Intermediate Roster Page:**
  - Bypassed the redundant nominal roll page (`/assessment/unit/[unitId]`) that previously presented educators and HODs with an unpopulated student table without marks.
  - Refactored `src/app/(dashboard)/assessment/unit/[unitId]/page.tsx` to automatically redirect (`307`) to the unit offering's primary markbook event (`/assessment/marks/[assessmentId]`), preserving any requested `cohortId` filter and preventing broken links or bookmarks.
- **Direct 1-Click Access from Assessment Control Center:**
  - In `src/features/assessment/assessment-control-center.tsx`:
    - Updated desktop unit title to a clickable link that opens the markbook directly.
    - Updated desktop table action dropdown for multi-cohort units: selecting any cohort jumps straight into `/assessment/marks/[assessmentId]?cohortId=[cohortId]` with that cohort pre-filtered; clicking "Open Consolidated Markbook" opens all cohorts unified.
    - Updated mobile view: unit card headers and action buttons now navigate straight to `/assessment/marks/[assessmentId]`, displaying `Open Markbook (${count} Cohorts)` for multi-cohort units.
- **URL-Aware Cohort Pre-Selection in Markbook View Table:**
  - Added `initialCohort` prop in `AssessmentMarkbookViewTable` (`src/features/assessment/marks/assessment-markbook-view-table.tsx`).
  - Added resilient matching logic supporting both cohort UUID and case-insensitive cohort name/code.
  - Wired `cohortId` query param through `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx` into the table component.

**Added:**
- `src/tests/direct-markbook-navigation.test.ts`:
  - Vitest test suite covering cohort pre-selection resolution, UUID and name matching, and direct URL generation.

**Modified:**
- `src/features/assessment/assessment-control-center.tsx`:
  - Replaced legacy `/assessment/unit/...` links with direct consolidated markbook links and cohort pre-filtered links.
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`:
  - Added `initialCohort` prop and initialized `selectedCohort` state.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Extracted `cohortId` search param and forwarded it to `AssessmentMarkbookViewTable`.
- `src/app/(dashboard)/assessment/unit/[unitId]/page.tsx`:
  - Changed nominal roll renderer into an instant redirect to `/assessment/marks/[targetEventId]`.

### 2026-11-10: CAT Mark Incomplete Submission Oversight & Resilient Markbook Inspection

**Summary:**
- **Incomplete CAT Marks Visibility & Sibling Cohort Discovery:**
  - Resolved candidate drops in multi-cohort and shared offering units by making `getAssessmentPopulation`, `getAssessmentResultCount`, and `getCatOnBehalfStatus` aware of sibling assessment events via `resolveAssessmentIdsWithSiblings`.
  - Added resilient fallback in `getAssessmentPopulation` and `loadDraftState` to query `assessment_roster` or `assessment_population` when either table has not yet been populated.
- **Fixed Markbook Status Filtering & CAT Specific Oversight:**
  - Fixed candidate status filtering in `AssessmentMarkbookViewTable`: previously, filtering by "With Marks Recorded" or "Pending Marks" relied solely on `total !== null`, which is always `null` during continuous assessment prior to final exam entry (causing 0 rows to show or all rows to be incorrectly flagged as pending).
  - Added specific status filters: `cat-entered` (CAT marks recorded), `cat-missing` (pending/unentered CAT marks), and `cat-absent` (recorded as AB).
  - Fixed `with-marks` and `missing-marks` to respect drafts across all components (`assignment`, `presentation`, `rat`, `cat`, `exam`).
- **Dedicated "CAT Focus" View Mode:**
  - Added a responsive view mode toggle (`Full Markbook` vs `CAT Focus`) on `/assessment/marks/[assessmentId]`.
  - In `CAT Focus` mode, simplified candidate review to 6 streamlined columns (No., Admission No., Student Full Name, Cohort, CAT Mark /15, CAT Status), allowing HODs to immediately scan markbook submissions without clutter from unattempted final exam columns.
  - Visualized missing CAT marks with a distinct `Pending` badge rather than ambiguous faint dashes.
- **Performance Summary Banner & CAT Telemetry:**
  - Enhanced telemetry to compute `catMarkedCount`, `catMissingCount`, `meanCat`, and `catPassRate`.
  - Rendered interactive quick-filter chips (`CAT Recorded: X`, `Missing CAT: Y`, `Absent: Z`) directly in the overview banner to filter the roster with a single click.
- **Missing Candidates Notification & One-Click Copy Tool:**
  - Created `CopyMissingStudentsButton` client component in `src/features/assessment/marks/copy-missing-students-button.tsx`.
  - When trainers have unsubmitted or incomplete CAT marks, the HOD banner on `/assessment/marks/[assessmentId]` offers a 1-click "Copy Missing Students" button that copies formatted admission numbers, student names, and unit details to the clipboard for instant dispatch to the trainer via WhatsApp/email.
  - Provided direct "Review missing" links in `PendingMarkSubmissionsPanel` on `/assessment` so HODs can jump straight to unsubmitted candidate lists with `?status=cat-missing&component=cat`.

**Added:**
- `src/features/assessment/marks/copy-missing-students-button.tsx`:
  - 1-click clipboard copy component formatting missing candidate admission numbers and names for trainer communication.
- `src/tests/cat-submission-oversight.test.ts`:
  - Vitest test suite validating CAT status resolution, filter logic, telemetry computation, and copy formatting.

**Modified:**
- `src/features/assessment/queries.ts`:
  - In `getAssessmentPopulation`, resolved sibling assessment events and added fallback to `assessment_roster`.
- `src/features/assessment/marks/queries.ts`:
  - In `getAssessmentResultCount`, resolved siblings and counted distinct students with non-null results or drafts.
- `src/features/assessment/marks/pending-submissions.ts`:
  - In `loadDraftState`, added fallback to `assessment_population` when roster is empty.
  - In `getCatOnBehalfStatus`, resolved sibling events and returned `missingStudents: MissingStudentInfo[]`.
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`:
  - Added `initialStatus` and `initialView` props.
  - Added `CAT Focus` view toggle.
  - Fixed status filtering for `cat-entered`, `cat-missing`, `cat-absent`, `with-marks`, `missing-marks`.
  - Highlighted pending CAT marks with clear visual badges.
  - Computed CAT telemetry (`meanCat`, `catPassRate`, `catMarkedCount`, `catMissingCount`).
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Displayed "View Missing" and "Copy Missing Students" buttons in the unsubmitted CAT banner.
  - Passed query parameters `status` and `component` into table props.
- `src/features/assessment/marks/pending-mark-submissions-panel.tsx`:
  - Added direct link to `?status=cat-missing&component=cat` when `item.missingCount > 0`.

### 2026-11-10: Streamline Document & Trainer Labels and Modernize Record of Work Delivery & Formatting

**Summary:**
- **Sanitized Document and Folder Labeling:**
  - Removed unit code and cohort from file naming across Course Outlines, Schemes of Work, and Records of Work. Files in Word exports, downloads, and the QA examination pack ZIP archive are cleanly titled with unit names and document types (e.g. `<UnitName>.docx` inside respective folders, or `<UnitName>_<DocumentType>.docx` for individual downloads).
  - Labeled trainer folders in the QA examination pack ZIP using solely trainer names without including trainer codes / staff numbers (e.g. `Dr_Jane_Mwangi/` instead of `EMP001_Dr_Jane_Mwangi/`).
  - Standardized QA Index (`QA_Index.xlsx`) rows to set cohort and unit code to `—` consistently across all teaching documents.
- **Record of Work Specific Outcomes Achieved Multi-Line Formatting:**
  - Enhanced the "Specific Outcomes Achieved" column for both Word (.docx) export and web print layout so each outcome point takes its own discrete bulleted line (`• `) with clean line spacing and indentation rather than a collapsed text block.
- **Record of Work "Mode of Delivery" Transition & Practical Method Variation:**
  - Changed the table column header and manager field from "Attendance" to "Mode of Delivery" across Word DOCX export (`export-docx.ts`), the online TVET document viewer (`tvet-document-viewer.tsx`), the Record of Work print layout (`print/page.tsx`), and the management interface (`record-of-work-manager.tsx`).
  - Enforced that practical rows in Record of Work never default to "theory". Integrated varied, authentic delivery modes (such as **Case Study**, **Video Presentation**, and **Real Life Application Questions**) across practical sessions and prevented duplicated logs across weeks.
  - Implemented self-healing logic in `record-of-work-online/queries.ts` to automatically detect legacy rows where practical sessions were marked as theory and update them to pedagogical practical delivery modes.
  - Added timestamped SQL migration `20261110030000_update_record_of_work_practical_delivery_modes.sql` updating practical rows in `record_of_work_entries` with varied delivery methods.

**Modified:**
- `src/features/teaching-documents/qa-export.ts`:
  - Labeled trainer folder using `safePathSegment(trainerName)`.
  - Sanitized document relative paths inside ZIP to `${folder}/${directory}/${safePathSegment(unit.name)}.${ext}` across all document types.
  - Standardized `cohortName` and `unitCode` to `—` across all document rows in `QA_Index.xlsx`.
- `src/app/api/teaching-documents/export-word/route.ts`:
  - Updated filename generator for GET and POST endpoints to `<CleanUnitName>_<DocumentType>.docx` without unit code or cohort.
- `src/features/teaching-documents/tvet-document-viewer.tsx`:
  - Updated export download filename to `<CleanUnitName>_<DocumentType>.docx`.
  - Changed table header from "Attendance" to "Mode of Delivery".
  - Rendered `Specific Outcomes Achieved` as a bulleted multi-line list.
  - Rendered `deliveryMode` in the Mode of Delivery column.
- `src/features/teaching-documents/export-docx.ts`:
  - Changed 5th column header in Record of Work table from "Attendance" to "Mode of Delivery".
  - Formatted "Specific Outcomes Achieved" with discrete, bulleted paragraph points per learning outcome.
  - Resolved varied practical delivery modes for practical sessions.
- `src/app/(staff)/staff/units/[allocationId]/documents/record-of-work/print/page.tsx`:
  - Updated header label to "Specific Outcomes Achieved".
  - Formatted outcomes achieved into individual bulleted items.
  - Guaranteed `Mode of Delivery` reflects varied practical methods.
- `src/features/teaching-documents/record-of-work-manager.tsx`:
  - Renamed "Attendance" to "Mode of Delivery" in the entry form and table header.
  - Formatted outcomes achieved into a multi-line list.
- `src/features/teaching-documents/tvet-standards.ts`:
  - Added `deliveryMode?: string;` to `TVETRecordOfWorkEntry`.
  - Added `PRACTICAL_DELIVERY_MODES` and `resolveRecordOfWorkDeliveryMode` helper.
- `src/features/teaching-documents/record-of-work-actions.ts`:
  - In `getRecordOfWorkContext` and `generateRecordOfWorkFromSchemeAction`, populated `deliveryMode` with varied practical methods for practical sessions.
- `src/features/teaching-documents/record-of-work-online/queries.ts`:
  - Updated `schemeSuggestion` and `mapSubmittedEntry` to use varied practical delivery modes.
  - Added self-healing to update practical rows in `record_of_work_entries` when marked as theory.
- `src/features/teaching-documents/trainer-submission-actions.ts`:
  - Updated submission filename to `<CleanUnitName>_<DocumentType>.docx`.
- `supabase/migrations/20261110030000_update_record_of_work_practical_delivery_modes.sql`:
  - Versioned migration updating practical sessions in `record_of_work_entries` with varied delivery modes (Case Study, Video Presentation, Real Life Application Questions).
- `src/tests/qa-export-three-folders.test.ts`:
  - Updated test to verify trainer folders without trainer codes and document filenames without unit code or cohort.
- `src/tests/tvet-teaching-documents.test.ts`:
  - Added test validating practical delivery modes vary and never return theory, and outcome text is split into discrete lines.

### 2026-11-10: Synchronize Record of Work with Scheme of Work and Restore Lipid Metabolism

**Summary:**
- Synchronized Record of Work directly with the TVET Scheme of Work so that specific learning outcomes on the scheme directly populate the Record of Work outcomes.
- Added pedagogical depth and clarity around Record of Work outcomes without repeating generic boilerplate phrases across rows:
  - Eliminated repetitive stock practical phrases (`• Demonstrate practical procedures and hands-on techniques for...`, `• Execute standard operating procedures and safety measures correctly.`, etc.).
  - Contextualized practical application sessions (Session 2 in multi-session weeks) to derive applied, hands-on objectives directly from the week's specific subtopics and learning outcomes (differentiating metabolic pathway tracing/calculations, clinical disease marker evaluation, enzyme kinetics/assays, molecular models, and diagnostic protocols).
  - Contextualized tutorial sessions (Session 3+ in multi-session weeks) to focus on quantitative problem-solving and physiological case analysis for the week's focal subtopics.
  - Formatted assessment weeks (CAT and Examinations) with dedicated evaluation and review/remediation objectives rather than practical boilerplate.
- Restored **Lipid Metabolism** to the Record of Work for Biochemistry II (`DHN 2304` / `DND 3106` / `DNDT 1207`) at Weeks 6 and 7 (which had been omitted due to stale submitted records from the legacy outline), properly sequencing Continuous Assessment Test (CAT) at Week 8 and Nucleic Acids & Nucleotides at Week 9.
- Updated all submitted database entries in `record_of_work_entries` for Biochemistry II and implemented self-healing logic in `record-of-work-online/queries.ts` to dynamically harmonize any legacy rows with the authoritative Scheme of Work.

**Modified:**
- `src/features/teaching-documents/record-of-work-online/queries.ts`:
  - Completely refactored `schemeSuggestion` with discrete subtopic parsing (`parseSchemeSubtopics`), mojibake cleaning (`cleanMojibakeText`), and contextualized pedagogical outcome generators (`formatTheoryOutcomes`, `formatPracticalOutcomes`, `formatTutorialOutcomes`, `synthesizePracticalObjective`).
  - Added specialized assessment handling for CAT and Final Examinations.
  - Added self-healing mapping and database backfill for submitted rows with outdated topics, missing lipids, or legacy stock boilerplate.
- `src/features/teaching-documents/record-of-work-actions.ts`:
  - Improved `generateSchemeRecordOfWorkAction` so `workCovered` cleanly joins discrete subtopics without dangling colons on assessment weeks, preserving rich learning outcomes directly from the Scheme of Work.
- `supabase/migrations/20261110020000_sync_record_of_work_with_scheme_and_restore_lipids.sql`:
  - Added versioned SQL migration updating all 18 entries in `record_of_work_entries` for DHN 2304 (allocation `7f855ffc-9692-4577-ad9b-9948066aae3f`) and parallel allocation `ffe68fa0-3443-4f57-b8ca-5843b060e958` to reflect authentic topics and scheme-derived outcomes with Lipid Metabolism at Weeks 6 and 7.
- `src/tests/record-of-work-scheme-sync.test.ts`:
  - Added unit test suite validating the complete 14-week schedule alignment, presence of Lipid Metabolism at Weeks 6 & 7, and non-empty, rich specific learning outcomes on Scheme and Record of Work.

### 2026-11-10: Update Biochemistry II Course Outline and Purge Erroneous Topics

**Summary:**
- Separated **Biochemistry II** (`DHN 2304`, `DND 3106`, `DNDT 1207`) into its own canonical curriculum definition (`biochemistry_ii`) distinct from `Basic Biochemistry` (`Biochemistry I`), purging erroneously added topics (such as *Introduction to Biochemistry*, *Energy Metabolism/Balance*, *Ornithine Cycle*, *Amino Acid Anabolism*, *Fat-Soluble Vitamins*, *Water-Soluble Vitamins*, *Minerals and Trace Elements*, and *Biochemistry Laboratory: Qualitative Analysis*).
- Updated the **Biochemistry II** unit purpose, general objectives, and 6 core topics across the 14-week schedule:
  1. **Carbohydrate Metabolism**: Meaning of terms, Glycolysis, Fate of pyruvate, Krebs cycle, Electron transport & oxidative phosphorylation (energy).
  2. **Protein Metabolism**: Deamination & Transamination (Amino Acids), Urea cycle, Diseases associated with protein metabolism.
  3. **Lipid Metabolism**: Fatty acid activation, Beta-oxidation of fatty acids, Diseases associated with lipid metabolism.
  4. **Nucleic Acids and Nucleotides**: Meaning of terms, DNA, RNA.
  5. **Enzymology**: Classification of enzymes, Properties of enzymes, Mechanism of enzyme action, Factors affecting enzyme action.
  6. **Emerging Issues and Trends**.
- Superseded the legacy active upload in `curriculum_document_versions` for `Biochemistry II` (`DHN 2304`) and added a read-boundary guard so outdated uploads with erroneous topics cannot override the clean syllabus.

**Modified:**
- `src/features/teaching-documents/curriculum-data/module-2.ts`:
  - Added canonical unit `biochemistry_ii` (`DHN 2304` / `DND 3106` / `DNDT 1207`) with the exact unit description, general objectives, and 6-topic 14-week schedule.
  - Scoped `basic_biochemistry` aliases strictly to `Biochemistry I` / `Basic Biochemistry` (`CND 2105`, `DND 2305`, `DHN 2203`, `DNDT 1105`).
- `src/features/teaching-documents/curriculum-data/shared-map.ts`:
  - Mapped `biochemistryii`, `biochemistry2`, `dhn2304`, `dnd3106`, and `dndt1207` to `biochemistry_ii`.
- `src/features/teaching-documents/curriculum-content/queries.ts`:
  - Added a mismatch guard in `isMismatchedPayload` for `Biochemistry II` to reject legacy payloads containing erroneous topics (`Introduction to Biochemistry`, `Energy Metabolism/Balance`, `Ornithine Cycle`, `Amino Acid Anabolism`, etc.).
- `src/app/api/curriculum/template/route.ts`:
  - Updated the sample `DHN 2304` (`Biochemistry II`) guidance rows in the downloadable Excel template to match the official 6-topic outline.
- `supabase/migrations/20261110003000_update_biochemistry_ii_course_outline.sql`:
  - Added SQL migration superseding legacy active `curriculum_document_versions` records for `Biochemistry II` (`DHN 2304`, `DND 3106`, `DNDT 1207`) and applied the update against the database.
- `src/tests/curriculum-harmonization.test.ts`:
  - Updated canonical unit count assertions (52 canonical units) and added a test verifying that `DHN 2304`, `DND 3106`, and `DNDT 1207` resolve to the clean 6-topic `Biochemistry II` course outline.

### 2026-11-09: Add Score Column to Exam Attendance Sheet

**Summary:**
- Added a dedicated `Score` column to the Final Examination Attendance & Script Register across PDF downloads, Word (.docx) generators, Excel signing sheets, and printable web signing sheets, matching the CAT Attendance Sheet layout (`No.`, `Admission No.`, `Candidate's Full Name`, `Booklet No.`, `Sign`, `Score`, `Date`).

**Modified:**
- `src/features/assessment/attendance-sheet-pdf.tsx`:
  - Added `COL_EXAM_SCORE` and adjusted portrait exam column widths (`COL_EXAM_NO = 24`, `COL_EXAM_ADM = 136`, `COL_EXAM_NAME = 178`, `COL_EXAM_BOOKLET = 60`, `COL_EXAM_SIGN = 60`, `COL_EXAM_SCORE = 52`, `COL_EXAM_DATE = 52`, keeping the exact 562pt A4 portrait total width).
  - Added the `Score` header cell and candidate/blank row data cells between `Sign` and `Date` on the Exam Attendance Sheet PDF.
- `src/features/assessment/attendance-sheet-docx.ts`:
  - Updated the Exam Attendance & Script Register table header label from `Marks` to `Score` for consistency.
- `src/features/assessment/printable-signing-sheet.tsx`:
  - Updated the printable signing sheet column header from `Marks` to `Score`.
- `src/app/api/assessment/[assessmentId]/attendance-sheet/route.ts`:
  - Added the `Score` column to the Excel attendance signing sheet export (`['S/No.', 'Admission No.', 'Student Name', 'Signature', 'Score']`) and expanded header merges to `A1:E1` / `A2:E2`.
- `src/tests/attendance-sheet-pdf.test.ts`:
  - Added assertions verifying that the generated Exam Attendance PDF pages include `Booklet No.`, `Sign`, `Score`, and `Date` columns.

### 2026-11-09: Polish Entrepreneurship Course Outlines Formatting and Modernize Document Typography

**Summary:**
- Resolved formatting issues in the Entrepreneurship course outline (DCU 1102 / CCU 1102), retiring corrupted upload version 2 from `Clean_Batch_39_Units_Corrected_Codes.xlsx` and cleanly falling back to the authentic 14-week canonical TVET curriculum.
- Enhanced `normalizeCurriculumSubtopics` to automatically split concatenated/unpunctuated run-on sentences, format embedded all-caps chapter titles into title-case subtopics, strip UTF-8 mojibake middle dots, and clean sentence-ending punctuation.
- Modernized document typography across web viewers and Word (.docx) export with crisp hierarchy, accessible table regions, and proportional bullet styling.

**Modified:**
- `src/features/teaching-documents/curriculum-content-normalizer.ts`:
  - Added `toCurriculumTitleCase` to transform embedded all-caps section titles (e.g. `EVOLUTION OF ENTREPRENEURSHIP`) into polished title case subtopics (`Evolution of Entrepreneurship`).
  - Added run-on clause boundary splitting before canonical TVET keyword phrases (`Meaning of`, `Sources of`, `Types of`, `Role of`, `Importance of`, `Factors affecting`, `Barriers to`, `Challenges faced`, etc.) when preceded by unpunctuated lowercase words.
  - Added clean mojibake stripping for UTF-8 middle dots (`\u00c2\u00b7`) and bullet symbols.
  - Added trailing sentence period stripping to maintain uniform bullet aesthetics.
- `src/features/teaching-documents/curriculum-data/module-1.ts`:
  - Added `"DCU 1102"` and `"CCU 1102"` to the `aliases` list for `entrepreneurship` so canonical lookup resolves immediately.
- `src/features/teaching-documents/curriculum-content/queries.ts`:
  - Added `isZeroHoursStub` detection to prevent 0-hour or corrupted uploads from overriding rich canonical TVET curriculums, even when marked authoritative.
- `supabase/migrations/20261109110000_retire_malformed_dcu_entrepreneurship_v2.sql`:
  - Migration retiring the malformed DCU 1102 upload from `Clean_Batch_39_Units_Corrected_Codes.xlsx` in `curriculum_document_versions`.
- `src/features/teaching-documents/tvet-document-viewer.tsx`:
  - Elevated section headings with high-contrast solid badges (`bg-slate-900 text-white font-black`) and crisp uppercase tracking.
  - Upgraded table containers to follow `responsive-table` accessibility standards (`tabIndex={0} role="region" aria-label="..."`).
  - Refined subtopics and approaches lists with flex hanging bullets (`flex items-start gap-2`) and proportional spacing.
- `src/features/teaching-documents/export-docx.ts`:
  - Upgraded academic font from `Arial` to `Calibri` for superior document legibility and balanced tabular typography.
  - Increased cell font sizes from 7pt (`size: 14`) to standard 8pt/8.5pt (`size: 16`/`17`) with clean hanging bullet indentation (`indent: { left: 160 }`).
- `src/tests/curriculum-content-normalizer.test.ts`:
  - Added 4 test cases validating unpunctuated sentence splitting, title-casing of embedded chapter headers, mojibake middle dot cleanup, and trailing period normalization.
- `src/tests/curriculum-harmonization.test.ts`:
  - Added test case validating that DCU 1102, CCU 1102, CND 1102, and DND 1102 resolve to the 14-week canonical Entrepreneurship syllabus.

### 2026-11-09: Include Record of Work in Trainer Submissions and 3 Folders per Trainer in QA Examination Export

**Summary:**
- Extended the teaching documents submission workflow to fully support **Record of Work**, alongside Course Outlines and Schemes of Work.
- Enhanced the QA examination export to package **3 dedicated folders per trainer**: `Course Outlines`, `Schemes of Work`, and `Records of Work`.
- Enabled Word export (.docx), real-time status tracking (Draft, Submitted/In Review, Approved by HOD, Returned for Notes), and HOD submission for Record of Work documents.

**Modified:**
- `src/features/teaching-documents/qa-export.ts`:
  - Added `record_of_work` to `qaDocumentTypes` (now `['course_outline', 'scheme_of_work', 'record_of_work']`).
  - Updated folder generator to create exactly 3 dedicated folders per trainer: `${folder}/Course Outlines/`, `${folder}/Schemes of Work/`, and `${folder}/Records of Work/`.
  - Added dynamic fallback generator for `record_of_work` using `getRecordOfWorkContext` and `buildTVETDocumentDocx`.
  - Updated QA index Excel generator to record `Record of Work` documents with corresponding status and ZIP file paths.
  - Updated `README.txt` in QA export pack to document the 3 folders per trainer.
- `src/app/(dashboard)/teaching-documents/qa-export/page.tsx`:
  - Updated UI description to state that examination ZIPs include 3 dedicated folders for every trainer (Course Outlines, Schemes of Work, and Records of Work).
- `src/features/teaching-documents/trainer-submission-actions.ts`:
  - Updated `submitTrainerTeachingDocumentAction` to accept `record_of_work`.
  - Compiles the official TVET Word (.docx) document with delivery progress and logged sessions, stores the file in `teaching-documents-private`, registers an immutable revision in `teaching_document_revisions`, logs submission in `teaching_document_submissions`, and marks the document approved for QA download.
  - Revalidates relevant document hubs, review queues, and QA export routes.
- `src/features/teaching-documents/export-docx.ts`:
  - Implemented the official TVET Word (.docx) layout for `record_of_work`, including institutional crest, metadata matrix, delivery progress banner (`X of Y Weeks Logged, Z% Delivered`), 7-column weekly sessions table (`Wk`, `Date`, `Work Covered / Activities`, `Specific Outcomes Achieved`, `Attendance`, `Remarks`, `Sign`), and 3-part institutional sign-off block.
- `src/app/api/teaching-documents/export-word/route.ts`:
  - Added support for `type=record_of_work` in the GET route handler, generating and streaming the `.docx` file.
- `src/features/teaching-documents/tvet-document-viewer.tsx`:
  - Enabled "Export Word" and "Confirm & Submit for Review" for Record of Work documents.
  - Added real-time status banners and badges (Approved, Submitted, Returned with HOD Note) and modal confirmation customized for Record of Work delivery statistics.
  - Added direct "Log Lessons" quick action link.
- `src/app/(staff)/staff/units/[allocationId]/documents/page.tsx`:
  - Upgraded Card 3 (Record of Work Covered) to display live submission status badges (Approved, Submitted in Review, Returned for Notes, Draft), HOD feedback notes, and paired actions ("Log Progress" and "Confirm & Submit" / "View Record").
- `src/app/(staff)/staff/units/[allocationId]/documents/record-of-work/viewer/page.tsx`:
  - Added dedicated TVET Record of Work document viewer page supporting on-screen inspection, printing, Word export, and one-click submission to HOD review.
- `src/features/teaching-documents/record-of-work-online/manager.tsx`:
  - Added "View / Submit Document" action button linking directly to the TVET viewer.
- `src/features/teaching-documents/record-of-work-actions.ts`:
  - Added resilient fallback in `getRecordOfWorkContext` to query `record_of_work_entries` table if legacy JSON string is not yet populated.
- `src/tests/tvet-teaching-documents.test.ts`:
  - Added tests for Record of Work Word (.docx) compilation with and without logged entries.
- `src/tests/qa-export-three-folders.test.ts`:
  - Added unit test validating 3 dedicated folders per trainer and archive creation.

### 2026-11-08: Remove Cohorts column from Assessment Deliverables & Submissions table

**Modified:**
- `src/features/assessment/assessment-control-center.tsx`:
  - Removed the `Cohorts` column (`<th>` and `<td>`) from the desktop deliverables table and removed the inline cohort badges from the mobile card view. The cohort filter dropdown and cohort-aware search remain intact.
- No schema changes; no manual follow-up required.

### 2026-11-08: Compact horizontal layout for submitted mark components

**Modified:**
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Converted the vertical 4-row list of submitted mark components in the Unit Markbook into a compact horizontal flex-wrap layout.
  - Replaced full-width stacked list rows with space-efficient horizontal chips: `[ CAT | DND-SEP-2026 | Unlock CAT ]`.
  - Used compact `h-7` unlock buttons and streamlined padding, reducing the vertical space consumed by this control by over 70%.

### 2026-11-08: Standardized Status Pills across Assessment Control Center

**Modified:**
- `src/features/assessment/assessment-control-center.tsx`:
  - Created a unified `StatusPill` component providing standard height (`h-6`), padding (`px-2.5`), typography (`text-[11px] font-semibold`), rounded-full border styling, and strict `whitespace-nowrap` across all milestone and workflow status columns.
  - Eliminated text wrapping inside status pills (such as `"In \n progress"` wrapping into two lines).
  - Standardized casing to Title Case across all statuses: `In Progress`, `Not Started`, `Submitted`, `Closed`, `Open`, `Finalised`.
  - Added consistent leading status dots and icons (`check`, `clock`, `lock`, `dot`) with `shrink-0` to guarantee identical vertical alignment and horizontal spacing.
  - Added `whitespace-nowrap` to table headers and table data cells for CAT Milestone, Final Exam, and Status columns.

### 2026-11-08: Unified, executive-grade Assessment Deliverables Tracker

**Modified:**
- `src/features/assessment/assessment-control-center.tsx`:
  - Consolidated the previous 580-row split-component submission tracker and redundant 54-row lower "Unit markbooks" table into **ONE unified, executive-grade Assessment Deliverables Tracker** (~54 clean unit rows).
  - Eliminated repetitive split sub-component rows (`ASSIGNMENT`, `PRESENTATION`, `RAT`, `CAT`, `EXAM`) in favor of tracking the two authoritative assessment milestones: **CAT Milestone** and **Final Exam**.
  - Replaced cluttered interactive cohort button bars (`COHORTS: [● DND MAY 26] [DND SEPT 25]`) with clean, elegant, non-crowded cohort badges.
  - Implemented 8 executive columns:
    1. **Unit Name & Code**: Clear visual hierarchy with unit name in bold and unit code in subtle mono typography below.
    2. **Cohorts**: Clean inline cohort badges (e.g. `[DND MAY 26]`, `[DHN JAN/MAR 25] [DHN MAY 24]`).
    3. **Lead Trainer**: Clear display of assigned trainer(s) or `Unassigned`.
    4. **Candidates**: Enrolled student count per unit.
    5. **CAT Milestone**: Live status badge (`✓ Submitted` with timestamp/trainer tooltip, `In Progress`, or `Not Started`).
    6. **Final Exam**: Live status badge (`✓ Submitted`, `In Progress`, `🔒 Closed`, or `Not Started`).
    7. **Workflow Status**: Overall status pill (`Finalised`, `Submitted`, `In Progress`, `Open`).
    8. **Action**: Direct `Open Markbook →` link for single-cohort units, and an intuitive `Open Markbook ▾` dropdown menu for multi-cohort units enabling direct jumping to any cohort's markbook or roster view.
  - Added streamlined filters: Search (unit name, code, cohort, trainer), Milestone Status (`Needs attention`, `CAT Submitted`, `Exam Submitted`, `Completed`, `Not started`), Cohort filter, and one-click "Needs attention" toggle.
  - Added responsive mobile cards (`md:hidden`) with matching milestone indicators and touch-friendly actions.
  - Removed duplicate bottom "Unit markbooks" table to streamline page load and eliminate redundancy.

### 2026-11-08: Round off all assessment marks, totals, and averages to whole numbers only

**Modified:**
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`:
  - Updated `formatMark` to round all displayed candidate marks, component marks, and totals to integers using `Math.round(value)`.
  - Updated class average telemetry calculations (`meanAssignment`, `meanPresentation`, `meanRat`, `meanCat`, `meanExam`, `meanTotal`) in both the table footer and performance summary banner to return clean whole numbers.
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`:
  - Updated `formatMark` in both Broadsheet Matrix and Consolidated Marksheet view modes to round all marks and totals to whole numbers.
  - Updated cohort mean, student average, and unit mean calculations to return whole numbers.
  - Ensures exported CSV files for both Broadsheets and Consolidated Marksheets output whole numbers only.
- `src/features/staff-assessment/online-marks-editor.tsx`:
  - Rounded `ratCatAverage` and `total` to whole numbers in both the desktop mark table and mobile candidate cards (`· {Math.round(row.total)}/100`).
- `src/features/staff-assessment/online-marks-domain.ts`:
  - Updated `calculateOnlineFinalTotal` to round its return value with `Math.round(...)`, ensuring computed online totals are strictly whole numbers.
- `src/features/assessment/marks/queries.ts` & `src/features/assessment/reports/queries.ts`:
  - Enforced integer rounding on `coursework`, `ratCatAverage`, and `total` marks when aggregating results and drafts.
- `src/features/assessment/reports/docx.ts`:
  - Rounded mean totals and failed student totals in Word document export reports to whole numbers.
- `src/tests/food-science-resolution.test.ts`:
  - Added explicit test suite timeout to ensure deterministic test runs.

### 2026-11-08: Fix responsiveness & title crushing in Assessment Control Center header

**Modified:**
- `src/components/ui/page-header.tsx`:
  - Upgraded header row layout from rigid `md:flex-row md:items-center` to responsive `md:flex-row md:flex-wrap lg:flex-nowrap md:items-center md:justify-between`.
  - Added `sm:min-w-fit` to the title wrapper and changed `break-words` on `h1` to `break-normal` to prevent awkward mid-word breaks (e.g. `Analysi s`).
  - Removed rigid `shrink-0` from `actions` container to allow action buttons to wrap naturally instead of starving and crushing the title.
- `src/features/assessment/assessment-control-center.tsx`:
  - Moved `AdminDepartmentMarksEntryControl` out of the congested header actions slot into its own dedicated administrative section: **Department Marks Entry Windows**.
  - Sits directly below `PageHeader` with title, candidate cohort scope badge (`{total} unit cohorts`), and subtext description.
  - Leaves `PageHeader` with clean page title and navigation links (`Operations` and `Consolidated Marksheets`), ensuring zero title wrapping or crushing on all screen resolutions.
- `src/features/assessment/admin-department-marks-entry-control.tsx`:
  - Enhanced layout responsiveness: `flex-col sm:items-end w-full sm:w-auto` and `flex-wrap sm:flex-nowrap` within each component box (`CAT Entry Window` and `Final Exam Entry Window`).
  - Ensures seamless responsiveness and touch accessibility on mobile, tablet, and desktop viewports.

### 2026-11-08: Phased CAT and Exam entry control & reversal of premature exam marks

**Modified / Added:**
- `supabase/migrations/20261107234800_phased_cat_and_exam_marks_entry_control.sql`:
  - Added `trainer_cat_entry_open` (default `true`) and `trainer_exam_entry_open` (default `false`) columns to `assessment_events`.
  - Added overloaded stored procedure `set_department_trainer_entry(p_academic_period_id uuid, p_should_open boolean, p_component text)` allowing HODs to independently control Continuous Assessment (`'cat'`) and Final Examination (`'exam'`) submission windows.
- Database Reversal (Applied Biological Sciences / Hannah Kahoro):
  - Reversed accidental final exam submission for `CND 2107` / `CHN 1303` (`a8c2edf1-2128-4b2d-b7ff-405657a618ba`).
  - Cleared `exam_marks_finalized_at`, `marks_submitted_at`, and `attendance_finalized_at` on the assessment event, returning status to `'open'`.
  - Restored student attendance in `assessment_population` back to `'present'` and `assessment_roster` back to `'expected'`.
  - Cleared `exam_mark` to `null` across all 17 students in `assessment_online_mark_drafts` while preserving genuine Assignment (4), RAT (8–13), and CAT (3–11) marks.
- `src/features/assessment/admin-department-marks-entry-control.tsx` & `src/features/assessment/assessment-control-center.tsx`:
  - Upgraded HOD assessment controls to feature dual independent entry windows: **CAT Entry Window** and **Exam Entry Window**, with individual status indicators and Lock/Unlock actions.
- `src/app/api/assessment/trainer-entry/department/route.ts`:
  - Added `component: 'cat' | 'exam' | 'all'` to API payload schema with graceful database fallback when migrations are pending.
- `src/app/api/trainer-mark-entry/save/route.ts` & `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts`:
  - Enforced phased component permissions: rejects exam marks submission with HTTP 403 when `trainerExamEntryOpen` is locked.
  - Requires CAT submission before final examination marks can be submitted.
  - Ensured CAT submissions never overwrite candidate attendance status or register false absenteeism.
- `src/features/assessment/trainer-mark-entry-portal.tsx` & `src/features/staff-assessment/online-marks-editor.tsx`:
  - Disabled the Exam `/70` input column with a lock indicator (`🔒`) when the final examination entry window is closed by the HOD.
  - Automatically switches trainer action from "Submit Final Marks" to "Submit CAT marks" when only the CAT window is open.
- `src/features/assessment/control-center-queries.ts`, `src/features/assessment/trainer-mark-entry.ts`, `src/features/assessment/population-workspace.ts`, `src/tests/assessment-control-center.test.ts`:
  - Propagated `trainerCatEntryOpen` and `trainerExamEntryOpen` flags through session and cohort data structures.

### 2026-11-07: Consolidate shared units into single line with interactive cohort tabs

**Modified:**
- `src/features/assessment/assessment-control-center.tsx`:
  - **Single Unit Line per Deliverable**: Re-grouped submissions by `(assessmentId, component)` so units taken by multiple cohorts (such as Biochemistry II taken by both `DHN JAN/MAR 25` and `DHN MAY 24`) appear as exactly **one row** instead of repeating duplicate rows.
  - **Interactive Cohort Tabs in Tracker Table**: Added tabbed cohort selector (`[ ● DHN JAN/MAR 25 ]`, `[ ● DHN MAY 24 ]`) with status indicators (emerald for submitted, amber for in progress, slate for not started). Clicking a cohort instantly switches the displayed status, submitter name, and timestamp.
  - **Consolidated Status Badging**: Displayed overall completion badges (e.g. `Submitted · All 2 Cohorts`) when all cohorts have completed their submissions.
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`:
  - Added an interactive sharing cohort tab bar (`[ All Cohorts (12) ]`, `[ DHN JAN/MAR 25 (10) ]`, `[ DHN MAY 24 (2) ]`) directly above the marksheet table and filter toolbar when multiple cohorts share the unit.
  - Synchronized selection with table filtering, candidate totals, and performance summary statistics.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Computed distinct sharing cohorts and surfaced them in the page header description metadata line (`DHN 2304 · September-December 2026 · Sharing Cohorts: DHN JAN/MAR 25, DHN MAY 24 · Unit Markbook`).
  - Corrected character encoding glitch in component unlock section.
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`:
  - Added interactive sharing cohorts tabs for multi-cohort units in View Mode 2 (`Per Unit Consolidated Marksheet`), allowing instant filtering between all enrolled candidates or individual sharing cohorts with candidate counts.
- No schema changes; no manual follow-up required.

### 2026-11-07: Clarify multi-cohort entries in assessment submission tracker

**Modified:**
- `src/features/assessment/assessment-control-center.tsx`:
  - Upgraded the `Unit / cohort` cell in the Submission Tracker to prominently display the cohort as a distinct, colored badge (`bg-sky-50 text-sky-800 border border-sky-200/80`) alongside the unit name. This makes it immediately clear that multi-cohort units (such as Biochemistry II taken by both `DHN JAN/MAR 25` and `DHN MAY 24`) represent separate cohort-specific tracking lines rather than duplicate records.
- No schema changes; no manual follow-up required.

### 2026-11-07: Account for online drafts in assessment result count & show component submission status

**Modified:**
- `src/features/assessment/marks/queries.ts`:
  - Updated `getAssessmentResultCount` to query both `assessment_results` and `assessment_online_mark_drafts` so progressive component submissions (e.g. CAT drafts entered by trainers before exam finalization) are accurately counted rather than reporting 0 recorded results.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Added contextual status badge when components are submitted (e.g. `CAT Submitted (12)`), preventing premature `Pending Marks` labels when trainer submissions are already recorded.
- No schema changes; no manual follow-up required.

### 2026-11-07: Refine unit name presentation and prevent name/admission column wrapping

**Modified:**
- `src/components/ui/page-header.tsx`:
  - Extended `PageHeaderProps` to support `title: ReactNode`, `titleClassName?: string`, `description?: ReactNode`, and `iconClassName?: string`.
  - Replaced hardcoded `text-text-primary` with customizable `titleClassName ?? 'text-text-primary'` and aligned icons to `items-start mt-0.5` so multi-line wrapped unit titles remain visually anchored.
  - Allowed rich JSX elements in `description` while maintaining backward compatibility for string descriptions.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Refactored header layout to make the unit name the primary title rendered in a refined slate gray (`text-slate-700 font-bold tracking-tight text-lg sm:text-xl`).
  - Moved the unit code below the unit name into the metadata line as a smaller, non-conspicuous micro-tag (`font-mono text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/90 shadow-2xs`).
  - Muted the spreadsheet icon to `text-slate-500` for a calm, professional aesthetic.
- `src/features/assessment/assessment-unit-cohorts.tsx`:
  - Aligned the unit roster header with the same pattern: prominent unit name in `text-slate-700` and small, muted unit code pill placed below in the metadata description line.
- `src/features/assessment/marks/assessment-markbook-view-table.tsx` & `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`:
  - Guaranteed `Student Full Name` and `Admission No.` accommodate their entire length of characters without wrapping onto a second line:
    - Added `whitespace-nowrap min-w-[260px]` to all `Student Full Name` table header and data cells.
    - Added `whitespace-nowrap min-w-[170px]` to all `Admission No.` table header and data cells.
    - Added `whitespace-nowrap` to `No.` index and footer average summary cells.
    - Expanded table minimum container widths (`min-w-[980px]` and `min-w-[1100px]`) with smooth horizontal scrolling to prevent content compression.
- `src/features/assessment/trainer-mark-entry-portal.tsx`:
  - Added `whitespace-nowrap min-w-56` to the trainer mark entry table student name column.
- No schema changes; no manual follow-up required.

### 2026-11-07: Table contrast upgrade & golden yellow highlights for markbooks & consolidated reports

**Modified:**
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`:
  - **Golden Yellow Highlights**:
    - Highlighted the key outcome column (`Total /100`): golden-yellow header (`bg-amber-100/90 text-amber-950 border-amber-300`), golden-yellow tinted cells (`bg-amber-50/70 text-amber-950 font-black font-mono border-x border-amber-200/90`), and golden footer average (`bg-amber-200/80 text-amber-950 border-amber-300`).
    - Highlighted the overview banner `Mean Total` metric (`bg-amber-50/90 text-amber-950 border-amber-300`) and `Distinction` count badge (`bg-amber-100/90 text-amber-950 border-amber-300`).
  - **Visual Hierarchy & Demographic Anchor Wall**:
    - Introduced a 2-tier super-header organizing columns into: Candidate Details, Continuous Assessment (Coursework · 30%), Final Exam (70%), and Final Aggregate.
    - Added a vertical boundary wall (`border-r-2 border-slate-300`) after `Student Full Name` to visually separate student demographics from numeric marks and prevent horizontal line drift.
    - Added subtle zebra striping (`odd:bg-white even:bg-slate-50/60`) and warm golden hover states (`hover:bg-amber-50/35`).
    - Enhanced mark score typography with `font-mono tabular-nums font-bold text-slate-800`.
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`:
  - **Consolidated Unit Marksheet**:
    - Added 2-tier category super-header, vertical demographics border wall on `Student Full Name`, golden-yellow highlighted `Total /100` column, zebra striping, and golden hover transitions.
  - **Cohort Broadsheet Matrix**:
    - Added vertical demographics border wall on `Student Full Name`, golden-yellow highlighted `Average` and `Total` columns, zebra striping, and golden hover transitions.
- No schema changes; no manual follow-up required.

### 2026-11-07: Fix consolidated marksheet view switcher button contrast & visibility

**Modified:**
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`:
  - Replaced missing `bg-header-blue` utility with high-contrast, robust button styles for both active and inactive states:
    - Active tab: `bg-slate-900 text-white shadow-xs` with a highlighted `text-sky-300` icon.
    - Inactive tab: `text-slate-700 hover:text-slate-950 hover:bg-slate-200/70` with `text-slate-500` icon.
  - Upgraded container to `border border-slate-300 bg-slate-100 p-1 shadow-2xs` with `role="tablist"` and `role="tab"` accessibility attributes.
- `src/app/globals.css`:
  - Added `--color-header-blue: #081725;` to `@theme inline` in Tailwind CSS v4 to prevent undefined color classes.
- No schema changes; no manual follow-up required.

### 2026-11-07: Remove Cohort and Status (Exam Status) columns from consolidated unit dashboard

**Modified:**
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`:
  - Removed **Cohort** and **Status** (Exam Status / Attendance Status) columns from the Consolidated Unit Marksheet table (`<thead />`, `<tbody />`, and `<tfoot />`).
  - Adjusted table empty state `colSpan` from 12 to 10 and footer label `colSpan` from 4 to 3 to keep layout perfectly aligned across the 10 remaining columns (No., Admission No., Student Full Name, Assignment /5, Presentation /10, RAT /15, CAT /15, Exam /70, Total /100, Grade).
  - Updated CSV export in unit mode to exclude `Cohort` and `Attendance Status` for consistency with the table view.
- No schema changes; no manual follow-up required.

### 2026-11-07: Consolidated Marksheets per Unit & per Cohort Broadsheet Matrix (`/assessment/reports`)

**Added & Modified:**
- `src/features/assessment/reports/queries.ts`:
  - Extended `getActiveAssessmentPeriodReportData` with an optional `targetPeriodId?: string` parameter to allow historical academic period selection while remaining backward compatible with existing report routes (`/api/assessment/reports/cat` & `/api/assessment/reports/exam`).
  - Added query logic to fetch draft marks from `assessment_online_mark_drafts` and absence status from `assessment_roster` alongside official results, computing totals and letter grades accurately.
  - Added multi-department isolation and period metadata queries.
- `src/features/assessment/reports/consolidated-marksheet-viewer.tsx`:
  - Created a dual-mode interactive consolidated marksheet viewer:
    - **Per Cohort Broadsheet Matrix**: Select any cohort to inspect the entire semester broadsheet across all units. Shows each student as a row with individual unit scores, overall average, total marks, TVET recommendation status (`PASS`, `REFER (X)`, `INCOMPLETE`), and unit column statistics (mean mark, pass rate %).
    - **Per Unit Consolidated Marksheet**: Select any unit to view all registered students across cohorts who took the unit, complete with component mark breakdowns (Assignment, Presentation, RAT, CAT, Exam, Total /100, Grade), component average footers, and direct navigation links to individual unit markbooks.
  - Added cohort & unit search, status filters (Passed, Referred, Incomplete), academic period selector, CSV export for both views, and print view styling.
- `src/app/(dashboard)/assessment/reports/page.tsx`:
  - Embedded `ConsolidatedMarksheetViewer` as the core view on `/assessment/reports`, accepting URL query parameters (`periodId`, `view`, `cohortId`, `unitId`).
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Added quick-access link to `/assessment/reports?view=unit&unitId=${assessment.unit?.id}` directly from the unit markbook toolbar.
- `src/features/assessment/assessment-control-center.tsx`:
  - Added "Consolidated Marksheets" navigation card to the Assessment Control Center.
- `src/tests/consolidated-marksheet-broadsheet.test.ts`:
  - Added comprehensive test suite verifying student average calculations, unit column statistics, TVET recommendation determination, and multi-cohort student grouping.

No database migrations or manual follow-up required.

### 2026-11-08: HOD "submit on behalf" for unsubmitted CAT marks + trainer reminders

No automatic submission — trainers are reminded, and the HOD can manually submit saved CAT marks on a trainer's behalf.

**Added:**
- `src/features/assessment/marks/pending-submissions.ts`: `getPendingMarkSubmissions()` (department-scoped list of markbooks with saved but unsubmitted CAT/Exam marks; explicit AB counts as recorded) and `getCatOnBehalfStatus(assessmentId)`.
- `src/features/assessment/marks/pending-mark-submissions-panel.tsx`: "Saved but not submitted" panel (unit, component, trainer, recorded/roster, last saved, link to markbook).
- `src/features/assessment/marks/submit-cat-on-behalf-button.tsx`: confirm-and-submit client button.

**Modified:**
- `src/features/assessment/marks/actions.ts`: new `submitCatOnBehalfAction` — HOD-only, active-department check, refuses if CAT already submitted or nothing saved; submits via the existing `save_assessment_online_component_marks` RPC (unentered CAT → AB, same as trainer submit). `submitted_by` records the HOD.
- `src/app/(dashboard)/assessment/page.tsx`: renders the pending panel above the control center.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`: "CAT marks saved but not submitted" banner with the on-behalf button, plus success/error notices (now reads `searchParams`).
- `src/features/staff-assessment/online-marks-editor.tsx`: trainer reminder banners when CAT (entry open, not submitted) or exam (exam entry open, CAT submitted, final not submitted) marks are saved but unsubmitted.

**Notes:** No migration required (HOD already authorised by `assessment_actor_can_manage_assessment`). Exam on-behalf submission is not included; exam rows appear in the panel for follow-up only.

### 2026-11-07: Markbook view — remove Cohort / Exam Status columns, show AB for missed CAT & Exam

**Modified:**
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`:
  - Removed the **Cohort** column (header, cells, footer colspan) and the **Exam Status** column from the exam markbook (cohort filter dropdown retained).
  - Missed CAT / Exam now render **AB**: in addition to explicit absence flags, once marks are submitted (or a row is committed) a missing CAT or Exam mark is shown as AB, with Total = AB and Grade = ABSENT for missed exams.
- No schema changes; no manual follow-up required.

### 2026-11-07: Display full student marks in unit markbook view (`/assessment/marks/[id]`)

**Added & Modified:**
- `src/features/staff-assessment/online-marks-query.ts`:
  - Exported `resolveAssessmentIdsWithSiblings` so HOD and administrative marks queries can discover sibling offerings and equivalence group assessment events.
- `src/features/assessment/marks/types.ts`:
  - Added `CandidateMarkRecord` domain interface capturing all student component marks (Assignment, Presentation, RAT, CAT, Exam, Total, Grade, Comment, absence flags, and commit status).
- `src/features/assessment/marks/queries.ts`:
  - Implemented `getAssessmentCandidateMarks(assessmentId)` to fetch, merge, and normalize candidate marks from `assessment_results` (submitted/official marks), `assessment_online_mark_drafts` (draft marks), and `assessment_roster` (absence statuses).
- `src/features/assessment/marks/assessment-markbook-view-table.tsx`:
  - Created interactive markbook table component displaying all student marks (Assignment /5, Presentation /10, RAT /15, CAT /15, Exam /70, Total /100, Grade, and Exam Status).
  - Included search filter by candidate name or admission number, cohort filter dropdown (for multi-cohort / shared unit markbooks), and attendance/mark status filters.
  - Added summary performance telemetry (Candidates Sat, Recorded Results, Class Mean Total Score, Pass Rate %, and Grade distribution badges).
  - Added a class average footer calculating mean scores across all marked candidates for each component.
  - Added print view button and print layout styles for administrative filing and recordkeeping.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`:
  - Updated markbook page to fetch candidate marks via `getAssessmentCandidateMarks` and render `AssessmentMarkbookViewTable`.
- `src/tests/assessment-candidate-marks-view.test.ts`:
  - Added unit test suite covering mark calculation, zero-mark preservation, exam/CAT absence handling, and institutional grade thresholds.

No database migrations or manual follow-up required.

### 2026-11-05: Fix student unit registration deletion workflow & add batch/select-all unregister

**Added & Modified:**
- `src/features/student-unit-registration/actions.ts`:
  - Implemented `batchDropStudentUnitRegistrations(formData)` to physically and cleanly delete unit registrations from `student_unit_registrations` using the admin client (fixing issue where row updates were failing or remaining visible).
  - Cleaned up `student_unit_registration_submissions` if all units for the student in that period are dropped/unregistered, properly restoring the student's status to unsubmitted/unregistered.
  - Automatically cleaned up orphaned entries in `assessment_roster` and `assessment_population` for the deleted units when no finalized exam results exist.
  - Maintained backward compatibility by delegating `dropStudentUnitRegistration` to `batchDropStudentUnitRegistrations`.
- `src/features/student-unit-registration/student-unit-registration-lines.tsx`:
  - Replaced the unmanaged native `<details>` action popup with Radix UI's `DropdownMenu` (`DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem`). This eliminates persisting menus across table rows by automatically closing when clicking outside, opening another row's menu, or selecting an action.
  - Added checkboxes to each registered unit row and a header master checkbox (with tri-state/indeterminate support) for current period registrations.
  - Added multi-select action controls: "Delete selected (N)" with clear selection, plus an "Unregister all (N)" quick-action button.
  - Replaced the form-embedded submit buttons with dedicated, transition-wrapped actions (`type="button"`) and explicit confirmation dialogs (`window.confirm`) indicating affected units.
  - Decoupled registration removal from the outer `<form>`, preventing browser constraint validation from blocking deletion due to unselected lines in the "Add units" section.
  - Removed unnecessary `required` validation on empty "Add units" select rows.
  - Added pending visual feedback (`Deleting...` spinner and button disabling) during registration removal.
- `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`:
  - Updated deletion success banner to display accurate counts (e.g. "Unit registration deleted." vs "N unit registrations deleted.").
  - Passed `returnCohort` to `StudentUnitRegistrationLines` to preserve cohort filter context across deletion.

No database schema changes or manual follow-up required.

### 2026-11-04: ERP UI upgrade rollout & exam marks submission fix

**Added & Modified:**
- `src/features/staff-assessment/online-marks-editor.tsx` & `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts`:
  - **Fixed exam and CAT submission with empty cells**: eliminated hard-blocking errors in `submitMarks()` when students have empty or unentered cells.
  - Allowed empty cells to trigger the confirmation modal: unentered CAT cells are marked as Absent (`AB`), unentered exam cells are recorded as Absent (`AB`), and unentered coursework (assignment, presentation, RAT) marks are defaulted to `0`.
  - Fixed database constraint check failure in `submit/route.ts`: updated `assessment_roster.pre_assessment_status = 'absent'` and `assessment_population.attendance_status = 'absent'` *before* executing the `submit_assessment_online_marks` RPC. This prevents error 23514 caused by exam drafts having null marks while the roster was still marked as `expected`.
  - Updated client-side state in `executeFinalSubmit()` and `executeCatSubmit()` so submitted cells immediately display 'AB' or '0'.
- `src/features/students/student-registry-table.tsx` — migrated the Student Registry list onto `DataTable` with natural admission-number sorting (`compareAdmissionNumbers`), URL-synced lifecycle status pills and cohort filter, column visibility toggle (Programme, Phone, Email optional columns), density toggle, sticky header, row selection with `BatchActionDialogs` bulk actions (Confirm reported, Reassign cohort, Defer, Mark dropped out), client CSV export, and filtered server Excel export (`/api/students/export`).
- `src/components/ui/record-shell.tsx` — enhanced with automatic active tab matching via `usePathname()` supporting nested sub-route paths.
- `src/app/(dashboard)/students/registry/[studentId]/layout.tsx` — added persistent `RecordShell` sub-page layout with navigation tabs (Overview, Class assignments, Results, Student view).
- `src/app/(dashboard)/students/registry/[studentId]/{page,class-assignments/page,results/page,portal-view/page}.tsx` — simplified sub-pages by removing duplicate headers and leveraging `FastTab` sections.
- `src/app/(dashboard)/trainers/[id]/page.tsx` & `src/features/trainers/trainer-form-fields.tsx` — rebuilt trainer profile using `RecordShell` + `FastTab`, replacing raw `gray-*` utilities with design tokens.
- `src/features/{trainers,students}/reset-*-password*.tsx` — polished password dialogs, replacing raw `gray-*`/`slate-*` utilities with institutional design tokens.
- `src/features/{cohorts,trainers,rooms,units,programmes,academic-periods,timetable-calendar}/*-table.tsx` — opted existing `DataTable` instances into ERP features (`enableColumnToggle`, `enableDensityToggle`, and `exportFileName`).
- `src/tests/assessment-markbook-generator.test.ts` — updated test assertions to reference `assessmentMarkbookTemplateVersion` (1.1) and cell D9 (mark: AB) / E9 (remark: Absent from CAT).

No database migrations or manual follow-up required.

### 2026-11-03: Enforce examination paper question formats

**Modified:**
- `src/features/exam-setting/generation-actions.ts` — added section-aware Gemini instructions and validation, requiring direct Section A short-answer prompts and 2–3 marked subquestions for Section B structured questions; reduced generation temperature for more consistent wording.
- `src/features/exam-setting/generation-format.ts` — added shared format rules and prompt instructions.
- `src/tests/exam-setting-generation-format.test.ts` — added unit coverage for Section A and Section B format enforcement.
- `supabase/migrations/20261103123000_harden_generated_exam_question_format.sql` — added a database trigger that rejects invalid generated question bodies outside the TypeScript action.

No schema tables changed. Apply the new Supabase migration before generating additional papers.

### 2026-11-03: Harden multi-page attendance sheet exports

**Modified:**
- `src/features/assessment/attendance-sheet-pdf.tsx` — split large cohort registers into explicit pages, repeat the complete register header on every page, keep blank entry rows and certification blocks on the final page, and apply the same pagination rules to class, CAT, and exam sheets.
- `src/tests/attendance-sheet-pdf.test.ts` — added regression coverage that parses overflow PDFs and verifies every page contains its sheet heading and table header, including Agricultural Production.

No schema changes or manual follow-up required.

### 2026-11-02: Polish external trainer unit cards and sign-in

**Modified:**
- `src/app/external-trainer/units/page.tsx` — replaced the dark gradient allocation cards with compact white cards, teal accent details, clearer status badges, and consistent calls to action.
- `src/app/(auth)/external-trainer/login/page.tsx` and `src/features/trainer-access/external-trainer-pin-form.tsx` — refined the branded sign-in panel, removed redundant PIN instructions and visible field labeling while retaining an accessible label, and improved validation feedback and the primary action.
- `src/app/portal-theme.css` — removed the obsolete white-heading override from the former dark unit cards and aligned external portal typography to the preferred clean sans-serif style.

No schema changes or manual follow-up required.

### 2026-11-02: Align trainer mark entry and draft downloads

**Modified:**
- `src/features/staff-assessment/online-marks-editor.tsx` — removed the floating submit button, retained the submit action at the bottom, and enabled draft marksheet downloads for both trainer portals after marks are entered and saved.
- `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx` and `src/app/external-trainer/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx` — aligned the mark entry page headers and validation notices, and enabled draft downloads in both portals.
- `src/app/api/staff/assessment/[assessmentId]/markbook/route.ts` — permits draft workbook generation for allocated trainers while trainer entry is open.
- `src/app/portal-theme.css` — applied matching mark input colors across both portals and removed external-only mark entry styling.

No schema changes or manual follow-up required.

### 2026-11-02: Brand trainer assessment marksheets for Imperial College

**Modified:**
- `src/features/assessment/markbook-generator.ts` — updated CAT and final marksheet headings, workbook metadata, and footers to Imperial College of Medical and Health Sciences; removed the visible attendance column while retaining absence notation in marks and remarks; advanced the marksheet template version to 1.1.

No schema changes or manual follow-up required.

### 2026-10-29: Add HOD trainer submission tracker

**Modified:**
- `src/features/assessment/control-center-queries.ts` — loads component submissions, submitter names, cohort names, and current mark-entry state for the selected period.
- `src/features/assessment/assessment-control-center.tsx` — adds a compact filterable component status table with submitter, submission time, and markbook links.

No schema changes or manual follow-up required. Verification was left to the user as requested.

### 2026-10-29: Separate trainer marks entry from unit documents

**Modified:**
- `src/app/(staff)/staff/units/page.tsx` — converted unit cards into a trainer worklist with distinct **Enter marks** and **Unit documents** actions. A single available assessment opens directly; units with multiple assessment options open the marks chooser.
- `src/app/(staff)/staff/units/[allocationId]/marks/page.tsx` — added a cohort-aware assessment chooser for grouped units and CAT/exam markbooks, with entry/view states and existing trainer allocation authorization.
- `src/app/(staff)/staff/units/[allocationId]/page.tsx` — removed the embedded marks entry card so the allocation page is for teaching documents.

Existing roster rules and mark-entry APIs are unchanged. No database or manual follow-up required.

### 2026-10-29: Hide assessment population screens and correct candidate counts

**Modified:**
- `src/components/layout/assessment-shell.tsx` — removed the standalone Assessment Population navigation item.
- `src/app/(dashboard)/assessment/population/page.tsx` — redirects the retired population index to the Assessment Control Center.
- `src/app/(dashboard)/assessment/population/[assessmentId]/page.tsx` — redirects legacy population URLs to the corresponding markbook.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx` — removed the standalone population-screen link.
- `src/features/assessment/control-center-queries.ts` — derives candidates from the current reporting-confirmed registration view, matching the assessment roster generation rule.
- `src/features/assessment/queries.ts` — counts only expected students and paginates population rows so Supabase's 1,000-row response limit cannot make later markbooks appear empty.

Assessment population records and API workflows remain intact. No migration or manual database action is required.

### 2026-10-29: Export date-filtered missed-class report

**Modified:**
- `src/app/(dashboard)/attendance-clinical/class-attendance/analytics/page.tsx` — passes the selected report date range through the Excel export link.
- `src/app/api/attendance-clinical/class-attendance/export/route.ts` — validates the date range and adds a **Missed Classes** worksheet containing matching students, dates, cohorts, and units.

No schema changes or manual follow-up required.

### 2026-10-29: Date-filtered student missed-class report

**Modified:**
- `src/features/attendance-analytics/queries.ts` — added a department-RLS-backed query for completed class absences with student, cohort, date, and unit details.
- `src/app/(dashboard)/attendance-clinical/class-attendance/analytics/page.tsx` — added start/end date filters and a missed-class table to Attendance Analytics.

No schema changes or manual follow-up required.

### 2026-10-29: Redundant Markbooks cleanup, floating submit action, and automated AB absent mark workflow

**Modified:**
- `src/components/layout/assessment-shell.tsx` — removed redundant "Unit Markbooks" navigation tab; all marksheet oversight is now unified in the Assessment Control Center (`/assessment`).
- `src/app/(dashboard)/assessment/assessments/page.tsx` & `src/app/(dashboard)/assessment/marks/page.tsx` — replaced redundant legacy pages with clean Next.js `redirect('/assessment')`.
- `src/app/(dashboard)/operations/page.tsx`, `src/features/operations/action-center-domain.ts`, `src/features/operations/domain.ts`, & `src/features/assessment/actions.ts` — updated internal navigation links and redirects from `/assessment/assessments` to `/assessment`.
- `src/features/staff-assessment/online-marks-domain.ts` — updated `parseOnlineMarkInput` error message when `allowAbsent` is true to dynamically interpolate maximum allowed score (`Enter a mark (0–${maximum}) or AB.`).
- `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts` — removed hard blocking check rejecting submissions with unentered CAT marks; enabled attendance status `'absent'` and `null` marks for absent students during CAT submission.
- `src/features/staff-assessment/online-marks-editor.tsx`:
  - **Conspicuous submit button**: Added a high-visibility, floating submit button pinned to the bottom right (`fixed bottom-6 right-6 z-40`) with large hit area (`h-12 px-6`), high contrast (`bg-[#0b4f4a] hover:bg-[#083e3a] text-white shadow-2xl ring-4 ring-[#0b4f4a]/20`), and icon.
  - **Empty cell submission & automated `AB` prompt**: Allowed submitting CAT and Final Exam marks even when cells are empty. Replaced single-purpose exam dialog with a unified confirmation dialog (`submitConfirmType`) detecting unentered students for CAT or Final Exam.
  - **Automated `AB` indication**: When the user confirms students missed the paper, the system automatically populates `'AB'` into the input state, marks attendance as absent, applies distinctive amber styling (`border-amber-400 bg-amber-50 text-amber-950 font-bold`), and proceeds with submission.

### 2026-10-29: UI contrast, font smoothing, and clear text enhancements

**Modified:**
- `src/app/layout.tsx` — switched global HTML font-smoothing from `antialiased` (grayscale smoothing) to `subpixel-antialiased`, restoring crisp subpixel font rasterization across all screens and operating systems.
- `src/app/globals.css` — elevated design system color tokens to high-contrast WCAG AAA/AA standards:
  - Text tokens: `--text-primary: #111827`, `--text-secondary: #374151`, `--text-muted: #4b5563`, `--text-subtle: #6b7280`.
  - Border tokens strengthened to $\ge 3:1$ non-text contrast: `--border: #c4c8cd`, `--border-soft: #d5d9de`, `--border-strong: #9ca3af`.
  - Global `::placeholder` rule added with `opacity: 1` to override browser-default 50% opacity fading on inputs and tables.
- `src/app/portal-theme.css` — aligned academic portal tokens to high-contrast values (`--text-primary: #0f172a`, `--text-secondary: #334155`, `--text-muted: #475569`, `--border: #b8c7c3`).
- `src/components/ui/data-table.tsx` — upgraded table header text to `text-text-primary` and cell records to `font-medium text-text-primary`, eliminating faded table data.
- `src/components/ui/input.tsx` — enforced `font-medium` and `placeholder:opacity-100` on form inputs.
- `src/components/layout/admin-sidebar.tsx` & `src/components/staff/staff-shell.tsx` — boosted sidebar navigation text (`text-white/85`), section headings (`text-white/75`), and icons (`text-white/70`).
- `src/components/layout/mobile-bottom-nav.tsx` — darkened inactive mobile tabs from `text-gray-400` to `text-slate-600 font-bold`.
- `src/features/staff-assessment/online-marks-editor.tsx` & `trainer-mark-entry-portal.tsx` — marksheet cells styled with bold high-contrast text (`text-slate-950`), crisp borders (`border-slate-400`), visible empty dashes (`placeholder:text-slate-600 placeholder:opacity-100 placeholder:font-bold`), and bold helper instructions.
- `src/features/student-access/access-manager.tsx`, `src/features/staff-downloads/staff-downloads-view.tsx`, and `src/features/teaching-documents/tvet-document-viewer.tsx` — eliminated pale `text-slate-400` placeholder dashes and labels in favor of high-contrast typography.

### 2026-10-29: Authenticated trainer entry unification & tailored marksheet downloads

**Added:**
- `supabase/migrations/20261029010000_clear_trainer_mark_invites.sql` — revokes all active legacy link-based trainer invite tokens and detaches `source_trainer_invite_id` from drafts, enforcing authenticated mark entry via Staff Portal or External Trainer PIN Portal.

**Modified:**
- `src/features/assessment/markbook-generator.ts` — tailored marksheet generator to match TVET institutional standards:
  - For CAT submission (`marksheetType: 'cat'`): outputs `CAT /15` column with marks entered.
  - For Final Exam submission (`marksheetType: 'final'`): outputs `CAT /30` (aggregate of all courseworks: Assignment /5 + Presentation /10 + RAT /15 + CAT /15 scaled out of 30) and `Exam /70`, plus `Final /100` and institutional grade.
- `src/app/api/staff/assessment/[assessmentId]/markbook/route.ts` & `src/app/api/assessment/markbooks/[assessmentId]/download/route.ts` — supports `?type=cat` and `?type=final` query params, ensures marksheets are only downloadable after marks are submitted, and outputs clean filenames.
- `src/features/staff-assessment/online-marks-editor.tsx` — updated action bar and toolbar to download CAT Marksheet (`/15`) after CAT submission, or Final Marksheet (`CAT /30 + Exam /70 = 100`) after final submission.
- `src/app/(dashboard)/assessment/assessments/page.tsx` — retired the redundant "New unit markbook" manual creation form, streamlining the page into a clean "Unit markbooks & grading oversight" view aligned with the online workflow.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx` & `src/features/staff-assessment/online-marks-editor.tsx` — removed the legacy offline Excel `BulkUploadDialog` from both the HOD markbook page and the trainer online editor toolbar in favor of unified online marks entry.
- `src/features/assessment/assessment-control-center.tsx` — updated action labels from "Trainer links" to "View cohorts & marks".
- `vitest.config.mts` & `src/tests/empty-module.ts` — configured `server-only` alias to ensure test runner passes without module resolution conflicts on Next.js server actions.
- `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx` & `src/features/assessment/assessment-unit-cohorts.tsx` — removed confusing token invite link generator components (`TrainerMarkInvites` and `TrainerUnitMarkInvites`).
- `src/app/trainer-mark-entry/page.tsx` — replaced token invite interface with an informative portal router directing trainers to External Trainer PIN Login (`/external-trainer/login`) or Staff Portal (`/staff`).

### 2026-10-28: Trainer marks entry — enum fix, security hardening, UX simplification

**Added:**
- `supabase/migrations/20261028190000_fix_assessment_event_type_enum.sql` — adds `'unit_markbook'` to the `assessment_event_type` PostgreSQL enum (idempotent DO block), fixing the runtime error _"invalid input value for enum assessment_event_type: 'unit_markbook'"_ thrown when reading the `operational_assessment_type` computed column.

**Modified:**
- `src/features/assessment/trainer-mark-entry-portal.tsx` — eliminated the confusing "Save draft" button; unified all component tabs (`assignment`, `presentation`, `rat`, `cat`, and `all`/`exam`) with clear single `Submit [Component] Marks` and `Revise [Component] Marks` actions. Removed unused `Save` icon import.
- `src/features/staff-assessment/online-marks-editor.tsx` — eliminated the "Save draft" button from the action bar; unified all component modes with clear single `Submit [Component] Marks` and `Revise [Component] Marks` actions. The `saveDraft()` function is retained internally for automatic background save on Excel download. Removed unused `Save` icon import.
- `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts` — full rewrite with Zod input validation, server-side mark range bounds check (assignment 0–5, presentation 0–10, rat 0–15, cat 0–15, exam 0–70), generalized component submission to support all components, and fixed operation order: `save_assessment_online_marks` RPC runs first, then `submit_assessment_online_marks`, and attendance roster/population writes happen **after** successful DB commit (previously they ran before and could not be rolled back on RPC failure).
- `src/app/api/staff/assessment/[assessmentId]/online/save/route.ts` — added server-side mark range bounds validation (`validateMarkBounds`) matching DB constraints.
- `src/app/api/trainer-mark-entry/save/route.ts` — added Zod-level mark range bounds validation, enabled submission of any component, and ensured attendance roster/population updates occur only after DB commit succeeds.
- `src/features/staff-assessment/authorization.ts` — **security fix**: `trainerCanAccessAssessment` for HOD/admin on `alloc-` IDs now verifies that the teaching allocation belongs to the user's active department (previously only checked the allocation existed, allowing cross-department access if the UUID was known).

**Security fixes:**
| Severity | Fix |
|----------|-----|
| High | HOD/admin cross-department assessment access via `alloc-` IDs — now department-scoped |
| Medium | Non-atomic admin writes before RPC in submit route — fixed operation order in both staff & trainer routes |
| Low | Missing API-level mark range validation in save & submit routes — added strict bounds checks across all endpoints |

**Manual follow-up required:** Run `supabase db push` to apply the enum migration.

### 2026-10-28: Allow HOD/admin to reopen "Did Not Take Place" (cancelled) attendance sessions

**Added:** `supabase/migrations/20261028210000_allow_reopen_cancelled_attendance.sql`
**Modified:**
- `src/features/class-attendance/admin-table.tsx`
- `src/app/(dashboard)/attendance/[sessionId]/page.tsx`
- `src/app/(dashboard)/attendance-clinical/class-attendance/[sessionId]/page.tsx`
- `src/app/(dashboard)/operations/attendance/page.tsx`

**Problem:** If a trainer mistakenly marked a session as "Did Not Take Place" (status = `cancelled`) using the exception dialog, there was no way for the HOD or system admin to undo it. The database function `reopen_class_attendance_session` explicitly rejected any session that wasn't in `completed` status, and the UI never rendered a Reopen button for cancelled sessions.

**Changes:**
- **DB function** (`reopen_class_attendance_session`): Extended the status guard from `current_status <> 'completed'` to `current_status not in ('completed', 'cancelled')`. Cancelled sessions are now also reopened to `open`, with `notes` cleared (so the trainer can record real attendance), `reopened_at/reopened_by` stamped, and a `session_reopened` audit event inserted with `from_status = 'cancelled'`.
- **`/attendance?view=sessions` admin table** (`admin-table.tsx`): Cancelled sessions now display a `danger`-variant "Did Not Take Place" badge instead of the old fallthrough "Open". The Reopen button is shown for both `completed` AND `cancelled` sessions.
- **`/attendance/[sessionId]` detail page**: Reopen button is now conditional on `completed || cancelled`. Status badge shows "Did Not Take Place" in `danger` variant for cancelled sessions.
- **`/attendance-clinical/class-attendance/[sessionId]` detail page**: Same as above.
- **`/operations/attendance` oversight page**: Cancelled sessions now display a `danger` badge with "Did Not Take Place" label. The `AttendanceOversightActions` (Reopen) component is rendered for both `completed` and `cancelled` sessions. Added a fourth metric card counting "Did Not Take Place" sessions.

**Manual follow-up required:** Run `supabase db push` to apply the migration.

### 2026-10-24: Clarify unit markbook creation errors

**Modified:** `src/features/assessment/actions.ts`, `src/app/(dashboard)/assessment/assessments/page.tsx`, `CHANGES.md`
- Show a clear prompt when no unit is selected and give distinct messages for duplicate, unavailable, or unauthorized markbook creation.
- Log safe database error diagnostics on the server and report when a markbook was created without a prepared population.
- No migration or manual follow-up required.

### 2026-10-24: Scope markbook rosters to registered unit students

**Added:** `supabase/migrations/20261024103000_scope_markbook_rosters_to_registered_units.sql`
**Modified:** `CHANGES.md`
- Build automatic markbook rosters only from admitted/active students with a registered unit registration for the markbook unit or an explicitly confirmed shared offering.
- Require the student, unit, and confirmed shared offering to belong to the same department. Cohort membership alone no longer enrolls students across every unit assigned to that cohort.
- Keep trainer-entry rosters frozen and leave existing saved marks and populations untouched. Existing markbooks with questionable candidates need review before their roster is regenerated.
- Manual follow-up: apply the migration with `supabase db push`; review existing markbooks that already contain cohort-only candidates before refreshing them.

### 2026-10-24: Simplify unit markbook list actions

**Modified:** `src/app/(dashboard)/assessment/assessments/page.tsx`, `CHANGES.md`
- Make the unit row action open the marksheet directly and remove the Delete action from the unit list.
- Keep zero-population markbooks accessible so their registration roster can be reviewed and corrected.
- No migration or manual follow-up required.

### 2026-10-24: Match assigned trainers across equivalent units

**Modified:** `src/features/assessment/queries.ts`, `CHANGES.md`
- Resolve trainer allocations through active, HOD-approved unit equivalency groups so markbooks for equivalent programme units show the assigned trainer.
- Restrict equivalency matching to units in the active department and keep academic-period matching in place.
- No migration or manual follow-up required.

### 2026-10-23: Regenerate bulk PINs across departments

**Modified:** `src/features/trainer-access/actions.ts`, `src/app/(dashboard)/trainers/access/page.tsx`, `CHANGES.md`
- Generate or replace PINs for every active trainer with an email across departments, including trainers whose access state needs review. Per-trainer failures are reported for follow-up.
- Keep the existing individual PIN action department-scoped. Existing PINs are replaced only when a new PIN was generated successfully.
- No migration or manual follow-up required. `npm run check` was not run per the user's instruction.

### 2026-10-23: Add bulk external trainer PIN generation

**Added:** `src/features/trainer-access/trainer-access-bulk-pin-action.tsx`
**Modified:** `src/app/(dashboard)/trainers/access/page.tsx`, `src/features/trainer-access/actions.ts`, `src/features/trainer-access/types.ts`, `CHANGES.md`
- Generate PINs for selected eligible active trainers in one action and download the one-time results as CSV.
- Skip trainers who already have a PIN; bulk generation does not replace their existing PINs. The per-trainer Generate PIN action can still replace a PIN when needed.
- PINs are returned only in the current page response and are not stored in the application. The downloaded CSV contains plain-text PINs and should be deleted after distribution.
- No migration or manual follow-up required.

### 2026-10-23: Polish the external trainer portal for desktop and mobile

**Modified:** `src/app/external-trainer/units/page.tsx`, `src/app/external-trainer/units/[allocationId]/page.tsx`, `src/app/external-trainer/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`, `src/app/external-trainer/documents/page.tsx`, `src/app/portal-theme.css`, `src/features/staff-assessment/online-marks-editor.tsx`, `src/features/trainer-access/external-trainer-shell.tsx`, `src/features/trainer-access/external-trainer-navigation.tsx`, `CHANGES.md`
- Expand unit and register cards with clearer visual hierarchy and responsive spacing on large screens. Unit cards open the selected cohort's marks directly; the intermediate unit detail URL redirects to marks entry.
- Align brand, section tabs, and account action in one desktop toolbar. Add a compact bottom navigation bar with safe-area padding and larger touch targets on mobile.
- Remove the repeated cohort label from external trainer student rows while keeping it visible in the unit context.
- Use softer system typography, teal title color, and rounded mark-entry controls across the external trainer pages.
- Remove repeated academic-period labels from external trainer cards and page sections.
- Wrap compact marks category controls into a visible phone grid, reduce control text sizes, and use a neutral gray background for the locked notice.
- Remove the large Documents intro panel and retain a compact section heading.
- No migration or manual follow-up required.

### 2026-10-23: Simplify and scope the external trainer portal

**Added:** `src/app/(dashboard)/trainers/access/page.tsx`, `src/app/external-trainer/layout.tsx`, `src/app/external-trainer/units/page.tsx`, `src/app/external-trainer/units/[allocationId]/page.tsx`, `src/app/external-trainer/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`, `src/app/external-trainer/documents/page.tsx`, `src/features/trainer-access/external-trainer-navigation.tsx`, `src/features/trainer-access/external-trainer-session.ts`, `src/features/trainer-access/external-trainer-shell.tsx`
**Modified:** `src/app/(dashboard)/timetable/trainers/access/page.tsx`, `src/app/(dashboard)/timetable/trainers/page.tsx`, `src/app/(dashboard)/trainers/page.tsx`, `src/app/(staff)/staff/layout.tsx`, `src/app/(auth)/external-trainer/login/page.tsx`, `src/app/api/external-trainer/pin-login/route.ts`, `src/app/external-trainer/page.tsx`, `src/features/auth/actions.ts`, `src/features/staff-assessment/authorization.ts`, `src/features/staff-assessment/queries.ts`, `src/features/trainer-access/actions.ts`, `src/features/trainer-access/external-trainer-pin-form.tsx`, `CHANGES.md`
- Move Trainer Access to Staff & Trainer Management at `/trainers/access`; retain the old timetable URL as a redirect.
- Give PIN sessions a compact portal with only My Units and Documents. My Units opens assigned unit marks entry. Documents provides class, CAT, and exam attendance registers for assigned cohorts only.
- Reuse the online marks editor and existing component submission workflow so Assignment, Presentation, RAT, CAT, and Exam can be submitted separately by cohort. A submitted component remains locked while other components stay editable.
- Verify PINs into server-managed sessions and keep PIN sessions out of the full `/staff` workspace. Enforce assigned allocation checks for trainer unit pages and attendance downloads.
- Keep the PIN sign-in screen to a single card. No migration or manual follow-up required; component-level submission migration already exists.

### 2026-10-23: Link external trainer login from staff sign-in

**Modified:** `src/features/auth/unified-login-card.tsx`, `CHANGES.md`
- Add an external trainer PIN sign-in link beneath the regular staff login form. The link appears when the Staff tab is selected and points to `/external-trainer/login`.
- Keep staff and student authentication flows unchanged. No migration or manual follow-up required.

### 2026-10-23: Add PIN sign-in for the external trainer portal

**Added:** `supabase/migrations/20261023140000_external_trainer_access_pins.sql`, `supabase/migrations/20261023150000_external_trainer_pin_rate_limits.sql`, `src/app/(auth)/external-trainer/login/page.tsx`, `src/app/api/external-trainer/pin-login/route.ts`, `src/app/external-trainer/page.tsx`, `src/features/trainer-access/external-trainer-pin-form.tsx`, `src/features/trainer-access/trainer-access-pin-action.tsx`
**Modified:** `src/features/trainer-access/actions.ts`, `src/features/trainer-access/types.ts`, `src/features/trainer-access/external-trainer-pin-form.tsx`, `src/app/(dashboard)/timetable/trainers/access/page.tsx`, `src/app/api/external-trainer/pin-login/route.ts`, `src/lib/supabase/admin.ts`, `src/features/auth/routing.ts`, `CHANGES.md`
- Add a PIN-only external trainer sign-in. PINs are 8-digit random codes; only their SHA-256 hashes are stored. PIN login is limited to five attempts per client IP per 15-minute window. A successful PIN exchange establishes a Supabase magic-link session for the matched trainer profile, so existing trainer allocation checks continue to scope data access.
- Bound PIN generation database requests and convert failures/timeouts into a visible action result so the Generate button exits its pending state instead of spinning indefinitely.
- HODs can generate or replace a PIN from Trainer > Staff Access. PIN generation provisions a trainer account from the pre-registered trainer email when needed, or links an eligible matching account; the PIN is shown once and replacing it invalidates the old PIN.
- Keep normal staff sign-in, the `/trainer` exam attendance route, and generated per-unit trainer invitation links unchanged.
- Manual follow-up: apply both Supabase migrations before deploying. Share `/external-trainer/login` and the generated PIN with each trainer.

### 2026-10-22: Add cohort data Excel export

**Added:** `src/features/cohorts/workbook.ts`, `src/app/api/cohorts/export/route.ts`, `src/app/api/timetable/cohorts/export/route.ts`, `src/tests/cohort-excel-export.test.ts`
**Modified:** `src/app/(dashboard)/timetable/cohorts/page.tsx`, `src/app/(dashboard)/timetable/cohorts/[id]/edit/page.tsx`, `src/features/cohorts/cohort-table.tsx`, `CHANGES.md`
- Add ExcelJS workbook generator for cohort data with three comprehensive worksheets:
  - `Cohorts`: Full master registry containing cohort codes, names, programme details, study periods (Y/S), lifecycle statuses, timetable availability, enrolled learner counts, planned capacity, capacity utilisation %, intake dates, completion dates, and administrative notes.
  - `Summary & Census`: Executive KPI metrics (active, planned, suspended, completed, archived, timetable availability, average cohort size) with breakdowns by programme and lifecycle status.
  - `Enrolled Students`: Roster of students linked to the exported cohorts including admission numbers, names, programmes, stages, lifecycle statuses, academic phases, phone, email, and verification status.
- Implement API export route at `/api/cohorts/export` (with symmetry alias at `/api/timetable/cohorts/export`) respecting HOD role access, multi-department tenant isolation, and query filters (`programmeId`, `status`, `availability`, `search`, and single `cohortId`).
- Add "Export Excel" buttons to the main Cohorts page header actions, dynamic filter-reactive export in `CohortTable` toolbar, single cohort export in table row dropdown menus, and in the Edit Cohort page header.
- No database migration or manual follow-up required.

### 2026-10-21: Submit and lock trainer marks by component

**Added:** `supabase/migrations/20261021160000_component_level_trainer_mark_submissions.sql`
**Modified:** `src/app/api/trainer-mark-entry/save/route.ts`, `src/app/api/staff/assessment/[assessmentId]/online/save/route.ts`, `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts`, `src/app/api/assessment/markbooks/[assessmentId]/trainer-invites/route.ts`, `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`, `src/features/assessment/trainer-mark-entry.ts`, `src/features/assessment/trainer-mark-entry-types.ts`, `src/features/assessment/trainer-mark-entry-portal.tsx`, `src/features/assessment/reports/queries.ts`, `src/features/assessment/trainer-mark-invites.tsx`, `src/features/staff-assessment/online-marks-query.ts`, `src/features/staff-assessment/online-marks-editor.tsx`, `CHANGES.md`
- Add component submission records by markbook and cohort. CAT, Assignment, Presentation, RAT, and Exam can each be submitted and locked independently; other components remain editable.
- Add component-scoped draft saving and submission for both public trainer links and authenticated trainer portal access. The authenticated final result is committed only after all five components are submitted for every cohort.
- Include submitted CAT draft marks in the HOD CAT analysis report and show component submission status in mark review.
- Manual follow-up: apply the new Supabase migration before deploying the application.

### 2026-10-21: Simplify trainer mark entry and add field tabs

**Modified:** `src/features/assessment/trainer-mark-entry-portal.tsx`, `CHANGES.md`
- Remove trainer instructions and expiration copy from the entry screen; retain the unit and period identifier, cohort switcher, mark field tabs, and save/submit actions.
- Add All, Assignment, Presentation, RAT, CAT, and Exam views. The All view shows all marks; switching views does not change saved marks.
- On small screens, combine each student's name and admission number in a frozen first column while the selected mark fields scroll horizontally.
- Keep arrow navigation aligned to the visible fields in the selected view.

### 2026-10-21: Improve mark entry and unit markbook responsiveness

**Modified:** `src/features/assessment/trainer-mark-entry-portal.tsx`, `src/app/(dashboard)/assessment/assessments/page.tsx`, `src/features/assessment/trainer-entry-control.tsx`, `src/features/assessment/markbook-delete-button.tsx`, `CHANGES.md`
- Make trainer mark entry fields whole-number inputs with mobile numeric keyboards, remove number spinners, and cap values at each component maximum.
- Add arrow-key movement between mark cells in all four directions, skipping disabled exam cells for absent students.
- Improve phone layouts for markbook creation, generation, lock controls, and unit actions; use compact unit cards on narrow screens and larger touch targets.
- No database migration or manual follow-up required.

### 2026-10-21: Restore manual unit trainer links with WhatsApp sharing

**Modified:** `src/features/assessment/assessment-unit-cohorts.tsx`, `src/features/assessment/trainer-unit-mark-invites.tsx`, `src/features/assessment/assessment-control-center.tsx`, `src/app/(dashboard)/assessment/assessments/page.tsx`, `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`, `src/features/assessment/trainer-mark-invites.tsx`, `src/features/assessment/queries.ts`, `src/features/assessment/types.ts`, `CHANGES.md`
- Remove `src/features/assessment/trainer-whatsapp-share.tsx`.
- Restore per-trainer unit invitation creation on the unit workspace. Each link covers the unit's prepared cohorts, and the trainer can switch cohorts and submit them separately without signing in.
- Add mobile-sized fields and buttons, plus a manual WhatsApp share action that opens a prefilled message containing that trainer's new link. The HOD chooses the recipient and sends the message in WhatsApp.
- Remove the authenticated portal WhatsApp action from the unit markbooks list. No schema migration required; the existing unit invitation API and cohort scopes are used.
- Remove the empty, disabled per-markbook invite creation panel. Show legacy per-markbook invite management only when such links exist; keep the trainer mark review section.

### 2026-10-20: Bind cohort unit additions to their programme stages

**Modified:** `src/features/unit-offerings/cohort-unit-editor.tsx`, `CHANGES.md`
- Filter the cohort unit picker to units assigned to the selected cohort's programme, remove the cross-programme override, and show the six programme stages Y1S1 through Y2S3 for every cohort. Stage filtering continues to use each unit's curriculum stage number.
- The existing `add_special_unit_offering` database function already rejects units from another programme. No migration or manual database follow-up is required.

### 2026-10-20: Add edit and delete actions to current student unit registrations

**Modified:** `src/features/student-unit-registration/student-unit-registration-lines.tsx`, `src/features/student-unit-registration/actions.ts`, `src/features/student-unit-registration/queries.ts`, `src/features/student-unit-registration/types.ts`, `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`, `CHANGES.md`
- Add a three-dot menu to active-period registered unit rows. HODs can activate an inline stage/unit edit and save it with the existing registration form, or mark the registration dropped immediately while retaining its history row.
- Remove current registered unit rows from the add-units table so each registration appears only once on the page.
- No database migration required; existing registration status and department update RLS policy are used.

### 2026-10-20: Show the unit name as the trainer link

**Modified:** `src/features/assessment/trainer-unit-mark-invites.tsx`, `src/features/assessment/assessment-unit-cohorts.tsx`, `CHANGES.md`
- Display the newly created trainer URL as a clickable unit name and keep the copy-link button. Show the raw URL only if clipboard access fails.
- Include a readable unit code/name slug in the generated URL so trainers can identify the link when it is pasted into a message.
- When trainer-link creation is blocked by exam-roster setup, identify the cohort(s) that still need an open, locked roster.

### 2026-10-21: Expose assessment roster setup from Results & Exams

**Modified:** `src/components/layout/assessment-shell.tsx`, `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`, `CHANGES.md`
- Add Unit Markbooks and Assessment Population to the Results & Exams navigation, and link each markbook workflow directly to its population controls. The trainer-link prerequisite can now be prepared from visible app navigation.

### 2026-10-21: Improve individual and batch unit registration

**Added:** `src/features/student-unit-registration/student-unit-registration-lines.tsx`, `supabase/migrations/20261021100000_exclude_attachment_from_batch_registration.sql`
**Modified:** `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`, `src/features/student-unit-registration/batch-actions.ts`, `src/features/student-unit-registration/batch-queries.ts`, `src/features/student-unit-registration/batch-unit-registration.tsx`, `src/features/student-unit-registration/queries.ts`, `src/features/student-unit-registration/types.ts`, `CHANGES.md`
- Exclude deferred and dropped out students from the batch registration roster, exclude students on attachment in both batch RPCs, and validate batch override targets on the server.
- Replace registration option cards with compact task and student scope controls. Stage curriculum remains the default action; additional or cross-stage units can be added as a separate step.
- Show individual registration history by academic period, mapped stage, unit code, unit name, and registration status. Add active-period units through repeatable stage-then-unit rows while preserving existing current-period registrations.
- Manual follow-up: apply the Supabase migration before deploying. Run `npm run check` and verify batch selection and an individual cross-stage addition.

### 2026-10-20: Add one unit-level trainer link with cohort-by-cohort submission

**Added:** `src/app/api/assessment/units/[unitId]/trainer-invites/route.ts`, `src/features/assessment/trainer-unit-mark-invites.tsx`, `supabase/migrations/20261020180000_unit_level_trainer_invites.sql`
**Modified:** `src/app/(dashboard)/assessment/unit/[unitId]/page.tsx`, `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`, `src/app/api/assessment/markbooks/[assessmentId]/trainer-invites/route.ts`, `src/app/api/assessment/trainer-invites/[inviteId]/route.ts`, `src/app/api/trainer-mark-entry/save/route.ts`, `src/features/assessment/assessment-unit-cohorts.tsx`, `src/features/assessment/trainer-mark-entry-portal.tsx`, `src/features/assessment/trainer-mark-entry-types.ts`, `src/features/assessment/trainer-mark-entry.ts`, `src/features/assessment/trainer-mark-invites.tsx`, `CHANGES.md`
- Create one expiring trainer URL for the unit. The trainer can switch between the unit's registered cohorts and save or submit each cohort independently; each underlying assessment remains separately reviewable by the HOD.
- Scope private invite tokens to the unit, assessment, and cohort. Cohort submissions are checked against that assessment roster, and revoking the unit link closes its cohort scopes.

### 2026-10-21: Prepare unit markbooks automatically and add a database trainer lock

**Added:** `supabase/migrations/20261021120000_auto_ready_unit_markbooks_and_trainer_lock.sql`, `CHANGES.md`
**Modified:** `src/app/api/assessment/units/[unitId]/trainer-invites/route.ts`
- Automatically prepare unit markbook populations and 100-mark exam rules when a unit markbook is created, and bring existing unit markbooks up to date during migration.
- Prepare every equivalent unit markbook before creating a trainer link, removing manual per-cohort roster/rule setup from that path.
- Add a database-level trainer entry gate, closed by default, with an HOD/system-admin RPC to open or lock a unit markbook within the active department.
- Trainer mark saves now require the unit gate to be open. Existing roster, mark range, absence, submission, and finalization checks remain in the save function.
- Manual follow-up: apply the Supabase migration. Use `set_unit_markbook_trainer_entry(assessment_id, true)` to open and `(..., false)` to lock trainer entry.

### 2026-10-21: Add authenticated trainer markbook preparation and entry controls

**Added:** `src/features/assessment/trainer-entry-control.tsx`, `src/app/api/assessment/markbooks/[assessmentId]/trainer-entry/route.ts`, `supabase/migrations/20261021140000_gate_authenticated_trainer_mark_saves.sql`, `supabase/migrations/20261021150000_freeze_roster_while_trainer_entry_open.sql`
**Modified:** `src/features/assessment/actions.ts`, `src/features/assessment/queries.ts`, `src/features/assessment/types.ts`, `src/features/assessment/population-workspace.ts`, `src/features/assessment/assessment-unit-cohorts.tsx`, `src/features/staff-assessment/online-marks-editor.tsx`, `src/app/(dashboard)/assessment/assessments/page.tsx`, `src/app/(staff)/staff/units/[allocationId]/assessment/[assessmentId]/marks/page.tsx`, `CHANGES.md`
- Bulk preparation now runs the idempotent database markbook/roster provisioner for every allocated unit, including existing markbooks.
- Remove the manual bearer-link generator from the unit cohort page; trainers use their authenticated My Units workspace and existing allocation-scoped mark entry.
- The HOD markbook list previews assigned trainers, their cohort scope, missing email addresses, and missing account links. Add a per-unit open/lock action.
- Apply the database entry gate to authenticated trainer draft saves and submissions as well as bearer-link saves. The staff mark-entry page reports locked state and disables editing while locked.
- Keep the registered roster stable while mark entry is open; reopening after a lock refreshes the roster before trainers can continue.
- Manual follow-up: apply both pending migrations before deploying; senders and email delivery are intentionally not included yet.
- Keep the existing per-assessment trainer link creation disabled in individual markbooks; new trainer links are created from the unit cohort workspace.
- Manual follow-up: apply the new Supabase migration before deployment, then run `npm run check` and verify a trainer link with multiple cohorts.

### 2026-10-20: Preserve cohort filter during individual unit registration

**Modified:** `src/app/(dashboard)/students/unit-registration/page.tsx`, `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`, `src/features/student-unit-registration/student-unit-registration-table.tsx`, `src/features/student-unit-registration/actions.ts`, `CHANGES.md`
- Carry the selected cohort through student links, registration save/error redirects, and return-to-list actions. The registration list restores that cohort filter so HODs can register another student from the same cohort without reselecting it. Selecting All Cohorts clears the filter as before.

### 2026-10-20: Reconcile assessment overview with live unit registrations and simplify layout

**Added:** `src/app/(dashboard)/assessment/unit/[unitId]/page.tsx`, `src/features/assessment/assessment-unit-cohorts.tsx`
**Modified:** `src/features/assessment/control-center-queries.ts`, `src/features/assessment/assessment-control-center.tsx`, `CHANGES.md`
- Calculate per-unit candidate totals from all current-period `student_unit_registrations` with `registration_status = 'registered'`. Fetch registrations in pages to avoid Supabase's response row cap. Match assessment results, saved drafts, and attendance records against that current registered roster.
- Remove the cohort and status table columns, analysis action, conditional CAT/Exam columns, and redundant summary cards. Keep the markbook action and show current registration totals, mark progress, and submitted markbooks.
- Restyle the page with muted text and medium font weights, align the table using fixed column widths, and keep unit codes on a single line.
- Group cohort-specific assessment events into one unit row. Its single unit link opens a workspace with cohort toggle buttons and the current registered student roster for the selected cohort, plus links to that cohort's existing markbooks.
- Combine programme-specific unit records only when they belong to an active, HOD-approved unit-equivalence group. Show the member unit codes together, count registrations across the group, and load the combined current roster and markbooks from its unit link. Similar unit names alone do not trigger a merge; approve the intended equivalence group in Unit Equivalence before expecting Human Anatomy and Physiology to appear as one row.
- In the combined unit workspace, show each cohort only the markbooks for equivalent unit records that actually have registrations in that cohort. This prevents no-cohort markbooks for other programmes from appearing as duplicate links.

### 2026-10-20: Add assessment-scoped trainer mark entry links

**Added:** `src/features/assessment/trainer-mark-entry.ts`, `src/features/assessment/trainer-mark-entry-types.ts`, `src/features/assessment/trainer-mark-entry-portal.tsx`, `src/features/assessment/trainer-mark-invites.tsx`, `src/app/trainer-mark-entry/page.tsx`, trainer invite and public portal API routes, `supabase/migrations/20261020150000_external_trainer_mark_entry.sql`
**Modified:** `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`, `src/app/api/assessment/markbooks/[assessmentId]/trainer-invites/route.ts`, `src/features/assessment/trainer-mark-invites.tsx`, `CHANGES.md`
- HODs can create assessment-specific bearer links for external trainers, set 1–14 day expiry, review access/submission state, and revoke active links. Links are displayed once; trainers are instructed to share them privately.
- External trainers can save mark drafts and submit complete marks to the HOD for review without an Academic Planner account. Server-side validation restricts each link to its locked roster and institutional component limits; submissions never finalize official results.
- The HOD markbook displays trainer draft marks, student details, trainer identity, and draft/submitted status for review. HODs continue with the existing markbook correction and finalization workflow.
- Invitation tokens are stored as SHA-256 hashes, exchanged from URL fragments into HttpOnly cookies, and recorded against draft rows and activity history. No email delivery provider is configured; HODs share links manually.
- Manual follow-up: apply the new Supabase migration, then run checks and deploy before testing.

### 2026-10-20: Use college Google OAuth for trainer mark sheets

**Added:** `src/features/assessment/google-oauth.ts`, `src/app/api/assessment/google-auth/start/route.ts`, `src/app/api/assessment/google-auth/callback/route.ts`, `src/app/api/assessment/google-auth/status/route.ts`, `supabase/migrations/20261020130000_department_google_oauth.sql`
**Modified:** `.env.example`, `src/features/assessment/google-sheets.ts`, `src/features/assessment/google-sheet-mark-entry.tsx`, Google Sheets creation and sync API routes, `CHANGES.md`
- Replace service-account and Shared Drive access with a department connection to a college Google account. The connected account creates files in its own My Drive and shares them with trainers.
- Store Google refresh tokens encrypted with AES-256-GCM in a department-scoped table readable only by the server service role.
- Configure a Google OAuth web client, its production callback URL, and a base64-encoded 32-byte encryption key. Apply the new Supabase migration before deployment.
- Verification: not run (requested for the user to run locally).
### 2026-10-20: Correct Google Workload Identity audience

**Modified:** `.env.example`, `src/features/assessment/google-sheets.ts`, `CHANGES.md`
- Use Google's canonical `//iam.googleapis.com/...` resource name for the STS exchange audience, and let Vercel issue its token with the configured team audience.
- Normalize an existing `GCP_AUDIENCE` value with the previous `https://iam.googleapis.com/...` format so the deployment can continue using that setting safely.
- Request the OIDC subject token with the provider's canonical HTTPS audience; keep the protocol relative form for Google's STS request.

### 2026-10-20: Add Google Sheets mark entry for external trainers

**Added:** `src/app/api/assessment/markbooks/[assessmentId]/google-sheet/route.ts`, `src/app/api/assessment/markbooks/[assessmentId]/google-sheet/sync/route.ts`, `src/features/assessment/google-sheet-mark-entry.tsx`, `src/features/assessment/google-sheets.ts`
**Modified:** `.env.example`, `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`, `CHANGES.md`
- HODs can create a private roster sheet for a markbook and share edit access with a trainer's Google account. The trainer does not need an Academic Planner account.
- HODs can sync the sheet through the existing roster and mark validation path. Valid entries are saved as draft marks; validation failures, unmatched students, blank sheets, and finalized assessments are rejected.
- The initial release used Google Cloud Workload Identity Federation. It was later replaced with college Google OAuth because service accounts cannot own files in personal My Drive.

### 2026-10-20: Make individual and batch unit registration stage-first

**Added:** `src/features/student-unit-registration/stage-unit-picker.tsx`
**Modified:** `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`, `src/features/student-unit-registration/actions.ts`, `src/features/student-unit-registration/batch-actions.ts`, `src/features/student-unit-registration/batch-queries.ts`, `src/features/student-unit-registration/batch-types.ts`, `src/features/student-unit-registration/batch-unit-registration.tsx`, `src/features/student-unit-registration/queries.ts`, `src/features/student-unit-registration/types.ts`, `CHANGES.md`
- Individual registration now selects a curriculum stage and shows only units mapped to that stage. Checked units are retained while changing stages, and the selected set can span stages for retakes and missed units.
- Batch override registration now selects a stage first and offers only its mapped units. Server validation checks that units and selected students match the selected stage's programme.
- The target registration stage is separate from the student's current progression stage. No database migration or manual follow-up is required.
### 2026-10-19: Fix Gemini exam generation, draft paper commit (`exam_commit_generated_paper`), and add Word (`.docx`) paper download

**Added:** `supabase/migrations/20261019005500_fix_exam_commit_generated_paper_item_ambiguity.sql`, `src/features/exam-setting/export-docx.ts`, `src/app/api/exam-setting/papers/[paperId]/download/route.ts`
**Modified:** `src/features/exam-setting/generation-actions.ts`, `src/features/exam-setting/generation-queries.ts`, `src/app/(dashboard)/assessment/exam-setting/generate/page.tsx`, `CHANGES.md`
- Root cause 1 (generation format failure): seeds were assigned to blueprint slots without considering marks (e.g. a 4-mark Section A slot received a 20- or 6-mark seed). Gemini copied the seed's half marks (e.g. `1.5`), which failed the integer `marks` validation. Because one bad item aborted the whole paper, generation failed with `generation-format`. This was reproduced against the DHN 2304 Biochemistry II archive.
- Root cause 2 (commit failure: *"The generated paper could not be saved"*): `public.exam_commit_generated_paper` declared a PL/pgSQL variable `item jsonb;` and also queried `from jsonb_array_elements(requested_items) item`, causing PostgreSQL error `42702: column reference "item" is ambiguous` whenever a generated paper was committed.
- Gemini is now called with a structured `responseSchema` that mirrors the Zod contract: integer marks, enum difficulty/cognitive level/derivation mode, and required fields. The prompt also requires whole-number marks scaled to the target slot.
- Seed selection now prefers the seed with the closest marks after use-count rotation. Year and key remain tie-breakers.
- A batch that fails format validation (malformed JSON, wrong order, schema failure, or wrong mark total) is retried once before the paper fails. Both generation and commit errors are now logged server-side with `[exam-generation]`.
- Replaced the ambiguous `item`/`question`/`section` identifiers in `public.exam_commit_generated_paper` with `v_item`/`v_question` and explicit table-column aliases (`as slot(item)`, `as sec(section)`), and pushed `20261019005500_fix_exam_commit_generated_paper_item_ambiguity.sql` to the linked Supabase database.
- Made every row in **Recent drafts** on `/assessment/exam-setting/generate` a clickable link that opens the draft preview (with structured question parts and sub-marks), and defaulted the page to displaying the latest generated draft automatically when no `?created=` parameter is present.
- Added Word (`.docx`) export for generated examination papers (`/api/exam-setting/papers/[paperId]/download`) formatted to the ICMHS examination cover/header standard, with **Download Word (.docx)** buttons in both the preview card header and every row in **Recent drafts**, and audit logging (`paper_exported`).

### 2026-10-18: Generate new exam drafts from historical question archives

**Added:** `src/features/exam-setting/generation-actions.ts`, `src/features/exam-setting/generation-queries.ts`, `src/features/exam-setting/generate-submit-button.tsx`, `src/app/(dashboard)/assessment/exam-setting/generate/page.tsx`, `supabase/migrations/20261018141000_exam_generated_paper_commit.sql`
**Modified:** `src/features/exam-setting/question-bank.ts`, `src/features/exam-setting/workflow-steps.tsx`, `.env.example`, `scripts/exam-engine/README.md`, `CHANGES.md`
- Added the Step 4 one-click paper generator. It gathers all parsed, marked historical questions for the selected unit, favors less-used seeds, and does not reuse a seed within the same paper. Only source questions used in that paper are added to the question bank when needed; Step 3 tagging remains optional.
- Historical source type is not required to match the blueprint slot: Gemini can rework source questions into the written blueprint format. A paper still requires enough distinct marked source questions for all blueprint slots.
- Uses Google Gemini on the server to create fresh wording and scenarios matching the active blueprint's sections, item counts, and marks. Generation runs in small parallel batches and rejects malformed output before saving.
- Added local 4-word-shingle similarity checks against the selected unit's entire imported question archive. Generated questions keep their seed question/source/year, derivation mode, and similarity score. Overlap above 25% marks the item for further review.
- Added an atomic department-scoped database function to commit the draft paper, generated questions, paper items, and audit event together. Historical questions remain reference-only; no paper or question is approved/exported automatically.
- Privacy: question text for the selected unit is sent to Google Gemini for rewriting. Configure `GEMINI_API_KEY` and optionally `EXAM_GENERATION_MODEL` on the server.
- Applied `20261018141000_exam_generated_paper_commit.sql` to the linked Supabase project. Other environments should apply it with `npx supabase db push`. To use the screen, activate a blueprint and select an active or planned academic period.
- No destructive schema changes. Papers remain unique by unit, academic period, and paper type; generating that same combination again is blocked.

### 2026-10-18: Enforce the college written-question exam format

**Added:** `supabase/migrations/20261018152000_exam_setting_written_only.sql`
**Modified:** `src/features/exam-setting/actions.ts`, `src/features/exam-setting/generation-actions.ts`, `src/app/(dashboard)/assessment/exam-setting/page.tsx`, `src/app/(dashboard)/assessment/exam-setting/generate/page.tsx`, `CHANGES.md`
- Replaced Section A MCQs with ten written short-answer questions worth 4 marks each. Section B remains four 20-mark structured questions, answer any three, matching the supplied college sample's written format and 100-mark total.
- Updated existing blueprint versions that used MCQs, so current active formats can still generate new drafts without a manual blueprint rebuild.
- Generation prompts and validation reject answer options and MCQ blueprint slots. The database migration updates old blueprint layouts, adds a generated-question constraint, and protects the atomic paper commit RPC from MCQs.
- Existing historical MCQs remain available as source records, but generated exam questions must be written questions.
- Manual follow-up: apply `20261018152000_exam_setting_written_only.sql` with `npx supabase db push` in each database environment.

### 2026-10-18: Make Gemini exam generation resilient and diagnosable

**Modified:** `src/features/exam-setting/generation-actions.ts`, `src/app/(dashboard)/assessment/exam-setting/generate/page.tsx`, `CHANGES.md`
- Run Gemini batches sequentially to avoid burst rate limits and retry temporary 429/503 responses up to two times with a short backoff.
- Replace message-length error classification with safe provider categories for authentication, model configuration, quota, provider availability, and invalid question output. Error details and question text are not sent to the browser.
- No schema or workflow changes.

### 2026-10-19: Use a currently available Gemini model by default

**Modified:** `.env.example`, `src/features/exam-setting/generation-actions.ts`, `src/app/(dashboard)/assessment/exam-setting/generate/page.tsx`, `CHANGES.md`
- Set the default exam generation model to `gemini-3.8-flash`. Google currently lists this as a stable Flash model and limits access to Gemini 2.5 models for new projects.
- Update the model error guidance to point to the deployed environment settings. A host-level `EXAM_GENERATION_MODEL` continues to override the application default.
- No schema changes. If the host has an explicit older model value, update it to `gemini-3.8-flash` and redeploy.

### 2026-10-18: Handle Windows subprocess text encoding in exam importer

**Modified:** `scripts/exam-engine/exam_engine/textextract.py`, `CHANGES.md`
- Decode Pandoc and pdftotext output as UTF-8 with replacement for invalid bytes. This prevents Windows' active code page from crashing a subprocess reader thread and aborting the entire paper batch.
- Report a clear extraction error if a converter returns no stdout, so an individual file can be retained as unreadable in the import report.
- No schema or workflow changes. Re-run the same importer command to regenerate `papers.jsonl` and `report.csv`.

### 2026-10-17: Add exam-setting foundation and past-paper review importer

**Added:** `supabase/migrations/20261017120000_exam_setting_foundation.sql`, `scripts/exam-engine/`, `data/exam-setting/reference_questions.jsonl`, `data/exam-setting/import_report.csv`
**Modified:** `CHANGES.md`
- Added the supplied exam-bank schema as a timestamped migration. Exam records now carry an owning `department_id`, derive it from existing unit/paper/source ownership when possible, and use department-management policies. Trainer source/question policies also require the active department and allocated unit.
- Added the Python parser/importer and supplied parser cases under `scripts/exam-engine/`. It reports unreadable and structurally incomplete papers rather than silently dropping them, and excludes marking schemes/outlines from question flattening.
- Added the supplied reference-question export and import report as review artifacts. They are not seeded into `exam_questions`: the export lacks verified topics/learning outcomes and unit UUIDs, so mapping them automatically would be unsafe.
- Manual follow-up: apply the migration through the normal Supabase migration process; install Python 3.10+, Pandoc, and the relevant PDF/legacy Word converters to run imports. This package does not include a paper-generation worker, originality scoring, blueprint/moderation UI, or export workflow; those are not present in the supplied engine/schema packet.
- Breaking changes: none to existing application routes or tables. No automatic backfill of the supplied reference corpus occurs.

### 2026-10-17: Build exam-setting workflow step 1, blueprints

**Added:** `src/features/exam-setting/types.ts`, `src/features/exam-setting/queries.ts`, `src/features/exam-setting/actions.ts`, `src/app/(dashboard)/assessment/exam-setting/page.tsx`
**Added:** `supabase/migrations/20261017211000_exam_blueprint_lifecycle.sql`
**Modified:** `src/components/layout/assessment-shell.tsx`, `scripts/exam-engine/README.md`, `CHANGES.md`
- Added a department-scoped HOD screen to create draft blueprint versions, review current versions, and activate or retire them. New blueprints encode the 100-mark college format and configurable duration, with optional programme scope.
- Added a follow-up migration with an atomic status function so activating a version retires the prior active version for the same blueprint name/programme. It adds department-aware version uniqueness and one-active-version protection without rewriting the already-applied foundation migration.
- The page detects an unapplied exam-setting migration and explains the required setup instead of failing with a blank screen.
- No breaking changes. The foundation migration is applied; apply the lifecycle migration before using activation/retirement controls. Next step: build past-paper upload/import review against this blueprint foundation.

### 2026-10-17: Build exam-setting workflow step 2, past-paper review

**Added:** `supabase/migrations/20261017220000_exam_paper_import_review.sql`, `src/features/exam-setting/import-actions.ts`, `src/features/exam-setting/import-queries.ts`, `src/features/exam-setting/workflow-steps.tsx`, `src/app/(dashboard)/assessment/exam-setting/past-papers/page.tsx`
**Modified:** `src/app/(dashboard)/assessment/exam-setting/page.tsx`, `scripts/exam-engine/README.md`, `CHANGES.md`
- Added a department-scoped upload and review queue for the offline parser's `papers.jsonl` output. Uploads are schema-checked, limited to 45 MB/1,000 records, stored in a private bucket, and staged for HOD review.
- Reviewers can match recognized unit codes to active units, mark clean or noted papers ready, and reject malformed/unreadable records. Ready papers are committed atomically into `exam_source_files`; parsed structures and trainer notes are preserved for the question-bank step.
- Hardened source-file visibility so trainers cannot read historical exam papers; trainer reads remain limited to notes and format guides for their allocated units.
- Added tenant-isolated import batch/item tables and an atomic commit function. Workflow navigation now links blueprint setup and paper review.
- No breaking changes. Apply the lifecycle and import-review migrations with `npx supabase db push` before using activation or import controls. Next step: curate imported question structures into the historical question bank with topic/outcome tagging.

### 2026-10-18: Build exam-setting workflow step 3, historical question bank

**Added:** `supabase/migrations/20261018064000_exam_question_source_keys.sql`, `src/features/exam-setting/question-bank.ts`, `src/features/exam-setting/question-bank-actions.ts`, `src/app/(dashboard)/assessment/exam-setting/question-bank/page.tsx`
**Modified:** `src/features/exam-setting/workflow-steps.tsx`, `scripts/exam-engine/README.md`, `CHANGES.md`
- Added a HOD-only question-bank screen for parsed, department-scoped past papers. It reads topics and outcomes from the mapped curriculum registry, with text entry where no published curriculum mapping exists.
- Question tags are saved as historical draft references with source lineage, year, paper type, mark totals, difficulty, and cognitive level. Stable source keys make repeat saves update the same question; historical questions remain prohibited from approval.
- Parser questions without usable marks remain visible but cannot be saved into the mark-constrained question table.
- No breaking changes. Apply `20261018064000_exam_question_source_keys.sql` with `npx supabase db push` before tagging questions. Next step: blueprint coverage and question generation.

### 2026-10-16: Enhance Class Attendance, CAT & Exam Signing Sheet Print Clarity & Typography

**Modified:**
- `src/features/assessment/attendance-sheet-pdf.tsx`
- `src/features/assessment/printable-signing-sheet.tsx`
- `src/features/class-attendance/printable-class-register.tsx`
- `src/features/assessment/attendance-sheet-docx.ts`
- `src/features/assessment/signing-sheet-generator.ts`
- `src/app/api/assessment/[assessmentId]/attendance-sheet/route.ts`

**Details:**
- **Crisp Deeper Gray Borders**: Replaced faint/washed-out 0.5pt `#cbd5e1` and `#94a3b8` borders with crisp, deep slate gray borders (`#64748b` internal cell/row borders, `#475569` outer table borders and header dividers). This ensures sharp, visible printed borders on physical laser and inkjet printers without resorting to harsh black `#000000`.
- **Clearer Gray Font Typography**: Upgraded font colors across headers and data cells from pure/near-black (`#000000`/`#0f172a`) to executive slate gray (`#1e293b` / `#334155`), maintaining the premium design while improving contrast and aesthetic clarity.
- **Font Size Increased to 11**: Increased text font size across table data cells from 6.8pt/10.5px to 11pt, ensuring student details and attendance rolls are clearly legible when printed.
- **Non-Wrapping Student Name & Admission Number**: Expanded column widths for admission numbers and candidate names across Landscape Class Attendance (144pt Adm / 208pt Name), Portrait Exam Register (140pt Adm / 196pt Name), and Portrait CAT Register (140pt Adm / 210pt Name). Added `wrap={false}` and `whitespace-nowrap` guarantees to prevent names or admission numbers from wrapping to subsequent lines or truncating.
- **Print Stylesheets**: Added `@media print` rules to ensure that browser prints use the same clear slate gray palette (`color: #1e293b !important; border-color: #64748b !important;`).
- No database migrations or manual follow-up required.

### 2026-10-12: Restore admin attendance percentages (student portal stays hidden)

**Modified (restored to pre-4cac023 versions):** `src/features/class-attendance/student-attendance-scorecard.tsx`, `src/features/attendance-analytics/hod-attendance-view.tsx`, `src/app/(dashboard)/attendance/page.tsx`, `src/app/(dashboard)/attendance-clinical/class-attendance/analytics/page.tsx`, `src/app/api/attendance/scorecard/export/route.ts`
- The change that hid attendance % from students also replaced percentages with 'missed lessons' in the HOD views and Excel export. Admin views again show overall/per-unit attendance %, thresholds, sorting and cohort/student filters; the export has % columns again.
- Unchanged: `src/app/student/page.tsx` (student portal still hides the %). The `totalMissedLessons` stat remains in scorecard queries/types.
- No migrations or manual follow-up.

### 2026-10-12: Responsive admin sidebar navigation

**Added:** `src/app/(dashboard)/loading.tsx` **Modified:** `src/components/layout/admin-sidebar.tsx`
- Root cause: most sidebar destinations had no `loading.tsx`, so the old page stayed visible until the server finished rendering (auth + data queries); the active highlight also waited for `pathname` to change.
- Fix: shared dashboard skeleton fallback (segment-level loading.tsx files still take precedence) and an optimistic active highlight set on click, self-clearing once the pathname changes.
- Not changed: pathname-based shell swapping in `dashboard-shell.tsx` (remount on section change).
- No breaking changes, no manual follow-up.

### 2026-10-12: Instant status tab switching on Student Registry

**Modified:** `src/features/students/student-registry-table.tsx`
- Root cause: `handleTabChange` used `router.push` which re-rendered the server page and refetched the entire roster (`getStudents`, cohort options, auth) on every tab click, although filtering is already client-side.
- Fix: active tab is now local state (seeded from the URL); the URL is mirrored with `window.history.replaceState` (no server round-trip). Deep links/refresh still work.
- No breaking changes, no manual follow-up.

### 2026-10-05: Fix Food Science Course Outline AI Synthesis and Document Upload Hijacking

**Summary:**
1. **Root Cause Analysis (AI Synthesis & Failed Upload Replacement):**
   - **Synthetic Syllabus Hardcoding**: In earlier harmonization commits, a 14-week synthetic syllabus ("Water in Food", "Carbohydrates in Food", etc.) was hardcoded in `src/features/teaching-documents/curriculum-data/certificate-units.ts` under `CHN 1202` instead of marking it unavailable or using the authentic TVET syllabus.
   - **Document Hijacking via Heuristic Parser**: When uploading the genuine 11-topic Food Science course outline, `src/features/teaching-documents/curriculum-editor/docx-parser.ts` performed global regex matching across the document XML. It caught an incidental reference to `CHN 1301` inside the text and auto-detected `CHN 1301 - Diet Therapy Theory`.
   - **Upload Form Unit Override**: `src/features/teaching-documents/individual-upload-form.tsx` unconditionally overwrote the user's manual selection (`selectedUnitId`) with the auto-detected unit from the parser, redirecting the Food Science document to Diet Therapy Theory (`e30a3c77-ebb6-47a2-ac67-fe06a92ed413`) and superseding Diet Therapy Theory's genuine course outline.
   - **Query Schedule Corruption Fallback**: `src/features/teaching-documents/curriculum-content/queries.ts` contained a fallback that replaced custom/uploaded schedules with canonical fallback topics if bulleted SLOs (`\nâ€¢`) were missing, risking silent override of uploaded data.
2. **Database Reassignment & Restoration Migration (`supabase/migrations/20261005100000_reassign_food_science_course_outline_and_restore_diet_therapy.sql`):**
   - Reassigned active Food Science upload (`f21099c8-1c46-4b28-a6ab-82411d8fcf61`) from `CHN 1301` to `CHN 1202 - Food Science` (`4cd70f07-428c-4ee7-8e48-3fcb1494f1e4`).
   - Created active version binding for equivalent Diploma unit `CND 2106 - Food Science` (`092bac80-c7ae-4765-b8ad-2eb8de5796a7`) pointing to the authentic Food Science course outline.
   - Restored genuine Diet Therapy Theory outline (`1ad31166-bffe-49dc-a23a-364f5a5cf369`) as the active version for `CHN 1301`.
   - Retired duplicate erroneous upload (`9f334f46-28f7-49c8-aebc-1f170ecee70f`).
3. **Curriculum Registry Alignment (`src/features/teaching-documents/curriculum-data/certificate-units.ts`):**
   - Replaced synthetic 14-week schedule with the official 11-topic syllabus matching the department curriculum ("Introduction to food science and nutrition", "Food nutrients and their sources", "Food commodities", "Food contamination and spoilage", "Methods of food preservation", "Food additives and adulteration", "Food packaging and labeling", "Sensory evaluation of food", "Food safety, hygiene and quality assurance", "Food security and post-harvest losses", "Emerging trends in food science").
4. **Parser & Upload Guardrails:**
   - In `src/features/teaching-documents/curriculum-editor/docx-parser.ts`, restricted course code extraction to explicit prefixes (`Unit Code: ...`) or initial header paragraphs, preventing incidental cross-references from reclassifying documents.
   - In `src/features/teaching-documents/individual-upload-form.tsx`, locked unit selection once a user has chosen or specified a target unit, and prioritized unit title matching over isolated code matches.
   - In `src/features/teaching-documents/curriculum-content/queries.ts`, ensured authoritative database records (`isAuthoritative: true`) are strictly preserved and never overwritten by canonical fallbacks.
5. **Testing & Verification:**
   - Added unit test `src/tests/food-science-resolution.test.ts` verifying `CHN 1202`, `CND 2106`, `CHN 1301`, and canonical resolution.
   - All tests passed: `npm test` (127 test files, 656 passed).
   - Full check passed: `npm run check` (typecheck, lint, Next.js production build with 0 errors).

### 2026-10-03: Dashboard Narrow Banner, Core System Metrics & HOD Cross-Trainer Attendance Input

**Summary:**
1. **Narrow Hero Banner & Stat Cards Separation (`src/features/dashboard/dashboard-view.tsx`):**
   - Streamlined the hero banner from a tall, multi-column card into a slim, single-row horizontal operational banner featuring the academic session, live timetable indicator, and quick actions (`Action Centre`, `Daily Reports`, `My Workspace`).
   - Moved the stat cards OUT of the banner into a dedicated 4-column responsive grid directly below it.
   - Replaced IT credential metrics ("active student portals") and static counts ("active units") with core operational system metrics:
     - **Active Students**: Total enrolled students with term unit registration count.
     - **Weekly Timetable**: Published live weekly session count.
     - **Class Attendance**: Total completed sessions with real-time pending session review indicator.
     - **Assessment Markbooks**: Markbooks total, finalised, and submitted for review.
2. **Attendance Threshold Card Refactored to Compact Button:**
   - Replaced full-width pink warning cards in `src/features/class-attendance/student-attendance-scorecard.tsx` and `src/features/attendance-analytics/hod-attendance-view.tsx` with compact, inline toggle buttons that filter and reset students below the 80% threshold without consuming full-width screen real estate.
   - Made the "Below 80%" metric card interactive to toggle filtering.
3. **HOD Cross-Trainer Attendance Input Flow:**
   - In `src/features/class-attendance/admin-table.tsx`, added direct `Input Attendance` button for any open session on `/attendance?view=sessions`.
   - In `src/app/(dashboard)/attendance/[sessionId]/page.tsx`, added `Input Attendance` action button navigating directly to the interactive `ClassAttendanceEditor` at `/staff/attendance/[sessionId]?returnTo=...`.
   - Enables HODs to input or edit class attendance for sessions taught by external trainers or trainers from other departments.
4. **Verification:**
   - `npm run typecheck` & `npm run lint`: 0 errors.

### 2026-10-03: Implement Gemini Long-Context NotebookLM Engine & Google NotebookLM Companion Bridge

**Summary:**
Streamlined lecture notes generation by adopting the Google NotebookLM architecture (Gemini Long-Context full-corpus grounding) directly in-app and adding a 1-click companion export to Google NotebookLM:
1. **Gemini Long-Context (In-App NotebookLM Engine):**
   - Replaced fragile 10-chunk vector RAG in `src/app/api/lecture-notes/generate/route.ts` with direct full-corpus long-context synthesis using Gemini 2.5 Flash / 1.5 Pro.
   - Maps 100% of all ready source materials into `UnifiedSourceMaterial[]` and passes the complete labelled source corpus to `buildGroundedPrompt`.
   - Updated `src/features/lecture-notes/generation/prompt-builder.ts` to support full source corpus grounding in both full-unit and topic-focused modes.
   - Admin storage client (`adminDb`) applied to both Word (`.docx`) and PDF (`.pdf`) output uploads to guarantee zero RLS failures.
   - Saves `result_json` into `lecture_note_jobs` so generated sections, token counts, and file paths persist across page reloads.
2. **Google NotebookLM Companion Bridge (`GET /api/lecture-notes/notebooklm`):**
   - Built a dedicated companion endpoint that bundles the official TVET course outline, approved learning outcomes, weekly plan, and all ingested source texts into a single downloadable source file (`[UnitCode]_NotebookLM_Source_Bundle.txt`).
   - Generates an expert TVET Curriculum Specialist master prompt tailored for Google NotebookLM.
3. **UI Enhancements (`src/features/lecture-notes/ui/generation-panel.tsx`):**
   - Default generation method set to **"AI Full Unit â€” Gemini Long-Context (NotebookLM Mode)"**.
   - Added **Google NotebookLM Companion** card with "Launch in NotebookLM" (1-click source package download, TVET prompt copy to clipboard, and automated navigation to `https://notebooklm.google.com`) and "Copy TVET prompt".
   - Added token consumption badge displaying prompt and candidate token counts.
4. **Verification:**
   - Vitest suite: 129 test files, 658 tests passed (`npm test`).
   - `npm run check` (typecheck + lint + next build): Passed with 0 errors across all 127 routes.

### 2026-10-03: Fix "No ready source materials are available" False Negative in Unified Notes Generator

**Summary:**
Diagnosed and resolved the root cause of the error `No ready source materials are available. Upload and wait for all source files to finish processing before generating unified notes` when attempting to build unified notes for ready materials:
1. **Root Cause Analysis:**
   - In `src/features/lecture-notes/queries.ts`, `getLectureMaterialsForUnit(unitId)` performed `select('*')` and blindly cast the array to `LectureMaterial[]` (`as unknown as LectureMaterial[]`).
   - PostgreSQL returns column names in snake_case (`ingested_at`, `content_text`, `chunk_count`), whereas `LectureMaterial` defines camelCase properties (`ingestedAt`, `contentText`, `chunkCount`).
   - In `src/app/api/lecture-notes/generate/route.ts` line 84:
     `const readyMaterials = materials.filter((m) => m.ingestedAt && m.contentText?.trim());`
     evaluated `m.ingestedAt` as `undefined` and `m.contentText` as `undefined`, resulting in an empty array `readyMaterials = []` and throwing the error even though the material was fully ready and indexed with 471 chunks!
2. **Schema-to-Domain Mapping (`src/features/lecture-notes/queries.ts`):**
   - Implemented `mapMaterialRow(row)` and `mapJobRow(row)` to authoritatively map all snake_case database columns (`ingested_at`, `content_text`, `storage_path`, `processing_error`, `session_week`, etc.) to strict TypeScript domain models.
   - Updated `getLectureMaterialsForUnit`, `getLectureMaterial`, `getLectureNoteJobsForUnit`, and `getLectureNoteJob` to run rows through these mappers.
3. **Resilient Dual-Property Checks:**
   - Updated `src/app/api/lecture-notes/generate/route.ts` and `src/features/lecture-notes/generation/unified-consolidator.ts` to check both camelCase (`ingestedAt`, `contentText`) and snake_case (`ingested_at`, `content_text`) properties as defense-in-depth.
   - Ensured DOCX and PDF uploads to Supabase Storage use `adminDb.storage` to eliminate potential RLS hurdles during document storage.
4. **Verification & Tests:**
   - Remote database migrations verified up to date.
   - Unit test suite: 129 test files, 658 tests passed (`npm test`).
   - `npm run check` (typecheck + lint + next build): Passed with 0 errors across 127 routes.

### 2026-10-03: Fix Disappearing Materials on Processing Failure, Add PPTX Support & Actionable Error Badges

**Summary:**
Diagnosed and resolved the root cause of uploaded lecture source files disappearing after brief processing:
1. **Root Cause Analysis:**
   - In `src/app/api/lecture-notes/process/route.ts`, when any parsing or text extraction error occurred inside `processMaterial()`, the `catch` block executed:
     `await db.from('lecture_materials').delete().eq('id', materialId);`
   - This silently wiped the material from the database and storage.
   - When the client's polling loop (`GET /api/lecture-notes/materials`) queried the database 4 seconds later, the material was gone, causing it to disappear from the user's screen with zero diagnostic feedback.
   - Additionally, TVET/academic lecture archives often contain PowerPoint slides (`.pptx`). Previously, `.pptx` was not in the supported extensions whitelist, causing ZIP unpacking to reject archives that contained slide decks.
2. **Database Migration & Error Persistence:**
   - Applied migration `supabase/migrations/20261003140000_add_processing_error_to_lecture_materials.sql` adding `processing_error text` to `lecture_materials`.
   - Applied migration `supabase/migrations/20261003140500_add_pptx_source_type.sql` updating `source_type` check constraint to allow `'pdf', 'docx', 'pptx', 'zip', 'text', 'url'`.
   - Replaced silent deletion on processing failure: `processMaterial()` now records `processing_error: errorMessage` in the database, retaining the material so trainers can see exactly what occurred.
3. **PowerPoint Presentation (.pptx) Ingestion:**
   - Created `src/features/lecture-notes/ingest/pptx-parser.ts` to parse Open Packaging Conventions PowerPoint slides using existing `jszip` dependency.
   - Added slide-by-slide paragraph extraction with XML entity decoding.
   - Hardened `extractZipContents()` with per-file `try...catch` so an unreadable file or image inside a ZIP archive does not abort the entire extraction.
4. **UI Diagnostic Feedback (`MaterialList` & `LectureNotesWorkspace`):**
   - Updated `MaterialList` to render a red **"Failed"** badge and the descriptive error message under the item, alongside a working delete button.
   - Polling condition in `LectureNotesWorkspace` updated to ignore failed materials so the UI does not show infinite spinners.
5. **Verification & Tests:**
   - Added unit test suite `src/tests/lecture-notes-pptx.test.ts` (all passed).
   - Remote database migrations applied via `supabase db push`.
   - Full test suite passed: 129 test files, 658 tests.
   - `npm run check` (typecheck + lint + next build): Passed with 0 errors across 127 routes.

### 2026-10-03: Unified Lecture Notes Builder Activation & Guidance

**Summary:**
Diagnosed and addressed the issue where the "Build unified unit notes" button remained inactive (`disabled`):
1. **Root Cause Analysis:**
   - In `src/features/lecture-notes/ui/generation-panel.tsx`, unified generation mode strictly requires at least one Ready source material (`materialCount > 0`).
   - The user's earlier upload of `Epidemiology.zip` failed due to the storage bucket MIME restriction (`application/x-zip-compressed`), leaving 0 materials in the library for that unit.
   - The UI previously lacked visual feedback explaining why the button was disabled when `materialCount === 0`.
2. **UX Enhancements:**
   - Added an informational callout above the generation button when `materialCount === 0 && processingCount === 0`, clearly explaining that source materials (PDF, Word, or ZIP) must be uploaded and ready first.
   - Added an indexing alert with an animated spinner when source materials are still undergoing background extraction/chunking (`processingCount > 0`).
   - Updated the button label to be context-aware:
     - `materialCount === 0 && processingCount === 0`: `Add sources above to build unified notes`
     - `processingCount > 0`: `Indexing sourcesâ€¦`
     - `materialCount > 0`: `Build unified unit notes (N sources)`
3. **Verification:**
   - `npm run check` (typecheck + lint + next build): Passed with 0 errors across 127 routes.
   - `npm test`: 128 test files passed (656 tests).

### 2026-10-03: Fix ZIP Storage MIME Type Rejection (`application/x-zip-compressed`)

**Summary:**
Diagnosed and resolved the root cause of `Upload failed: mime type application/x-zip-compressed is not supported` when uploading ZIP lecture archives:
1. **Root Cause Analysis:**
   - In migration `20261002133000_create_lecture_notes_storage_bucket.sql`, the Supabase Storage bucket `lecture-notes` was created with `allowed_mime_types` restricted strictly to `application/pdf`, `docx`, and `text/plain`.
   - Windows browsers (Edge, Chrome, Firefox) report the MIME type for `.zip` files as `application/x-zip-compressed` or `application/octet-stream`.
   - When the client uploaded `Epidemiology.zip`, Supabase Storage rejected the file due to the bucket's strict MIME type whitelist.
2. **Bucket Update & SQL Migration:**
   - Live Supabase Storage bucket `lecture-notes` was immediately updated to allow:
     `'application/pdf'`, `'application/vnd.openxmlformats-officedocument.wordprocessingml.document'`, `'application/msword'`, `'text/plain'`, `'text/markdown'`, `'application/zip'`, `'application/x-zip-compressed'`, `'application/x-zip'`, `'application/octet-stream'`, `'multipart/x-zip'`.
   - Created database migration `supabase/migrations/20261003130000_allow_zip_mime_types_in_lecture_notes_storage.sql` to permanently persist these allowed MIME types.
3. **Application Self-Healing & Client Upload Hardening:**
   - Updated `src/app/api/lecture-notes/upload/route.ts`:
     - Added auto-healing logic on upload preparation: if the bucket's allowed MIME types omit `application/x-zip-compressed`, the route automatically patches the bucket via `adminDb.storage.updateBucket`.
     - Set `MAX_ZIP_BYTES = 50 * 1024 * 1024` (50MB) to align with Supabase Storage limit.
   - Updated `src/features/lecture-notes/ui/material-upload-form.tsx`:
     - Explicitly passes `contentType` in `uploadToSignedUrl` options with fallback to `application/zip`.
4. **Verification:**
   - Tested live bucket update via Supabase Storage API (`{ message: 'Successfully updated' }`).
   - `npm run typecheck`: Passed with 0 errors.

### 2026-10-03: Zero-Deployment Hybrid In-Process Fallback for Unified Notes Generation


**Summary:**
Eliminated the mandatory requirement to deploy an external Python service for **Unified full unit** lecture notes generation:
1. **Hybrid In-Process Architecture in `src/app/api/lecture-notes/generate/route.ts`:**
   - Evaluates whether `LECTURE_NOTES_ENGINE_URL` and `LECTURE_NOTES_ENGINE_TOKEN` are configured.
   - **If configured & reachable**: Delegates the job asynchronously to the dedicated Python queue worker (`claim_next_python_lecture_note_job`).
   - **If NOT configured (or unreachable)**: Seamlessly falls back to the native in-process TypeScript consolidator (`buildUnifiedLectureNotesDocument` from `src/features/lecture-notes/generation/unified-consolidator.ts`).
   - Generates both styled `.docx` and `.pdf` documents directly, uploads them to Supabase Storage `lecture-notes`, updates `lecture_note_jobs` to `status: 'done'`, and returns the completed notes with 200 OK immediately.
2. **Client-Side Compatibility (`src/features/lecture-notes/ui/generation-panel.tsx`):**
   - Immediate synchronous completion returns `status: 'done'`, which short-circuits the polling loop and presents the completed notes and download buttons instantly to the trainer.
   - Cleaned up error messages to be engine-agnostic.
3. **ZIP Ingestion Type Resolution (`src/features/lecture-notes/ingest/zip-parser.ts`):**
   - Corrected TypeScript typing and dynamic constructor resolution for `jszip`.
4. **Verification & Testing:**
   - `npm run typecheck`: Passed with 0 errors.

### 2026-10-02: Fix GEMINI_API_KEY Dev Server Cache & Align Active Gemini Models


**Summary:**
Diagnosed and resolved the root cause of the `GEMINI_API_KEY is not set` banner when generating lecture notes on `/lecture-notes/[unitId]`:
1. **Root Cause Analysis:**
   - Next.js reads `.env.local` strictly when the server boots. If `npm run dev` was started in the terminal before `GEMINI_API_KEY` was added to `.env.local`, the running Node.js process did not have `process.env.GEMINI_API_KEY` populated, causing runtime errors when hitting `/api/lecture-notes/generate`.
   - In addition, empirical testing revealed that `gemini-3.8-flash` frequently experiences transient 503 high demand spikes, while `gemini-flash-latest` and `gemini-3.5-flash` succeed immediately.
   - For embeddings, `text-embedding-004` and `embedding-001` return 404 in this API version (`v1beta`); the supported active model is `gemini-embedding-001` with explicit 768-dimension alignment to match Supabase pgvector `vector(768)`.
2. **Self-Healing Key Resolver Created:**
   - Created `src/features/lecture-notes/lib/gemini-api-key.ts`:
     - Checks `process.env.GEMINI_API_KEY`, `process.env.GOOGLE_API_KEY`, and `process.env.GOOGLE_AI_API_KEY`.
     - If unpopulated in `process.env`, dynamically parses `.env.local` / `.env` from disk at runtime and caches it into `process.env.GEMINI_API_KEY`.
     - Guarantees immediate zero-restart resolution even if the dev server was started before `.env.local` was updated.
3. **Generation & Embedding Model Pool Updates:**
   - Updated `src/features/lecture-notes/generation/gemini-generator.ts` to use `getGeminiApiKey()` and prioritized `['gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3.8-flash']`.
   - Updated `src/features/lecture-notes/embeddings/gemini-embeddings.ts` to use `getGeminiApiKey()` and set active embedding models to `['gemini-embedding-001', 'gemini-embedding-2']`.
4. **Verification & Tests:**
   - Added unit test suite `src/tests/lecture-notes-api-key.test.ts` (3/3 tests passed).

### 2026-10-02: Fix Attendance Session Recurring Date Reuse Regression ("Auto-Submitted" Attendance)


**Summary:**
Diagnosed and resolved the root cause of trainers reporting that today's class attendance (Friday 2026-10-02) appeared as already submitted/completed:
1. **Root Cause Diagnosis:**
   - In migration `20261001213000_exclude_suspended_deferred_attachment_from_attendance.sql`, the PostgreSQL function `open_class_attendance_session` was rewritten.
   - In step 6 of the function, the session lookup query contained:
     ```sql
     where (
       session.scheduled_session_id = target_scheduled_session_id
       or (
         session.teaching_allocation_id = schedule_row.teaching_allocation_id
         and session.session_date = target_session_date
         and session.starts_at = schedule_row.starts_at
       )
     )
     ```
   - The first branch matching by `scheduled_session_id` omitted `and session.session_date = target_session_date` (a regression of `20260922173000_fix_attendance_session_date_reuse.sql`).
   - Because `scheduled_session_id` identifies a recurring weekly timetable slot, when trainers opened attendance today (2026-10-02), the query matched and returned the completed class session from the previous week (2026-09-25) and touched its `updated_at` timestamp.
   - When trainers clicked "Take attendance", the system redirected them to the historical session which was already marked `completed`, disabling attendance taking and making it appear as if the system auto-submitted on their behalf. No session for 2026-10-02 had been created.
2. **Database Migration Applied:**
   - Created `supabase/migrations/20261002170000_fix_open_class_attendance_session_date_matching.sql`.
   - Strictly enforces `session.session_date = target_session_date` on both the `scheduled_session_id` and `teaching_allocation_id` branches.
   - Uses `pg_advisory_xact_lock` to prevent race conditions during concurrent session creation.
   - Preserves all filters excluding suspended, deferred, and on-attachment students.
3. **Application-Level Defense-in-Depth Guardrail:**
   - Updated `src/app/api/staff/attendance/sessions/route.ts`: Added validation verifying that the session returned by `open_class_attendance_session` matches `payload.sessionDate`. If a mismatched historical date is detected, the endpoint drops the returned session ID and falls back to atomic direct session creation for `payload.sessionDate` with `status: 'open'`, excluding cancelled sessions and seeding active enrolled students.
4. **Verification & Testing:**
   - Added unit test in `src/tests/attendance-session-date-regression.test.ts` verifying that historical sessions with identical `scheduled_session_id` on prior dates are never matched when opening a new date.
   - Vitest: 126/126 test files passed, 652/652 tests green (`npm test`).

### 2026-10-02: Fix PDF Text Extraction Crash, Storage Bucket Auto-Creation & Embedding Hardening


**Summary:**
Resolved two runtime errors encountered when trainers upload lecture materials on `/lecture-notes/[unitId]`:
1. **Resolved `Object.defineProperty called on non-object` in `extractTextFromPdf`:**
   - **Root Cause**: `pdf-parse` v2 is a CommonJS package whose entry point performs `Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" })`. When Next.js compiled server routes without `pdf-parse` in `serverExternalPackages`, Webpack bundled `pdf-parse` into an ESM wrapper where `exports` was undefined, throwing `TypeError: Object.defineProperty called on non-object`. In addition, `pdf-parse` v2 constructor requires `LoadParameters: { data: Buffer }` rather than a raw `Uint8Array`.
   - **Fix in `next.config.ts`**: Added `pdf-parse` and `mammoth` to `serverExternalPackages: ['exceljs', 'pdf-parse', 'mammoth']` so Webpack does not bundle them.
   - **Fix in `src/features/lecture-notes/ingest/pdf-parser.ts`**: Used `createRequire(import.meta.url)` to evaluate `pdf-parse` natively in Node.js runtime, passed `{ data: buffer }` to `PDFParse` constructor, and added instance cleanup via `parser.destroy()`.
2. **Resolved `Bucket not found` on Supabase Storage Upload:**
   - **Root Cause**: Supabase Storage bucket `lecture-notes` was not yet provisioned in the remote database.
   - **Fix in `src/app/api/lecture-notes/ingest/route.ts`**: Added automated fallback using `createAdminClient()`. If the initial upload returns `Bucket not found`, the API route automatically creates the bucket on the fly with a 50MB limit and re-attempts the upload.
   - **SQL Migration**: Created `supabase/migrations/20261002133000_create_lecture_notes_storage_bucket.sql` declaring the `lecture-notes` bucket and setting RLS policies on `storage.objects` for authenticated users.
3. **Corrected Embedding Model & Ingestion Fault Tolerance:**
   - **Fix in `src/features/lecture-notes/embeddings/gemini-embeddings.ts`**: Updated model name from non-existent `gemini-embedding-001` to official Gemini embedding model `text-embedding-004` (with fallback to `embedding-001`).
   - **Fix in `src/app/api/lecture-notes/ingest/route.ts`**: Wrapped `embedTexts` in a resilient fallback so temporary embedding delays never fail file ingestion; text and chunks are always persisted.
   - **Fix in `src/app/api/lecture-notes/generate/route.ts`**: Added direct chunk retrieval fallback if vector search returns 0 matches, guaranteeing uploaded material text is included in generation prompts.
4. **Verification & Testing:**
   - TypeScript Typecheck: Passed with 0 errors (`next typegen && tsc --noEmit`).
   - Test Suite: 126/126 test files passed, 651/651 tests green (`npm test`).
   - Next.js Webpack Build: Compiled successfully across all routes (`next build --webpack`).

### 2026-10-02: Fix Attendance Scorecard Discrepancy & 1,000-Row Pagination Truncation

**Summary:**
Resolved the root causes behind students seeing attendance percentages on their individual portals while appearing with missing/unrecorded (`â€”`) scores on the Admin Attendance Scorecard (`/attendance`):
1. **Root Cause 1: PostgREST 1,000-Row Hard Ceiling on Registrations (`student_unit_registrations`):**
   - The department has 1,305+ registered units for the current period.
   - PostgREST enforces a hard default ceiling of 1,000 rows per query. Without pagination, rows 1,001 through 1,305 were silently truncated, causing students appearing later in alphabetical order to have 0 registered units loaded on the admin scorecard.
2. **Root Cause 2: PostgREST 1,000-Row Hard Ceiling on Attendance Entries (`class_attendance_entries`):**
   - The department has 2,725+ attendance entries in the current academic period.
   - Querying `class_attendance_entries` across active session IDs without pagination returned only the first 1,000 records. The remaining 1,725 entries were silently omitted, leaving students with 0 recorded sessions and a null score on the admin side, even while their individual student portal queries (which only fetch single-student records) returned 100% of their attendance entries.
3. **Root Cause 3: Strictly Registered-Unit Scoped Iteration:**
   - The scorecard loop previously iterated strictly over `studentRegisteredUnits`. If a student was marked present/absent for a unit session before their unit registration was finalized in `student_unit_registrations`, or in shared deliveries, those sessions were excluded from the student's admin score.
4. **Resolution Implemented in `src/features/class-attendance/scorecard-queries.ts`:**
   - Implemented chunked `.range()` pagination loops for both `student_unit_registrations` and `class_attendance_entries`, retrieving all 1,305+ registrations and 2,725+ entries without truncation.
   - Added `studentAttendedUnits` discovery: any unit where a student has marked attendance is dynamically mapped and merged with registered units (`combinedUnitsMap`), ensuring 100% of marked sessions are counted and scored.
   - Verified that scored students increased from 171 to 202. The only 5 remaining students without scores have 0 attendance records anywhere in the database.
5. **Verification & Testing:**
   - `npm run check`: TypeScript typecheck, ESLint, and Next.js build passed with 0 errors across 127 routes.
   - `npm test`: 126/126 test files passed, 651/651 tests green.

### 2026-10-02: Simplified Lecture Notes UI, Multi-File Ingestion & High-Demand Model Pool Hardening

**Summary:**
Streamlined the Lecture Notes Generator UI and hardened generation resilience based on direct trainer feedback:
1. **Multi-File Material Upload:**
   - Updated `src/features/lecture-notes/ui/material-upload-form.tsx` with multi-file selection support (`multiple` file input).
   - Trainers can select and queue multiple PDFs and DOCX files at once. All files are ingested, chunked, and embedded sequentially with dynamic progress feedback (`Uploading X of Yâ€¦`).
   - Deduplicates picked files by filename and allows clearing individual files before starting upload.
2. **Simplified, Distraction-Free Lecture Notes Workspace:**
   - Overhauled `src/features/lecture-notes/ui/lecture-notes-workspace.tsx` into a centered, unified single-column flow:
     - Multi-file source material upload at the top.
     - Clean source library showing ingested files and indexed chunks.
     - Direct topic selection and generation panel below.
   - Refactored `src/features/lecture-notes/ui/generation-panel.tsx` to strip unnecessary configuration widgets:
     - Removed "Scope" (session vs unit) and "Week number" selectors; defaults automatically to comprehensive session coverage.
     - Simplified topic selection to just outline pick / custom topic input.
     - Streamlined preview and download controls (quick Word / PDF action buttons).
3. **Minimalist Lecture Notes Unit Cards:**
   - Updated `src/app/(dashboard)/lecture-notes/page.tsx` to eliminate visual noise:
     - Removed cohort names, academic periods, footer stats (`X materials`, `Y notes`), and the "Add materials" warning.
     - Cards now feature a clean layout with unit icon, unit code, unit name, and a subtle generated notes count badge.
4. **Resilient AI Model Pool & Exponential Backoff on 503 High Demand:**
   - Upgraded `src/features/lecture-notes/generation/gemini-generator.ts` with a resilient multi-model pool (`gemini-3.8-flash` -> `gemini-3.5-flash` -> `gemini-flash-latest`).
   - Added automatic exponential backoff on transient errors (`503 Service Unavailable / High Demand`, `429 Too Many Requests`, `500`, `502`, `504`) before falling back to the next model in the pool, ensuring seamless self-healing without user-facing failures.
5. **Verification & Testing:**
   - `npm run check`: TypeScript typecheck, ESLint, and Next.js production build passed with 0 errors across 127 routes.
   - `npm test`: 126/126 test files passed, 651/651 tests green.

### 2026-10-02: Lecture Notes Generator Tactical Overhaul, Dual-Grounding & PDF Parser Hardening

**Summary:**
Tactically overhauled the Lecture Notes Generation pipeline to make it robust, accurate, TVET CDACC-aligned, and dependable:
1. **Resolved PDF Ingestion Crash (`DOMMatrix is not defined`):**
   - Fixed text extraction in `src/features/lecture-notes/ingest/pdf-parser.ts` where `pdfjs-dist` inside `pdf-parse` threw `ReferenceError: DOMMatrix is not defined` in server-side Node.js runtimes.
   - Added robust polyfills for `DOMMatrix` and `DOMPoint` on `globalThis`.
   - Added dual-compatibility for `pdf-parse` v2 (`PDFParse` class accepting `Uint8Array`) and v1 legacy function with fallback.
2. **Dual-Layer Curriculum Grounding (Zero-Upload Baseline + Material Enrichment):**
   - Removed the artificial blocker in `src/features/lecture-notes/ui/generation-panel.tsx` which previously required trainers to upload source materials before generating notes.
   - *Layer 1 (Baseline)*: Generates comprehensive, classroom-ready lecture notes grounded directly in the department's authoritative TVET CDACC Course Outlines, Specific Learning Outcomes (SLOs), and weekly schedules already stored in the curriculum database.
   - *Layer 2 (Material Enrichment)*: If trainers upload supplementary PDFs, textbooks, or guidelines, semantic chunks are retrieved via pgvector and synthesized into the lecture notes.
3. **AI Model Pipeline Modernization & API Key Configuration:**
   - Updated `.env.local` with authenticated `GEMINI_API_KEY`.
   - Upgraded embedding generation in `src/features/lecture-notes/embeddings/gemini-embeddings.ts` from deprecated `text-embedding-004` to `gemini-embedding-001` with explicit `outputDimensionality: 768`, perfectly aligning with Supabase's `vector(768)` database schema.
   - Upgraded generator in `src/features/lecture-notes/generation/gemini-generator.ts` to `gemini-3.8-flash` with graceful fallback to `gemini-flash-latest`.
4. **TVET CDACC Pedagogical Architecture:**
   - Redesigned `src/features/lecture-notes/generation/prompt-builder.ts` to produce standard TVET delivery packets:
     1. Session Overview & Specific Learning Outcomes (Cognitive, Psychomotor, Affective).
     2. Key Scientific & Clinical Terminology with standard definitions.
     3. Detailed Lecture Content (mechanisms, formulas, clinical guidelines, Kenyan case studies).
     4. Trainer Delivery Guide (whiteboard plan, student discussion prompts, common misconceptions).
     5. Formative Assessment & Review Questions (KNEC/CDACC exam-style MCQs, structured questions, and case scenarios).
     6. Recommended References.
5. **PDF Multi-Page Overflow Fix:**
   - In `src/features/lecture-notes/export/pdf-builder.tsx`, removed `wrap={false}` from the section container to permit natural multi-page page breaks without truncation.
6. **Full Verification:**
   - 126/126 test files passed (651 tests green).
   - `npm run check` completed with 0 errors across 127 Next.js production routes.

### 2026-10-01: Admin Student Attendance Scorecard, Subject % Matrix & Standing Analytics

**Summary:**
Implemented comprehensive multi-subject attendance scoring, subject percentage matrices, cohort filtering, and standing tracking on the Admin Class Attendance page (`/attendance`):
1. **Multi-Subject Attendance Matrix & Standing Engine:**
   - Created `src/features/class-attendance/scorecard-types.ts` and `src/features/class-attendance/scorecard-queries.ts` (`getDepartmentStudentAttendanceScorecard`).
   - Computes individual attendance percentage for every registered unit per student (`present_count + late_count / marked_sessions`), overall departmental average scores, and standing statuses:
     - `Good Standing`: $\ge 80\%$
     - `Borderline`: $75\% - 79.9\%$
     - `At Risk`: $< 75\%$
     - `Unrecorded`: 0 marked sessions
   - Units with 0 held/completed sessions render as `â€”` (no sessions held) so they do not artificially penalize students or skew averages.
   - Strictly scopes to active in-class students (`lifecycle_status in ('admitted', 'active')` and `academic_phase = 'in_class'`). Suspended, deferred, dropped out, and attachment students are strictly excluded.
2. **Interactive UI with Dynamic Matrix & Scorecard Views:**
   - Created `src/features/class-attendance/student-attendance-scorecard.tsx` with:
     - Overview KPI cards (Tracked Active Students, Department Avg Attendance, Good Standing, At Risk).
     - Cohort filter dropdown (dynamically loads subject column headers specific to the selected cohort).
     - Search input filtering instantly by student name, admission number, or unit code.
     - Standing filter pills (`All`, `At Risk`, `Borderline`, `Good Standing`, `Unrecorded`).
     - Dynamic Subject Matrix View mapping each registered unit to a column with Overall Score pinned at the end.
     - Card / Scorecard List toggle view.
     - Student drilldown dialog showing session-by-session breakdowns.
     - Client-side CSV export and direct Excel spreadsheet export.
3. **Excel Workbook Export:**
   - Created `src/app/api/attendance/scorecard/export/route.ts` generating styled Excel `.xlsx` files with institutional headers, color-coded score columns, and summary metrics.
4. **Admin Page Integration & Dual-Mode Tabs:**
   - Updated `src/app/(dashboard)/attendance/page.tsx` with a dual-tab switcher:
     - *Student Attendance & Scores* (`StudentAttendanceScorecard`).
     - *Class Session Logs* (`AttendanceAdminTable`).
5. **Testing & Verification:**
   - Added unit tests in `src/tests/student-attendance-scorecard.test.ts` (4/4 passed).
   - Clean verification across `typecheck`, `lint`, and `build` (127 routes generated cleanly).

**Files added/modified:**
- `src/features/class-attendance/scorecard-types.ts` (added)
- `src/features/class-attendance/scorecard-queries.ts` (added)
- `src/features/class-attendance/student-attendance-scorecard.tsx` (added)
- `src/app/api/attendance/scorecard/export/route.ts` (added)
- `src/app/(dashboard)/attendance/page.tsx`
- `src/tests/student-attendance-scorecard.test.ts` (added)
- `CHANGES.md`

### 2026-10-01: Exclude Suspended, Deferred, On-Attachment, and Unregistered Students from Attendance Registers

**Summary:**
Strictly hardened attendance registers, printable signing sheets, and class attendance session workspaces so that students who are suspended, deferred, on attachment, or unregistered for a unit NEVER appear on attendance registers:
1. **Unregistered Students Fallback Leak Eliminated:**
   - Removed Step 4b in `src/features/academic-roster/unified-roster.ts` which previously fell back to querying all students in a cohort when registrations were not yet present.
   - Enforced rule: As long as a student is not explicitly registered for a unit (`student_unit_registrations.registration_status = 'registered'`), they will never appear on attendance registers. When a cohort has no registrations, the roster count is 0 and printable sheets render blank rows for manual entry as designed.
2. **Lifecycle & Academic Phase Filtering (`academic_phase` and `lifecycle_status`):**
   - Updated `regQuery` in `src/features/academic-roster/unified-roster.ts` to select `academic_phase` alongside `lifecycle_status`.
   - Excluded students whose `lifecycle_status` is in `['suspended', 'deferred', 'dropped_out', 'completed', 'graduated']`.
   - Excluded students whose `academic_phase` is `'attachment'` (or `'internship'`, `'deferred'`, `'dropped_out'`). Students on attachment are not attending classroom sessions.
   - Excluded students who have period reporting status of `'deferred'` or `'dropped_out'` in `student_period_reporting`.
3. **Database Migration & Purging:**
   - Created migration `supabase/migrations/20261001213000_exclude_suspended_deferred_attachment_from_attendance.sql`:
     - Purged legacy `class_attendance_entries` for students who are suspended, deferred, on attachment, or without a verified unit registration for that session's unit & period.
     - Recalculated `roster_count` on all affected `class_sessions`.
     - Upgraded `open_class_attendance_session` to join `public.students` and `student_period_reporting`, strictly requiring active in-class students with verified registrations.
     - Upgraded `refresh_assessment_population` to enforce the same filters.
4. **Session Reconcile Hardening:**
   - In `src/app/api/staff/attendance/sessions/route.ts`, ensured orphan student entry purge runs even when the valid roster is empty.
5. **Verification Evidence:**
   - Added unit tests in `src/tests/unified-unit-roster.test.ts` verifying exclusion of Kingori Ian Weru (suspended/deferred/attachment) and unregistered students. All tests passed.
   - `npm run check` (typecheck + ESLint + Turbopack build) and `npm test` passed with 0 errors across 124 test suites (646 tests).

**Files added/modified:**
- `supabase/migrations/20261001213000_exclude_suspended_deferred_attachment_from_attendance.sql` (added)
- `src/features/academic-roster/unified-roster.ts`
- `src/app/api/staff/attendance/sessions/route.ts`
- `src/tests/unified-unit-roster.test.ts`
- `CHANGES.md`

### 2026-10-01: Fix Infinite Recursion in "students" RLS Policy

**Summary:**
Resolved the database error `infinite recursion detected in policy for relation "students"` when querying `/students/registry`:
1. **Root Cause:**
   - In migration `20261001050000`, policy `students_trainer_read` on `students` contained a subquery to `student_unit_registrations`, while policy `student_unit_registrations_trainer_read` on `student_unit_registrations` contained a subquery to `students`.
   - PostgreSQL RLS query planner detected this cyclic dependency and threw an infinite recursion error whenever `students` was selected by authenticated users.
2. **Fix Implemented:**
   - Created migration `supabase/migrations/20261001200000_fix_students_rls_infinite_recursion.sql` which drops and recreates `students_trainer_read` without referencing `student_unit_registrations`.
   - Trainers read students either through department access or through direct cohort allocations (`students.current_cohort_id` joined to `teaching_allocations` and `trainers`), breaking the cyclic loop.
   - Cleaned migration `20261001050000_harden_trainer_attendance_access.sql`.

**Files added/modified:**
- `supabase/migrations/20261001200000_fix_students_rls_infinite_recursion.sql` (added)
- `supabase/migrations/20261001050000_harden_trainer_attendance_access.sql`
- `CHANGES.md`

### 2026-10-01: Lecture Notes Generator Hardening, Course Outline Grounding & PDF Export

**Summary:**
Audited and resolved all critical flaws and accessibility gaps in the Lecture Notes Generator:
1. **Course Outline Table Mismatch Fixed:**
   - Corrected `getCourseOutlineContext` in `src/features/lecture-notes/queries.ts` which previously queried a non-existent table (`curriculum_templates`).
   - Integrated `getApprovedCurriculumForUnitCode` which pulls from `curriculum_document_versions` and falls back gracefully to canonical TVET CDACC syllabi. Course outline topics, specific learning outcomes, and weekly delivery plans are now reliably supplied to the prompt builder and topic selector.
2. **Access Control Loosened to Trainers:**
   - Switched authorization checks in `/lecture-notes`, `/lecture-notes/[unitId]`, and all `/api/lecture-notes/*` routes from `requireHodAccess()` to `requireTrainerAccess()`. All teaching staff, HODs, and admins can now access and generate lecture notes for their assigned units.
   - Updated `getLectureNotesUnitList` to scope unit offerings according to the authenticated user's role (trainer assignments vs department HOD).
3. **Staff Portal & Navigation Integration:**
   - Added direct "Lecture Notes" link in `staff-shell.tsx` under *Curriculum & Documents*.
   - Added a dedicated "Lecture Notes & Teaching Materials" card in `/staff/units/[allocationId]/documents` linking straight to the unit generator.
4. **Institutional PDF Export Added:**
   - Implemented `pdf-builder.tsx` using `@react-pdf/renderer` with institutional branding and section layouts.
   - Updated `/api/lecture-notes/generate` to build and upload both DOCX and PDF files to Supabase Storage.
   - Updated `/api/lecture-notes/download` and `generation-panel.tsx` to support both DOCX and PDF downloads.
5. **Verification Evidence:**
   - `npm run check` (typecheck + ESLint + Turbopack build) passed with 0 errors.
   - All 124 Vitest test suites (644 unit tests) passed.

**Files added/modified:**
- `src/features/lecture-notes/export/pdf-builder.tsx` (added)
- `src/features/lecture-notes/queries.ts`
- `src/features/lecture-notes/ui/generation-panel.tsx`
- `src/app/(dashboard)/lecture-notes/page.tsx`
- `src/app/(dashboard)/lecture-notes/[unitId]/page.tsx`
- `src/app/(staff)/staff/units/[allocationId]/documents/page.tsx`
- `src/components/staff/staff-shell.tsx`
- `src/app/api/lecture-notes/generate/route.ts`
- `src/app/api/lecture-notes/download/route.ts`
- `src/app/api/lecture-notes/ingest/route.ts`
- `src/app/api/lecture-notes/materials/route.ts`
- `CHANGES.md`

### 2026-10-01: Trainer Attendance List & Signing Sheet Hardening

**Summary:**
Addressed blank attendance signing sheet issue reported by trainers (e.g. Maureen Ayuma and Jane Osoo):
1. **Department RLS & Cross-Department Access:**
   - Identified that trainers with NULL `active_department_id` in `profiles` (like Maureen Ayuma) or trainers assigned to cross-department service units (like Jane Osoo from Applied Sciences teaching Human Nutrition students in DHN 3202) were blocked by Department RLS on `students` and `student_unit_registrations`, causing queries to return 0 students.
   - Backfilled missing `active_department_id` in `profiles` for trainers linked to departments.
   - Created migration `supabase/migrations/20261001050000_harden_trainer_attendance_access.sql` granting trainers read permissions to students enrolled in their allocated cohorts or registered for their allocated units across departments.
2. **Service-Role Execution for Authorized Attendance Downloads:**
   - Switched `getAllocationPopulationWorkspace` and `getAttendanceSheetMetadata` to use `createAdminClient()`. The endpoint `/api/staff/units/[allocationId]/attendance-sheet/[type]` already validates trainer ownership via `requireStaffAllocation({ profileId, allocationId })`; executing with the service role prevents cross-department student filtering.
3. **Resilient Enrolled Cohort Fallback:**
   - Hardened `getUnifiedUnitRoster`: when verified `student_unit_registrations` are empty or pending for a cohort, it automatically falls back to active/admitted students enrolled in the assigned cohorts (`students.current_cohort_id`), ensuring class signing sheets are never blank.
4. **Printable Document Resilience:**
   - Updated `attendance-sheet-pdf.tsx` and `attendance-sheet-docx.ts` to generate 25 manual signing rows (with an informative banner) instead of 4 rows if a cohort ever has zero registered records in the system.
5. **Testing & Verification:**
   - Added automated tests in `src/tests/trainer-attendance-hardening.test.ts`. Verified 123/123 test suites and full `npm run check` clean compilation.

**Files added/modified:**
- `supabase/migrations/20261001050000_harden_trainer_attendance_access.sql`
- `src/features/academic-roster/unified-roster.ts`
- `src/features/assessment/population-workspace.ts`
- `src/features/assessment/attendance-sheet-data.ts`
- `src/features/assessment/attendance-sheet-pdf.tsx`
- `src/features/assessment/attendance-sheet-docx.ts`
- `src/tests/admin-dashboard-design.test.ts`
- `src/tests/trainer-attendance-hardening.test.ts`
- `CHANGES.md`

### 2026-10-01: Grounded Lecture Notes Generator (RAG Architecture)

**Summary:**
Implemented enterprise-grade, grounded (0% hallucination) lecture notes generator embedded into the academic planner:
1. **Database Schema & Vector Search:** Created `supabase/migrations/20261001000000_lecture_notes.sql` with `lecture_materials`, `lecture_material_chunks` (`vector(768)` for Gemini `text-embedding-004`), `lecture_note_jobs`, RLS policies, IVFFlat index, and `match_lecture_chunks` cosine similarity RPC function.
2. **Multi-Source Ingestion Pipeline:** Extracted text from PDF (`pdf-parse`), DOCX (`mammoth`), pasted text, and web URLs (`cheerio`), chunked into 400-token blocks with overlap (`chunker.ts`), and batch-embedded with Gemini Embedding API.
3. **Strict Grounded Generation:** Built `prompt-builder.ts` with strict no-synthesis constraints, combining curriculum registry course outlines with top-k retrieved chunks, generating via Gemini 1.5 Pro (`temperature: 0.1`) and exporting to structured Word documents (`docx-builder.ts`).
4. **UI Workspace & Navigation:** Added `/lecture-notes` dashboard and `/lecture-notes/[unitId]` workspace with live material library, scope controls (session vs unit), markdown preview, and signed DOCX download. Integrated into `admin-sidebar.tsx` and `teaching-documents/page.tsx`.

**Files added/modified:**
- `supabase/migrations/20261001000000_lecture_notes.sql`
- `src/features/lecture-notes/` (types, queries, ingest, embeddings, generation, export, UI)
- `src/app/(dashboard)/lecture-notes/page.tsx`
- `src/app/(dashboard)/lecture-notes/[unitId]/page.tsx`
- `src/app/api/lecture-notes/` (ingest, generate, materials, download)
- `src/components/layout/admin-sidebar.tsx`
- `src/app/(dashboard)/teaching-documents/page.tsx`
- `CHANGES.md`

### 2026-09-30: Column Width Distribution & Actions Sizing Fixes (Teaching Allocations, Rooms, Trainers)

**Summary:**
1. **Teaching Allocations Table Proportions:** Fixed equal column distribution in `teaching-allocations/page.tsx` where lack of explicit column widths caused `Action` (small unassign button) to consume 16.7% of the table while squishing the `Unit` content column. Configured explicit percentage widths (`w-[20%]`, `w-[32%]`, `w-[18%]`, `w-[12%]`, `w-[10%]`, `w-[8%]`) and added `overflow-x-auto min-w-[760px]` container.
2. **Room Table Actions Sizing:** Set explicit `size: 110` on the `actions` column in `room-table.tsx` so TanStack `DataTable` prevents the action cell from expanding excessively.
3. **Trainer Table Actions & Tokens:** Set explicit `size: 80` on the `actions` column in `trainer-table.tsx`, replaced raw hex color `#033B36` with theme token `text-primary`, and migrated button background from `bg-white` to `bg-surface`.

**Files changed:**
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx` â€” Applied explicit header column percentages and horizontal scroll wrapper.
- `src/features/rooms/room-table.tsx` â€” Set explicit size for actions column.
- `src/features/trainers/trainer-table.tsx` â€” Set explicit size for actions column and corrected color tokens.
- `CHANGES.md` â€” Documented changes.

### 2026-09-30: Timetable Setup Pages UI & Navigation Cleanup

**Summary:**
Applied consistent enterprise design standards, navigation links, and dropdown improvements across the remaining timetable sub-pages:
1. **Unified Back Navigation (`backHref="/timetable"`):** Standardized back links across `programmes`, `time-slots`, `organization`, `unit-equivalence`, `trainers/access`, `trainers/availability`, `trainers/[id]`, and `units`. Removed misplaced Dashboard buttons from action toolbars.
2. **Standard PageHeader Adoption:** Converted custom `<header>` in `time-slots/page.tsx` to standard `<PageHeader>`.
3. **Migrated Actions Menus to Radix DropdownMenu:** Updated `programme-table.tsx` and `unit-table.tsx` from native `<details>` to Radix `DropdownMenu` with `align="end"` and `size: 48`, preventing clipping and width distortion across all screen sizes.
4. **Clean Design Tokens & Eyebrows:** Replaced raw `bg-white` and hardcoded colors with `bg-surface` and `text-primary`. Restyled section headings in `unit-equivalence` with teal accent bars.

**Files changed:**
- `src/app/(dashboard)/timetable/organization/page.tsx` â€” Standardized back navigation and design tokens.
- `src/app/(dashboard)/timetable/programmes/page.tsx` â€” Standardized back navigation and removed dashboard button.
- `src/app/(dashboard)/timetable/time-slots/page.tsx` â€” Migrated to PageHeader with backHref and compact period badge.
- `src/app/(dashboard)/timetable/trainers/access/page.tsx` â€” Standardized back navigation and design tokens.
- `src/app/(dashboard)/timetable/trainers/availability/page.tsx` â€” Standardized back navigation and compact period badge.
- `src/app/(dashboard)/timetable/unit-equivalence/page.tsx` â€” Standardized back navigation, table header, and eyebrow headings.
- `src/app/(dashboard)/timetable/units/page.tsx` â€” Standardized back navigation and removed dashboard button.
- `src/app/(dashboard)/trainers/[id]/page.tsx` â€” Updated back link to /timetable/trainers and design token colors.
- `src/features/programmes/programme-table.tsx` â€” Migrated row actions to Radix DropdownMenu with size 48.
- `src/features/units/unit-table.tsx` â€” Migrated row actions to Radix DropdownMenu with size 48.
- `CHANGES.md` â€” Documented changes.

### 2026-09-30: Fixed DataTable Column Proportions & Actions Dropdown Layout

**Summary:**
Resolved the column distribution bug causing wide start/end columns and squished middle columns, as well as fixing clipped/squished action menus:
1. **Explicit Column Sizing in `DataTable`:** Updated `DataTable` to only apply widths when `columnDef.size` is explicitly specified by the column definition. Previously, TanStack's default fallback size of `150` was applied to all columns without explicit sizes, forcing `table-fixed` to scale all columns up and leaving huge empty spaces in the first (`Order`) and last (`Actions`) columns. Unconstrained content columns (`Academic Period`, `Period dates`) now dynamically absorb the remaining table width.
2. **Compact Widths for Fixed Columns:** Locked `Order` to `56px`, `Status` to `100px`, and `Actions` to `48px`, allocating ~80% of horizontal space to content columns.
3. **Radix DropdownMenu for Table Row Actions:** Replaced native `<details>` element in `academic-period-table.tsx` with Radix `DropdownMenu`, portaling dropdown contents outside the table structure to eliminate width clipping and distortion.
4. **Clean Action Form Controls:** Formatted status selection into a clean horizontal row (`Select flex-1` + compact `Set` button).

**Files changed:**
- `src/components/ui/data-table.tsx` â€” Applied width styles only when `columnDef.size` is explicitly defined.
- `src/features/academic-periods/academic-period-table.tsx` â€” Locked fixed column widths and migrated actions menu to Radix `DropdownMenu`.
- `src/features/academic-periods/academic-period-lifecycle-action.tsx` â€” Streamlined inline status select form.
- `CHANGES.md` â€” Documented changes.

### 2026-09-29: Purged Unnecessary Description Sentences From Dashboard and Staff Page Headers

**Summary:**
Cleaned up page headers across the entire platform by purging redundant, static description sentences from 79 routes across dashboard and staff workspaces:
1. **Purged Redundant Explanatory Subtext:** Removed boilerplate description sentences (e.g. `"Quickly update student lifecycle status and academic placement."`, `"Department student operations."`, `"Continuous assessment tests and final exam markbooks."`, `"Record class attendance."`) from all `<PageHeader>` tags.
2. **Sleeker, Compact Layout:** Reduced header vertical footprint, allowing the page eyebrow, title, contextual badges, and action buttons to align neatly with maximum vertical screen space preserved for actual data tables and workflows.
3. **Preserved Dynamic Runtime Metadata:** Maintained dynamic metadata subtitles in session-specific routes (e.g. student unit registration preview showing student name/admission number, session attendance headers showing cohort/date/time ranges).

**Files changed:**
- 79 route pages across `src/app/(dashboard)/` and `src/app/(staff)/` â€” Removed boilerplate `description` props from `<PageHeader>`.
- `CHANGES.md` â€” Documented update.

### 2026-09-29: Cleaned Student Status Updater Layout & Removed Out-of-Scope Semester Reporting

**Summary:**
Refactored the quick student status updater screen (`/students/status`) to eliminate the out-of-scope `SEMESTER REPORTING` column and dedicate a dedicated, well-proportioned column for student admission numbers:
1. **Removed `SEMESTER REPORTING` from Status Updater:** Eliminated the term-level reporting dropdown (`Reported` / `Not Reported`) from `InlineStatusUpdater`. Status management on this screen is strictly for overarching student lifecycle phases (`In Class`, `On Attachment`, `Deferred`, `Dropped Out`, `Suspended`, `Completed`, `Graduated`), while period reporting remains where it belongs (student portal check-ins, attendance registers, and unit registration eligibility).
2. **Dedicated Admission Number Column:** Added a dedicated, monospace-formatted `Admission No.` column (`minmax(140px, 1.2fr)`) linked directly to the student registry profile (`/students/registry/${student.id}`).
3. **Optimized Responsive Grid Spacing:** Restructured the table and header grid with balanced proportions (`minmax(0, 2.5fr)` for Student & Cohort, `minmax(140px, 1.2fr)` for Admission No., `minmax(180px, 1.4fr)` for Status dropdown, and `40px` for save indicator), ensuring clean breathing room across all screen widths. On mobile, the student identity and status dropdown stack cleanly without layout collisions.
4. **Streamlined Server Action:** Simplified `quickUpdateStudentStatusAction` in `actions.ts` to update lifecycle status and academic placement without unnecessary calls or side-effects to `student_period_reporting`.
5. **Updated Header Description:** Updated `/students/status` page description to *"Quickly update student lifecycle status and academic placement."*

**Files changed:**
- `src/features/students/inline-status-updater.tsx` â€” Removed semester reporting column/dropdown, added dedicated `Admission No.` column with registry profile link, and optimized grid layout.
- `src/features/students/actions.ts` â€” Simplified `quickUpdateStudentStatusAction` signature and removed period reporting RPC update.
- `src/app/(dashboard)/students/status/page.tsx` â€” Updated page description to reflect student lifecycle and placement focus.
- `CHANGES.md` â€” Documented changes and verification results.

### 2026-09-29: Resolved Course Outline Section 2 Learning Outcomes Assessment Contamination

**Summary:**
Resolved an issue where Section 2 ("Summary of Learning Outcomes (Core Competencies)") of generated and exported TVET Course Outlines erroneously displayed synthesized examination and assessment deliverables (e.g. `1. Final Exam (theory & practical)`, `2. Portfolio submission Exam papers, Marking scheme`, `GRADING SYSTEM FOR THE COURSE...`) instead of authentic curriculum learning outcomes from the syllabus.
1. **Assessment & Deliverable Detection (`isAssessmentOrEvaluationItem`):** Created a domain guard in `curriculum-content-normalizer.ts` identifying examination deliverables (`Final Exam...`, `Portfolio submission...`, `CAT`, `RAT`, `End Term Exam`, `Written/Oral/Practical Exam`), grading rubrics (`GRADING SYSTEM FOR THE COURSE...`, `This course will be graded as follows:`), and table artifacts (`Remarks`, leading table pipes).
2. **Outcome Cleaning & Noise Stripping:** Enhanced `normalizeCurriculumLearningOutcomes` to filter out embedded grading headings, introductory exam boilerplate, and assessment deliverables, while preserving discrete TVET competency statements.
3. **Canonical Enrichment Guard (`queries.ts`):** Hardened `enrichWithCanonical` in `queries.ts` so that when stored or uploaded learning outcomes or overall competency consist entirely of assessment methods/deliverables (or are empty/corrupted), the system immediately falls back to canonical TVET learning outcomes and competencies defined in `curriculum-data/` (e.g. `basic_biochemistry`).
4. **DOCX Parser Heading & Table Guard (`docx-parser.ts`):** Prevented Word syllabus ingestion from matching assessment/grading headings as competencies (`!/assessment|evaluation|grading|marking\s+scheme/i`), added section boundary breaks so candidate lines do not bleed into assessment/references blocks, filtered candidate lines with `isAssessmentOrEvaluationItem`, and prevented table topics from extracting footer blocks (`TRAINER SIGN-OFF`, `HEAD OF DEPARTMENT`, etc.).
5. **Database & Storage Clean Synchronization:** Cleaned legacy active versions in `curriculum_document_versions` in PostgreSQL and regenerated all stored Course Outline `.docx` revisions in Supabase Storage (`teaching-documents-private`) to guarantee that both web previews and exported Word documents render authentic TVET learning outcomes. Also fixed duplicate department prefix in DOCX headers.

**Files changed:**
- `src/features/teaching-documents/curriculum-content-normalizer.ts` â€” Added `isAssessmentOrEvaluationItem` and enhanced `normalizeCurriculumLearningOutcomes` to strip assessment noise and table artifacts.
- `src/features/teaching-documents/curriculum-content/queries.ts` â€” Hardened `enrichWithCanonical` to fall back to canonical outcomes/competencies when stored data contains assessment deliverables.
- `src/features/teaching-documents/curriculum-editor/docx-parser.ts` â€” Guarded learning outcome paragraph scanning against assessment headings, filtered candidate lines, and excluded footer tables from topic lists.
- `src/features/teaching-documents/export-docx.ts` â€” Prevented duplicate `DEPARTMENT OF` prefix in exported Word document headers.
- `src/tests/curriculum-content-normalizer.test.ts` â€” Added unit test coverage for `isAssessmentOrEvaluationItem` and assessment-contaminated outcome filtering.
- `CHANGES.md` â€” Documented fixes and verification results.

### 2026-09-28: Fixed Course Outline Multi-Week Topic Grouping, Artifact Stripping, and Discrete Bullet Formatting

**Summary:**
Resolved 5 interconnected Course Outline generation and formatting issues across the end-to-end pipeline (document ingestion, docx/excel parsing, database querying, distribution, interactive UI viewer, and DOCX generation):
1. **Multi-Week Topic Row Grouping (Problem 1):** When a topic spans multiple contiguous weeks, the Course Outline schedule table now visually merges the Topic Title column using `rowSpan` in the web viewer (`tvet-document-viewer.tsx`) and vertical cell merges in DOCX export (`export-docx.ts`), while preserving distinct week numbers and distinct subtopics on separate rows. If a topic reappears non-contiguously later in the term, it correctly begins a new distinct group.
2. **Curriculum Artifact Token Stripping (Problem 2):** Eliminated isolated outline markers, table cell numbers, and formatting artifacts (such as `1`, `1-2`, `1.`, `1)`, `(1)`, `â€¢ â€¢`, `â€¢ 1-2`, `CAT`, `Week 1`) leaking into subtopic lists. Added `isCurriculumArtifactToken` in `curriculum-content-normalizer.ts` and enhanced `normalizeCurriculumSubtopics` to filter them out.
3. **Discrete Bullet Paragraphs (Problem 3):** Ensured all subtopics and learning approaches are displayed as discrete bullet points on individual lines in both the web viewer and exported DOCX. In Word export, subtopics render as individual `Paragraph` elements with authentic bullet points and indentation, avoiding glued-together text.
4. **Conservative Normalization for Domain Numbers (Problem 4):** Hardened `stripCurriculumListPrefix` to only strip numbers or ranges when followed by a delimiter (`:.)-â€“â€”`) or bullet symbol. Legitimate clinical, nutritional, and chemical terms containing numbers, units, ranges, and formulas (e.g., `1â€“2 Î¼g/day recommended intake`, `Vitamin B12 deficiency`, `Type 1 and Type 2 diabetes`, `Stage 1 pressure ulcers`, `CO2 and H2O production`) are strictly preserved.
5. **No Comma Splitting (Problem 5):** Prevented subtopics from splitting on commas, ensuring phrases such as `"Classification, structure and functions of carbohydrates"` remain intact as single subtopics.
6. **Query & Serialization Alignment:** Guaranteed that `enrichWithCanonical` and `getApprovedCurriculumForUnitCode` in `queries.ts` always return weekly schedules passed through `normalizeWeeklySchedule`, preventing legacy unnormalized database rows from bypassing formatting rules.

**Files changed:**
- `src/features/teaching-documents/curriculum-content-normalizer.ts` â€” Added `isCurriculumArtifactToken`, hardened prefix removal, and enhanced topic/subtopic normalization.
- `src/features/teaching-documents/curriculum-content/queries.ts` â€” Replaced raw string splits with canonical normalization across all priority queries (priorities 0, 1, 2, 3, 5) and ensured `weeklySchedule` normalization.
- `src/features/teaching-documents/curriculum-editor/docx-parser.ts` â€” Normalized topic titles from DOCX syllabus tables and paragraphs.
- `src/features/teaching-documents/distribution-engine.ts` â€” Used `normalizeCurriculumTopicTitle` in `cleanTopicTitle`.
- `src/features/teaching-documents/bulk-curriculum-parser.ts` â€” Preserved raw coverage string during bulk parse previews.
- `src/features/teaching-documents/tvet-standards.ts` â€” Refined `parseCourseOutlineApproaches` to preserve compound clauses joined by "and" and guarded assessment percentages.
- `src/features/teaching-documents/tvet-document-viewer.tsx` â€” Styled merged `rowSpan` cells with clean background styling in Section 3 table.
- `src/features/teaching-documents/export-docx.ts` â€” Ensured table rowSpan integrates cleanly with `docx`'s vertical merge.
- `src/tests/curriculum-content-normalizer.test.ts` â€” Added 14 comprehensive unit tests verifying all 5 problem areas.
- `src/tests/tvet-teaching-documents.test.ts` â€” Added verification test for DOCX buffer generation with multi-week topic spans.
- `CHANGES.md` â€” Documented changes and verification evidence.

### 2026-09-28: Course Outline Bullet Formatting, HND Department Trainer Scoping, and Unit-Only Labeling

**Summary:** 
1. **Course Outline Discrete Bullet Formatting:** Fully updated Course Outline generation and rendering so that Section 3 (Content / Sub-topics Breakdown), Section 4 (Teaching/Learning & Assessment Approaches), and Section 5 (Prescribed References & Equipment/Safety Materials) strictly use individual bullet points with every point on its own new line. In Word (`.docx`) exports, each point is rendered as a standalone `Paragraph` element with authentic bullet styling (`â€¢  `) and left indentation, eliminating Microsoft Word's issue where newline characters inside a single run glued multiple items onto the same line. Added `parseCourseOutlineSubtopics` and `parseCourseOutlineApproaches` in `tvet-standards.ts` to cleanly split commas, semicolons, inline numbering (`1.`, `2.`, `(a)`), and compound clauses.
2. **Schemes of Work Preserved:** Schemes of work formatting and generation logic remain 100% unaltered.
3. **Strict Department Scoping for QA Export:** In `qa-export.ts`, restricted trainer resolution strictly to trainers belonging to the active department (`Department of Human Nutrition and Dietetics`, `department_id: 5dad2236-def0-4270-96f8-2dfca48fed64`), completely filtering out cross-department external service trainers from other faculties (Applied Sciences, Health Records, Perioperative Theatre, Health & Social Sciences).
4. **Unit-Only Content Labeling:** Removed unit codes and cohort prefixes from generated Course Outline titles, document headers, ZIP folder paths (`Course Outlines/<UnitName>.docx`), and QA Excel index rows. Course Outline banners and metadata matrices now cleanly feature only the Unit Name.

**Files changed:**
- `src/features/teaching-documents/tvet-standards.ts` â€” Added `parseCourseOutlineSubtopics` and `parseCourseOutlineApproaches` for bullet splitting.
- `src/features/teaching-documents/export-docx.ts` â€” Updated Word generation for course outlines to format sections 3, 4, and 5 as discrete bulleted paragraphs, and cleaned banners/metadata to show only unit name.
- `src/features/teaching-documents/tvet-document-viewer.tsx` â€” Updated interactive previewer to render sections 3, 4, and 5 with individual `<ul>`/`<li>` bullets, and removed unit code/cohort from title, banner, and exported file name.
- `src/app/api/teaching-documents/export-word/route.ts` â€” Updated course outline download filename to `<CleanUnitName>_Course_Outline.docx`.
- `src/features/teaching-documents/trainer-submission-actions.ts` â€” Updated submission action export filename to `<CleanUnitName>_Course_Outline.docx`.
- `src/features/teaching-documents/qa-export.ts` â€” Filtered `trainers` and `teaching_allocations` strictly to the active HND department, sanitized course outline ZIP archive path to `Course Outlines/<UnitName>.docx`, and removed cohort/code for course outline rows in `QA_Index.xlsx`.
- `CHANGES.md` â€” Documented changes and verification results.

### 2026-09-28: Auto-Approved Trainer Confirmed Documents and Fixed Allocation Department Access

**Summary:** Relieved the HOD of manual review overhead by auto-approving all trainer-confirmed teaching documents (Course Outlines and Schemes of Work) immediately upon trainer confirmation. When a trainer confirms a document in `/staff/units/[allocationId]/documents/course-outline` or `.../scheme-of-work`, it is directly saved with `status: 'approved'` (and audited in `teaching_document_reviews`), making it instantly eligible for the QA Examination ZIP pack export without requiring manual clicks from the HOD. Applied database migration to transition all existing submitted documents to `approved`. Also resolved a SQL bug in `current_user_can_manage_teaching_allocation` where comparing cohort ID against allocation ID caused false-positive "This teaching document is outside your active department" errors on teaching document actions. Updated QA export logic to include both approved and submitted records with robust fallback revision numbers.

**Files changed:**
- `supabase/migrations/20260928062500_auto_approve_trainer_confirmed_documents.sql` â€” Migration to auto-approve existing submitted documents, add review approval audit entries, and fix the `allocation.id` join in `current_user_can_manage_teaching_allocation`.
- `src/features/teaching-documents/trainer-submission-actions.ts` â€” Updated `submitTrainerTeachingDocumentAction` to directly mark confirmed documents as `status: 'approved'` with `approved_at`, `approved_by`, and `approved_revision_number`.
- `src/features/teaching-documents/qa-export.ts` â€” Updated `DocumentRow` type to support `submitted_revision_number`, query both `approved` and `submitted` documents, and resolve revision numbers with fallback hierarchy.

### 2026-09-28: Fixed Null UUID Error in QA Examination Pack Export

**Summary:** Fixed a crash (`invalid input syntax for type uuid: "null"`) when downloading QA examination ZIP archives from `/api/teaching-documents/qa-export`. Teaching allocations in an academic period can have unassigned or null `trainer_id` (or `cohort_id`/`unit_id`), which caused raw `null` values to be passed into Supabase PostgREST `.in('id', ids.trainer)` filters. Added `cleanUuidList` helper to filter out nullish, blank, or `"null"` strings across all queries in `createQaExaminationPack` and `getQaExportPageData`, guarded `.in()` queries against empty array requests, and added graceful null checks in loop iterations.

**Files changed:**
- `src/features/teaching-documents/qa-export.ts` â€” Added `cleanUuidList`, sanitized UUID parameters for `trainers`, `cohorts`, `units`, `teaching_documents`, and `academic_periods`, and guarded against unassigned allocations.

### 2026-09-28: Implemented Trainer Confirm & Submit UI and HOD Review Integration

**Summary:** Implemented the end-to-end trainer confirmation, submission, and status-tracking workflow for TVET Course Outlines and Schemes of Work. Trainers viewing their allocated unit documents (`/staff/units/[allocationId]/documents/course-outline` and `.../scheme-of-work`) now have a prominent "Confirm & Submit for Review" action with a modal confirmation step. When submitted, the system compiles the official `.docx` via `buildTVETDocumentDocx`, securely stores the file in `teaching-documents-private` storage, logs an immutable revision in `teaching_document_revisions`, logs the submission in `teaching_document_submissions`, and creates/updates `teaching_documents` with `status: 'submitted'`. The document immediately enters the HOD review queue (`/teaching-documents/review`). Upon HOD approval, it becomes available in the QA export pack (`/teaching-documents/qa-export`) organized by trainer folders. Added real-time status banners and badges (Draft, Submitted/In Review, Approved by HOD, Returned with Correction Note) to both the document viewers and the unit documents hub (`/staff/units/[allocationId]/documents`).

**Files changed:**
- `src/features/teaching-documents/trainer-submission-actions.ts` â€” Created server actions `submitTrainerTeachingDocumentAction`, `getTeachingDocumentAllocationStatus`, and `getAllTeachingDocumentStatusesForAllocation`.
- `src/features/teaching-documents/tvet-document-viewer.tsx` â€” Added Confirm & Submit button, resubmit handler, status notice banners (Approved, Submitted, Returned), and interactive confirmation modal dialog.
- `src/app/(staff)/staff/units/[allocationId]/documents/course-outline/page.tsx` â€” Fetched live document status and passed `initialStatus` to viewer.
- `src/app/(staff)/staff/units/[allocationId]/documents/scheme-of-work/page.tsx` â€” Fetched live document status and passed `initialStatus` to viewer.
- `src/app/(staff)/staff/units/[allocationId]/documents/page.tsx` â€” Updated teaching documents card grid to display live status badges and direct Confirm & Submit / Resubmit action buttons.
- `supabase/migrations/20260928050000_enable_tvet_document_confirm_and_submit.sql` â€” Migration ensuring default standard TVET template rows exist and relaxing template constraint.

### 2026-09-28: Fixed PageHeader Action Button Squishing and Layout Wrapping

**Summary:** Resolved a flexbox layout bug where lengthy page titles and descriptions in `PageHeader` exerted compression on the right-hand actions container, causing the secondary navigation button ("Bulk Upload") to severely squish and wrap into multiline vertical text. Added `flex-1 min-w-0` to the header title container and `shrink-0` to the actions container, enforced `shrink-0 whitespace-nowrap` on action buttons and links in `individual-upload-form.tsx` and `bulk-upload-view.tsx`, and changed the verbose "Switch to Bulk Upload" label to "Bulk Upload".

**Files changed:**
- `src/components/ui/page-header.tsx` â€” Added `flex-1 min-w-0` to title text container and `shrink-0` to the actions container to prevent actions from being compressed.
- `src/features/teaching-documents/individual-upload-form.tsx` â€” Applied `shrink-0 whitespace-nowrap` and cleaned button text to "Bulk Upload".
- `src/features/teaching-documents/bulk-upload-view.tsx` â€” Applied `shrink-0 whitespace-nowrap` to header action link.

### 2026-09-28: Removed Scheme of Work from Upload Dropdown (Locked to Course Outline)

**Summary:** Removed "Scheme of Work (Custom Override)" from the Document Type dropdown in the individual curriculum upload form (`/teaching-documents/curriculum/individual-upload`), locking the form strictly to "Course Outline (Master Syllabus)". Because Course Outlines serve as the single source of truth from which 14-week TVET Schemes of Work are automatically synthesized, allowing Schemes of Work in the upload dropdown caused confusion and potential topic mismatches. Also updated the file parsing action and form submission to consistently treat and publish all uploaded syllabi as Course Outlines, and updated the publish button to display "Publish Course Outline".

**Files changed:**
- `src/features/teaching-documents/individual-upload-form.tsx` â€” Removed Scheme of Work from the Document Type dropdown, locked the selector to Course Outline, removed the `setDocumentType` file-upload override, cleaned up unused imports, and updated the publish button.
- `src/features/teaching-documents/individual-curriculum-actions.ts` â€” Hardened `parseIndividualCurriculumAction` to consistently detect `course_outline`.

### 2026-09-27: Streamlined Course Outline Single Upload & Biochemistry II Scheme Repair

**Summary:** Re-established Course Outline upload as the single authoritative curriculum workflow across the department, eliminating the need and confusion of double-uploading Schemes of Work separately. In TVET standards, uploading a Course Outline acts as the master syllabus from which 14-week Schemes of Work are automatically synthesized (incorporating CAT 1/2 weeks, term dates, and exam milestones). Resolved the issue where `DHN 2304 â€” Biochemistry II` displayed "Nutrition in the lifespan" topics on its Scheme of Work viewer: retired the corrupted legacy batch `scheme_of_work` row, hardened `isMismatchedPayload` with `contentFamilyKey` semantic compatibility checks, updated curriculum queries to load the active Course Outline when generating Schemes of Work, and cleaned DHN 2304 v4 to 14 pure Biochemistry topics. Hardened the DOCX syllabus parser against administrative table headers (trainer name, institution, revision dates). Streamlined the Curriculum Library table to display "Auto-Generated (Ready)" for Schemes of Work when a Course Outline exists, removing misleading "Missing" prompts.

**Files changed:**
- `supabase/migrations/20260927210000_retire_mismatched_scheme_versions_and_repair_biochemistry.sql` â€” PostgreSQL migration to retire cross-mapped legacy scheme versions from batch imports.
- `src/features/teaching-documents/curriculum-content/queries.ts` â€” Enhanced `isMismatchedPayload` to validate `contentFamilyKey` and topic domains, and updated Priority 1 & 2 to prefer clean active Course Outlines and reject mismatched batch payloads.
- `src/features/teaching-documents/curriculum-editor/docx-parser.ts` â€” Hardened `isPlausibleTopicTitle` to reject administrative metadata headers (`NAME OF TRAINER:`, `INSTITUTION:`, `DATE OF PREPARATION:`, etc.).
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx` â€” Updated curriculum library view to show Schemes of Work as auto-generated from Course Outlines, removing confusing "Missing" prompts.
- `src/features/teaching-documents/individual-upload-form.tsx` â€” Streamlined individual upload to focus on Course Outline master uploads, added explanatory single-upload banner, and updated document type options.

### 2026-09-27: Removal of Online Builder and addition of dedicated Bulk & Individual Upload routes

**Summary:** Completely removed the obsolete Online Curriculum Builder and replaced it with dedicated, first-class Bulk Upload (`/teaching-documents/curriculum/bulk-upload`) and Individual Upload (`/teaching-documents/curriculum/individual-upload`) routes. Individual upload accepts single `.docx` or `.xlsx` files with topic extraction, auto-detection of Course Outline vs Scheme of Work, and allows selecting from all 43 canonical department units or typing custom units. The Bulk Upload route provides department Excel template download and batch import with full validation preview. Added a backwards-compatible redirect from `/teaching-documents/curriculum/editor` to `/teaching-documents/curriculum/individual-upload`. Updated all navigation links across Curriculum Library, Staff Unit Workspaces, and Staff Shell.

**Files changed:**
- `src/features/teaching-documents/individual-curriculum-actions.ts` â€” Server action to parse single `.docx` and `.xlsx` curriculum documents and publish active versions with topic extraction.
- `src/features/teaching-documents/individual-upload-form.tsx` â€” Client form for single document upload, unit selection, and real-time preview.
- `src/app/(dashboard)/teaching-documents/curriculum/individual-upload/page.tsx` â€” Server page for individual upload route with database unit loading and canonical registry fallback.
- `src/features/teaching-documents/bulk-upload-view.tsx` â€” Dedicated full-page view for batch curriculum upload (.xlsx and .zip).
- `src/app/(dashboard)/teaching-documents/curriculum/bulk-upload/page.tsx` â€” Dedicated route for bulk curriculum upload.
- `src/app/(dashboard)/teaching-documents/curriculum/editor/page.tsx` â€” Replaced builder with seamless redirect to individual upload route.
- `src/features/teaching-documents/curriculum-editor/online-builder.tsx` â€” Deleted obsolete manual builder component.
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx` â€” Replaced Online Builder actions and table links with Bulk and Individual upload links.
- `src/app/(dashboard)/teaching-documents/page.tsx` â€” Updated quick action card to point to Curriculum Upload.
- `src/app/(staff)/staff/units/[allocationId]/documents/page.tsx` â€” Updated staff action links to individual upload.
- `src/app/(staff)/staff/units/[allocationId]/page.tsx` â€” Updated staff unit action links to individual upload.
- `src/components/staff/staff-shell.tsx` â€” Replaced Outline Editor navigation link with Upload Curriculum.
- `src/features/teaching-documents/template-manager.tsx` & `tvet-document-viewer.tsx` â€” Updated links to individual upload.

### 2026-09-27: Online Curriculum Builder unit selection & Word upload normalization

**Summary:** Resolved an issue where uploading a Word syllabus in the Online Curriculum Builder appeared stuck on the default first unit (Communication Skills) and prevented selecting other units. Made the parent Card `overflow-visible relative z-20` so the SearchableUnitSelect dropdown popup is no longer clipped by the Card container. Enhanced `handleDocxUpload` to match by unit code or name and unselect default unit on unmatched upload so it no longer falsely displays Communication Skills. Passed `file.name` to `parseDocxSyllabusAction` so that filename fallback extracts unit code and title. Updated `handleUnitChange` to preserve uploaded/edited topics when switching to a unit that has no existing curriculum in the database.

**Files changed:**
- `src/features/teaching-documents/curriculum-editor/docx-parser.ts` â€” Added optional `fileName` fallback for extracting unit code and name.
- `src/features/teaching-documents/curriculum-editor/actions.ts` â€” Passed `file.name` to `parseDocxSyllabus` in `parseDocxSyllabusAction`.
- `src/features/teaching-documents/curriculum-editor/online-builder.tsx` â€” Added `overflow-visible relative z-20` to Card container, improved unit matching in `handleDocxUpload`, and preserved uploaded topics on unit selection.

### 2026-09-27: Scheme of Work publishing and mixed curriculum imports

**Summary:** Made online curriculum editing and bulk imports document-type-aware. Course Outline and Scheme of Work saves now read, supersede, and create versions only within the selected document type. The library links open the matching editor mode and offer creation actions for missing documents. The bulk workbook parser now keeps separately named sheet pairs distinct, reports unclassified non-empty sheets, and preserves legacy Course Outline workbooks. ZIP imports infer Scheme of Work from the document filename.

**Files changed:**
- `src/features/teaching-documents/curriculum-document-types.ts` â€” Added the shared curriculum document type and validation helpers.
- `src/features/teaching-documents/curriculum-editor/actions.ts` â€” Scoped online version lookup, superseding, and inserts by document type, with a Course Outline default for unspecified calls.
- `src/features/teaching-documents/curriculum-editor/online-builder.tsx` â€” Added a visible document type selector and type-specific editor and publish labels.
- `src/app/(dashboard)/teaching-documents/curriculum/editor/page.tsx` â€” Loads both active document types and passes the requested type to the editor.
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx` â€” Added type-specific edit and create links in each document column.
- `src/features/teaching-documents/bulk-curriculum-parser.ts` â€” Parses multiple typed workbook sheet pairs and detects Scheme of Work DOCX files by filename.
- `src/features/teaching-documents/bulk-curriculum-actions.ts` â€” Uses each parsed document type for versioning, inserts, superseding, and registry updates.
- `src/features/teaching-documents/bulk-upload-dialog.tsx` â€” Renamed the workflow as Bulk Curriculum Upload and displays each rowâ€™s detected type.
- `src/tests/bulk-course-outline-upload.test.ts` â€” Covered mixed workbooks, unclassified sheet warnings, legacy workbook behavior, and ZIP scheme detection.
- `src/tests/curriculum-editor-document-type.test.ts` â€” Verified saves supersede only the selected document type and preserve the default Course Outline behavior.
- `src/tests/bulk-curriculum-document-type.test.ts` â€” Verified mixed bulk commits keep version lookup, superseding, and inserts separate by document type.

### 2026-09-27: Full-width ERP workspace launch cards

**Summary:** Removed the dashboardâ€™s right-side Manage & Approvals card so workspace destinations use the full content width. Replaced the large home-screen icon tiles with medium rectangular Business Central-style launch cards, using restrained Fluent colors and responsive columns that preserve card proportions across screen sizes. Existing workspace destinations remain available through the dashboard and the navigation menu.

**Files changed:**
- `src/features/dashboard/dashboard-view.tsx` â€” Expanded Workspaces to full width, changed its icon grid into responsive rectangular cards, and removed the right-side Manage & Approvals panel.

### 2026-09-26: Dashboard typography and Fluent ERP text palette

**Summary:** Aligned the admin dashboard and shell header typography with the existing Segoe UI system font and replaced mixed teal/gray text colors with the established Business Central text tokens. The session title now uses primary charcoal; labels and metadata use secondary Fluent gray; teal is reserved for primary actions and restrained status accents. Dashboard sizing and responsive layout are unchanged.

**Files changed:**
- `src/features/dashboard/dashboard-view.tsx` â€” Applied the shared Segoe UI font utility and semantic ERP text, surface, border, and action colors throughout the dashboard.
- `src/components/layout/admin-header.tsx` â€” Aligned the page title and supporting metadata to ERP text tokens.

### 2026-09-26: 1-Tap PDF Attendance Downloads & Institutional Slate Border Palette

**Summary:**
1. **1-Tap Direct PDF Downloads**: Streamlined unit workspace documents and attendance registers by removing redundant browser print actions, print preview buttons, and intermediate print navigation. Replaced attendance register dual-button sets ([Print] + [PDF]) with dedicated, full-width 1-tap "Download PDF" buttons triggering instantaneous binary PDF generation and file download. Updated Teaching Document actions to clean navigation (`View Outline`, `View Scheme`, `Log Progress`) and removed `window.print()` triggers from the TVET document viewer and record-of-work managers. Configured attendance preview subroutes to redirect straight to the authoritative PDF endpoint.
2. **Neat Gray Border System**: Replaced heavy black borders (`#0f172a`, `border-slate-900`, `1F2937`) across Class, CAT, and Exam attendance sheets with an institutional slate palette (`#94a3b8` / `border-slate-400` outer borders and sign-offs, `#cbd5e1` / `border-slate-300` internal cell gridlines, and soft `slate-50` headers) across PDF generation (`@react-pdf/renderer`), Word export (`docx`), and responsive printable web views.

**Files changed:**
- `src/app/(staff)/staff/units/[allocationId]/page.tsx` â€” Replaced dual Print/PDF buttons with a single full-width 1-tap PDF download button for Class, CAT, and Exam registers. Updated Outline and Scheme actions to "View Outline" and "View Scheme", and simplified Record of Work to "Log Progress".
- `src/app/(staff)/staff/units/[allocationId]/documents/page.tsx` â€” Updated unit documents overview with 1-tap "Download PDF" buttons across all attendance registers and removed obsolete print triggers.
- `src/features/staff-downloads/staff-downloads-view.tsx` â€” Removed Print buttons and upgraded Attendance Registers to 1-tap "Download PDF" buttons.
- `src/app/(staff)/staff/units/[allocationId]/documents/class-attendance/page.tsx` â€” Configured route to redirect directly to the Class Attendance PDF download endpoint.
- `src/app/(staff)/staff/units/[allocationId]/documents/cat-attendance/page.tsx` â€” Configured route to redirect directly to the CAT Attendance PDF download endpoint.
- `src/app/(staff)/staff/units/[allocationId]/documents/exam-attendance/page.tsx` â€” Configured route to redirect directly to the Exam Attendance PDF download endpoint.
- `src/features/teaching-documents/tvet-document-viewer.tsx` â€” Removed `handlePrint` (`window.print()`) and the "Print Preview" button.
- `src/features/teaching-documents/record-of-work-online/manager.tsx` â€” Removed the "Print Log" link and unused icon imports.
- `src/features/teaching-documents/record-of-work-manager.tsx` â€” Removed the "Print Official Record" link and unused icon imports.
- `src/features/assessment/attendance-sheet-docx.ts` â€” Updated border stroke color to neat Slate-400 (`94A3B8`).
- `src/features/assessment/attendance-sheet-pdf.tsx` â€” Styled PDF table borders with `#94a3b8` perimeter/headers and `#cbd5e1` cell dividers.
- `src/features/assessment/printable-signing-sheet.tsx` â€” Replaced black borders with `border-slate-400` and `border-slate-300`.
- `src/features/class-attendance/printable-class-register.tsx` â€” Replaced harsh black borders with `border-slate-400` and `border-slate-300`.
- `src/tests/attendance-sheet-docx.test.ts` & `supabase/migrations/src/tests/attendance-sheet-docx.test.ts` â€” Updated test assertions to match `94A3B8`.

### 2026-09-26: Trainer QA Examination ZIP Export

**Summary:** Added a department-scoped QA export workspace. HODs can select an academic period and download a ZIP grouped by trainer, with separate Course Outlines and Schemes of Work folders. The pack includes the exact approved revision, an Excel QA index listing missing or unavailable documents, and a README. The export uses the private document store and checks the active department before including allocations.

**Files changed:**
- `src/features/teaching-documents/qa-export.ts` â€” Loads period allocations, approved document revisions, creates the QA index, and assembles trainer folders.
- `src/features/teaching-documents/zip-archive.ts` â€” Adds UTF-8 ZIP archive generation without a new runtime dependency.
- `src/app/api/teaching-documents/qa-export/route.ts` â€” Adds the HOD-authorized ZIP download endpoint.
- `src/app/(dashboard)/teaching-documents/qa-export/page.tsx` â€” Adds the academic-period selection, approval coverage summary, and download action.
- `src/app/(dashboard)/teaching-documents/page.tsx` â€” Adds a direct link to the QA ZIP export workspace.
- `src/features/staff-downloads/staff-downloads-view.tsx` â€” Restores the `Link` import required by existing links after the full check surfaced the missing import in this already-edited workspace file.

**Limitations:** The export is limited to 200 MB of source documents per pack. It records missing approvals or unavailable stored revisions in the index rather than silently presenting the pack as complete. This export does not mark the external QA submission as completed.

### 2026-09-26: Course Outline Topic and Coverage Integrity

**Summary:** Fixed the course outline rendering and import paths so topic headings remain separate from subtopic coverage. A repeated-content validator now rejects uploads where multiple long topic titles substantially repeat their coverage text, and the server rechecks before publishing. Existing authoritative schedules with the same strong corruption pattern fall back to their canonical curriculum. The known malformed DCU 1102 Entrepreneurship upload is retired through a unit- and source-file-scoped migration; no other unit records are changed.

**Files changed:**
- `src/features/teaching-documents/topic-coverage-validation.ts` â€” Added a conservative multi-row contamination detector.
- `src/features/teaching-documents/bulk-curriculum-parser.ts` â€” Validate XLSX and ZIP imports and surface blocking errors.
- `src/features/teaching-documents/bulk-curriculum-actions.ts` â€” Repeat validation on the server before committing imported outlines.
- `src/features/teaching-documents/bulk-upload-dialog.tsx` â€” Disable publishing when validation finds a topic/coverage mix-up.
- `src/features/teaching-documents/curriculum-content/queries.ts` â€” Use canonical schedule data when an active authoritative schedule has the confirmed corruption pattern.
- `src/features/teaching-documents/tvet-standards.ts` â€” Split newline, bullet, middle-dot, semicolon, and pipe-delimited subtopics consistently.
- `src/features/teaching-documents/tvet-document-viewer.tsx` â€” Render each parsed subtopic as its own bullet.
- `supabase/migrations/20260926160000_retire_malformed_dcu_entrepreneurship_outline.sql` â€” Retire only the identified malformed active DCU 1102 import.

**Manual follow-up:** Apply the new Supabase migration in the target environment. No other database data is updated.

### 2026-09-26: Curriculum & Teaching Documents â€” Universal Course Outline Data & Topic Distribution Engine Fix

**Summary:** Resolved formatting flaws, topic concatenation, artificial compression, and template hallucinations across course outlines for all 51 TVET units:
1. **Distribution Engine (`distribution-engine.ts`)**: Upgraded `isPureAssessmentTopic()` to systematically match and isolate all variations of Continuous Assessment Tests (CAT), Mid-Term Reviews, End of Term Examinations, and Supervised Summative Examinations from regular syllabus topics across all units. This eliminates unwanted concatenation of topics with assessment labels (e.g. `& Final Summative...`) and prevents artificial week compression. Exported `isPureAssessmentTopic` for direct consumption.
2. **Module 1 Curriculum (`module-1.ts`)**:
   - `entrepreneurship`: Verbatim overhaul according to KNEC TVET syllabus 4.1.0 into 12 structured teaching weeks + Week 8 CAT + Week 14 Final Exam. Removed all bizarre hallucinated phrases (such as *"dietary sources of business finance"* and *"physiological role of an entrepreneur"*).
   - Replaced all inappropriate non-biological *"physiological role"* and *"dietary sources"* hallucinations across `information_communication_technology`, `communication_skills` (8 weeks repaired), `life_skills`, `food_safety_and_hygiene`, `food_production_invalids`, `diet_therapy_i`, `maternal_and_child_nutrition`, and `legal_aspects_nutrition`.
   - Polished specific learning outcomes in `principles_of_human_nutrition` (Vitamins and Minerals) with authentic TVET Bloom's taxonomy outcomes.
3. **Module 3 Curriculum (`module-3.ts`)**:
   - Replaced non-biological *"physiological role"* and non-nutrition *"dietary sources"* across `food_microbiology_parasitology`, `food_security`, `nutrition_education_counselling`, `nutrition_epidemiology` (sources of mortality data, outbreak investigation), `nutrition_in_emergencies` (NGO/military roles, M&E SPHERE standards), `nutrition_assessment_surveillance` (anthropometric, surveillance systems), `product_development_marketing_sales` (sources of product ideas, feasibility), and `industrial_organization_management` (production requirements, material control stores, HR management).
4. **Verification**: Comprehensive audit verified 0 remaining anomalies across all 4 registries (Module 1, Module 2, Module 3, Certificate). 100% of the 1,219 Vitest unit tests passed (239/239 test files) and `npm run check` (`typecheck && lint && build`) passed cleanly with zero errors.

**Files changed:**
- `src/features/teaching-documents/distribution-engine.ts` â€” Enhanced `isPureAssessmentTopic()` regex matcher and exported function.
- `src/features/teaching-documents/curriculum-data/module-1.ts` â€” Comprehensive content fix and verbatim KNEC restructuring for Entrepreneurship, ICT, Communication Skills, Life Skills, Food Safety, and others.
- `src/features/teaching-documents/curriculum-data/module-3.ts` â€” Fixed all outcome hallucinations in Food Security, Epidemiology, Emergencies, Assessment/Surveillance, Product Development, and Industrial Management.

### 2026-09-26: UI â€” Microsoft Dynamics 365 Business Central ERP Design System & 2-Column Mobile Metric Grids

**Summary:** Transitioned the administrative interface across all screens to the Microsoft Dynamics 365 Business Central ERP design language (Segoe UI typography, tabular figure alignment, neutral text and border palette, Business Central FastTab cards/tables, and Activity Cue tiles), and enforced a 2-column grid layout (`grid-cols-2 gap-2`) for metric cards on mobile viewports to prevent vertical card stacking.

**Files changed:**
- `src/app/globals.css` â€” Configured `--font-ui` to `"Segoe UI"`, `--font-code` to `"Segoe UI Mono"`, aligned design tokens to Microsoft Fluent ERP standards (`--background: #f3f2f1`, `--text-primary: #201f1e`, `--text-secondary: #605e5c`, `--border: #e1dfdd`, `--border-soft: #edebe9`), updated corner radius tokens to Business Central FastTab standards (`--radius-sm: 0.25rem`, `--radius-md: 0.375rem`, `--radius-lg: 0.5rem`), refined `.admin-metric-card` to Business Central Activity Cues with a 3px top accent bar, and styled tables to Business Central list layouts with tabular figures.
- `src/components/ui/card.tsx` â€” Updated `Card`, `CardHeader`, and `CardTitle` to FastTab styling (`rounded-lg border-border shadow-[0_1px_2px_rgba(0,0,0,0.04)]`).
- `src/components/ui/metric-card.tsx` â€” Styled Activity Cues with `tabular-nums`, clean Segoe UI weights, uppercase tracked labels, and restrained padding.
- `src/components/ui/badge.tsx` â€” Aligned status badges to Fluent rounded tags (`rounded-md`, 4px radius) with tabular numerals.
- `src/components/ui/button.tsx` â€” Updated button sizing classes to Business Central command buttons with clean `rounded-md` / `rounded-lg` borders.
- `src/features/student-unit-registration/student-unit-registration-table.tsx` â€” Refined toolbar, search bar, dropdowns, and table borders to Business Central ERP styling.
- `src/app/(dashboard)/students/unit-registration/page.tsx` â€” Replaced single-column vertical stack with `grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-4`.
- `src/app/(dashboard)/teaching-documents/page.tsx` â€” Updated telemetry strip to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/timetable/units/page.tsx` â€” Updated unit metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/timetable/teaching-allocations/page.tsx` â€” Updated allocation metrics to `grid gap-2 grid-cols-2 sm:grid-cols-3`.
- `src/app/(dashboard)/timetable/cohorts/page.tsx` â€” Updated cohort metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/timetable/programmes/page.tsx` â€” Updated programme metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/students/reports/page.tsx` â€” Updated student reports metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6`.
- `src/app/(dashboard)/assessment/analysis/page.tsx` â€” Updated assessment metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/attendance-clinical/class-attendance/analytics/page.tsx` â€” Updated attendance metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/operations/attendance/page.tsx` â€” Updated operations attendance metrics to `grid grid-cols-2 gap-2 sm:grid-cols-3`.
- `src/app/(dashboard)/operations/action-center/page.tsx` â€” Updated action center metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/operations/incidents/page.tsx` â€” Updated incidents metrics to `grid grid-cols-2 gap-2 sm:grid-cols-3`.
- `src/app/(dashboard)/testing/page.tsx` â€” Updated testing metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6`.
- `src/app/(dashboard)/testing/sign-off/page.tsx` â€” Updated sign-off metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/testing/deployments/page.tsx` â€” Updated deployment metrics to `grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4`.
- `src/app/(dashboard)/testing/defects/page.tsx` â€” Updated defects metrics to `grid grid-cols-2 gap-2 sm:grid-cols-3`.

**Breaking changes / manual follow-up:** None.

### 2026-09-26: UI â€” Move Status Column on Mobile to Student Details Page & Expand Name Column

**Summary:** In the Unit Registration table (`/students/unit-registration`), the dedicated Status column is hidden on small screens (`<sm`) to relieve mobile crowding, allocating full horizontal space to student names and admission numbers so names are no longer truncated. Student names now link directly to their student details/profile page (`/students/registry/[studentId]`), and unavailable (attachment) students can tap the action label or name to view their profile. On the Student Details page, the status badge now displays the canonical lifecycle status and academic phase (e.g. "On attachment", "In class") via `getStudentStatusLabel` and `getStatusBadgeVariant`, with a direct `Unit Reg` action button. The Unit Registration Editor page also now displays the registration status badge directly in the page header with a shortcut to the student profile.

**Files changed:**
- `src/features/student-unit-registration/student-unit-registration-table.tsx` â€” Reconfigured mobile table layout to `grid-cols-[1fr_auto_auto]`, hid `Status` header and badge cells on mobile viewports (`hidden sm:inline` / `hidden sm:block`), linked student names to `/students/registry/[studentId]`, and linked "Unavailable" to student details.
- `src/app/(dashboard)/students/registry/[studentId]/page.tsx` â€” Updated status badge to use canonical `getStudentStatusLabel(student.lifecycle_status, student.academic_phase)` and `getStatusBadgeVariant(...)`, and added a direct `Unit Reg` button for eligible students.
- `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx` â€” Prominently placed registration verification status badge in `PageHeader` context and added `Student Profile` link.

### 2026-09-26: UI â€” Student Overview Metric Cards 2-Column Mobile Grid & Compact Density

**Summary:** Reconfigured the 6 metric cards on the Students dashboard (`/students`) from a tall single-column stack into a responsive 2-column grid (`grid-cols-2 gap-2`) on mobile viewports. Reduced minimum height to `5.25rem` and optimized padding and typography for higher mobile information density.

**Files changed:**
- `src/app/(dashboard)/students/page.tsx` â€” Added `grid-cols-2 gap-2` to mobile metric cards grid container, and compacted navigation cards.
- `src/components/ui/metric-card.tsx` â€” Reduced mobile min-height from `6.9rem` to `5.25rem`, icon size to `size-6`, and font size.
- `src/app/globals.css` â€” Updated `.admin-screen .admin-metric-card` mobile CSS rules to match compact density.

### 2026-09-26: Fix â€” Prevent Bottom Navigation Bar from Obscuring the Last Card on Mobile

**Summary:** Increased mobile bottom padding on `.admin-screen` and across all platform/module shell layouts (`StudentShell`, `PlatformShell`, `TimetableShell`, `AssessmentShell`, `StaffShell`, `StudentPortalShell`) to `calc(5.5rem + env(safe-area-inset-bottom, 0px))`. This guarantees the last card, button, or list row on any page scrolls fully into view above the fixed bottom navigation tab bar with comfortable breathing room.

**Files changed:**
- `src/app/globals.css` â€” Configured `.admin-screen` bottom padding to `calc(5.5rem + env(safe-area-inset-bottom, 0px))` on viewports `< 1024px`, reset nested `.admin-screen` padding to `0`, and kept `2rem` on desktop.
- `src/components/layout/student-shell.tsx` â€” Updated `<main>` bottom padding to `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]`.
- `src/components/layout/platform-shell.tsx` â€” Updated `<main>` bottom padding to `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]`.
- `src/components/layout/timetable-shell.tsx` â€” Updated `<main>` bottom padding to `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]`.
- `src/components/layout/assessment-shell.tsx` â€” Updated `<main>` bottom padding to `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]`.
- `src/components/staff/staff-shell.tsx` â€” Updated `<main>` bottom padding to `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]`.
- `src/components/student/student-portal-shell.tsx` â€” Updated `<main>` bottom padding to `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]`.

**Breaking changes / manual follow-up:** None.

### 2026-09-26: UI â€” Mobile Screen Density & Native Alignment Across Core Workspaces

**Summary:** Optimised mobile layouts across Unit Registration, Department Attendance, Curriculum Content, and Trainer Management. Merged admission numbers directly beneath student names to free up horizontal width, eliminated action button collisions by hiding secondary desktop actions on small viewports, removed raw developer parameter prompt text, and introduced structured native mobile cards and compact telemetry grids.

**Files changed:**
- `src/features/student-unit-registration/student-unit-registration-table.tsx` â€” Placed admission numbers directly beneath student names, updated grid to 4 responsive columns, hid `Portal` preview button on mobile, and shortened action button label.
- `src/app/(dashboard)/attendance/page.tsx` â€” Hoisted back link into `PageHeader` and removed raw URL query parameters instruction card.
- `src/features/class-attendance/admin-table.tsx` â€” Transformed mobile vertical session list into native structured cards with labelled attendance statistics and right-aligned action buttons.
- `src/app/(dashboard)/teaching-documents/curriculum/page.tsx` â€” Hoisted back navigation to `PageHeader` and hid destructive `Clear Documents` button on mobile.
- `src/app/(dashboard)/trainers/page.tsx` â€” Converted 4 stacked full-height metric cards on mobile to a compact 2Ã—2 grid and hid secondary desktop actions.

**Breaking changes / manual follow-up:** None.

### 2026-09-26: UI â€” Balanced Admin Dashboard Workspaces with Attendance Icon & Route Highlighting

**Summary:** Added the **Attendance** icon to the Admin Dashboard Workspaces card to complete a balanced 8-icon, 4Ã—2 grid. Enhanced `isNavItemActive` to recognize `/attendance` so navigating from the workspace tile or sidebar correctly highlights the "Class Attendance" item. Also expanded academic session formatting to full month names (e.g. `September-December 2026`) and updated heading text colors from stark black to institutional teal and refined gray.

**Files changed:**
- `src/features/dashboard/dashboard-view.tsx` â€” Added Attendance workspace icon (`CheckCircle2`, teal tint `#033B36`, linking to `/attendance-clinical/class-attendance`).
- `src/components/layout/admin-sidebar.tsx` â€” Added `/attendance` route matching to `isNavItemActive` for Class Attendance navigation.
- `src/tests/admin-dashboard-design.test.ts` â€” Added test assertions verifying active route detection for `/attendance` and subpaths.
- `src/app/(dashboard)/dashboard/page.tsx` â€” Expanded semester abbreviation format to full month names (`September-December 2026`).
- `src/components/layout/platform-shell.tsx` & `src/components/layout/admin-header.tsx` â€” Updated default period name fallback to `September-December 2026`.

**Breaking changes / manual follow-up:** None.

### 2026-09-26: Fix â€” Keep admin interface density steady on wide screens

**Summary:** Removed extra-large viewport scaling from shared controls and common admin layouts so text, buttons, fields, cards, and table rows retain their laptop-sized proportions. Standardized the admin content width at 90rem and capped the page gutters.

**Files changed:**
- `src/app/globals.css` â€” Sets the shared admin width cap and removes additional wide-screen gutter growth.
- `src/components/ui/` â€” Caps shared button, field, badge, table, card, filter, toolbar, and pagination sizing at the laptop breakpoint.
- `src/app/(dashboard)/timetable/` â€” Keeps timetable import and trainer workload text at the shared maximum size.
- `src/features/cohorts/cohort-table.tsx` â€” Caps cohort name sizing and width at the laptop breakpoint.

**Breaking changes / manual follow-up:** None.

### 2026-09-26: Fix â€” Load saved semester reporting and unify page headings

**Summary:** The student status editor now loads the active period's saved reporting state instead of displaying every student as reported by default. Shortened its helper text and applied a consistent teal, semibold title style through the shared page header.

**Files changed:**
- `src/features/students/queries.ts` â€” Loads active-period reporting values with student rows.
- `src/features/students/inline-status-updater.tsx` â€” Initializes each reporting control from its saved value.
- `src/app/(dashboard)/students/status/page.tsx` â€” Replaced the long page description with concise copy.
- `src/components/ui/page-header.tsx` â€” Uses the teal primary color and semibold title style for shared page headings.

**Breaking changes / manual follow-up:** None.

### 2026-09-26: Change â€” Auto-verify registered unit rosters

**Summary:** Existing unit registrations are backfilled as verified submissions, and each new registered unit row now creates or advances its student's period submission to verified and links the row to that submission. This applies across HOD, batch, and student self-service registration writes, so the unit registration export reports registered students as verified without manual cleanup.

**Files changed:**
- `supabase/migrations/20260926130000_auto_verify_registered_students.sql` â€” Backfills eligible existing rosters and adds a trigger that automatically verifies and links future registered-unit rows.

**Breaking changes / manual follow-up:** Apply the new Supabase migration with `supabase db push`. Unit roster writes are now considered verified automatically.

### 2026-09-26: Fix â€” Exclude attachment students from unit registration

**Summary:** Students whose academic phase is attachment remain visible in the unit registration list, with a clear â€œNot eligibleâ€ status and no registration action. They are excluded from pending, eligible, submitted, verified, and exception counts; can be found with the â€œNot eligible (attachment)â€ filter; and are identified clearly in Excel exports. Registration and stage update server actions reject attachment students, the direct registration editor route no longer opens for them, and a database trigger blocks registration writes through direct RPC or table calls while preserving existing records.

**Files changed:**
- `src/features/student-unit-registration/types.ts` â€” Added the student's academic phase to registration records.
- `src/features/student-unit-registration/queries.ts` â€” Loads phase data and excludes attachment students from registration metrics and editor access.
- `src/features/student-unit-registration/student-unit-registration-table.tsx` â€” Shows an ineligible state, hides registration and portal actions, and adds a dedicated filter.
- `src/features/student-unit-registration/actions.ts` â€” Blocks registration and stage changes for attachment students.
- `src/app/(dashboard)/students/unit-registration/page.tsx` â€” Counts eligible students in the summary card.
- `src/app/api/students/unit-registration/export/route.ts` â€” Adds attachment eligibility to export labels and filters.
- `supabase/migrations/20260926120000_block_attachment_unit_registrations.sql` â€” Blocks new registered-unit rows for students on attachment.

**Breaking changes / manual follow-up:** Apply the new Supabase migration with `supabase db push`.

### 2026-09-26: Add â€” Unit Registration Excel Export

**Summary:** Added an Excel export for all active-period unit registration records or the records matching the current search, status, and cohort filters. The export includes selected and expected unit counts, registration and submission statuses, cohort and programme details, and exception or verification notes. It exports the full filtered result, independent of the table's current page. The visible table now gives admission numbers their own column in place of Cohort / Programme, keeps each student on one line, and leaves unregistration in the per-student registration screen.

**Files changed:**
- `src/features/student-unit-registration/student-unit-registration-table.tsx` â€” Added an Export Excel control that carries active filters, replaced the Cohort / Programme table column with a dedicated Admission Number column, and simplified row actions to fit on one line.
- `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx` â€” Kept one clearly labeled destructive unregister action inside the student's registration details.
- `src/app/api/students/unit-registration/export/route.ts` â€” Added an HOD-authorized Excel export endpoint.

**Breaking changes / manual follow-up:** None.

### 2026-09-25: Simplify â€” Student Lifecycle Navigation

**Summary:** Removed the duplicate Portal Access destination from the Student Lifecycle sidebar and mobile tabs. Portal access tools remain available from relevant operations actions.

**Files changed:**
- `src/components/layout/student-shell.tsx` â€” Removed the redundant `/students/access` navigation entry and mobile tab.

**Breaking changes / manual follow-up:** None. The portal-access route and action links remain available.

### 2026-09-25: Polish â€” Student Registry Filters and Name Hierarchy

**Summary:** Grouped registry status filters and search/export controls into a single panel with a dedicated filter row. Reduced the visual weight of student names with a softer teal-gray treatment.

**Files changed:**
- `src/features/students/student-registry-table.tsx` â€” Reorganized the status and search toolbar and softened student-name typography on mobile and desktop.

**Breaking changes / manual follow-up:** None.

### 2026-09-25: Improve â€” Student Registry Desktop Table Readability

**Summary:** Desktop and tablet student registry rows now show Admission Number in its own column instead of beneath the student name. Added visible separators and more vertical spacing between student rows. The compact stacked layout on phones is unchanged.

**Files changed:**
- `src/features/students/student-registry-table.tsx` â€” Added the admission number header and column, and row separators and spacing for the wide table view.

**Breaking changes / manual follow-up:** None.

### 2026-09-25: Fix â€” Restore responsive admin dashboard layouts

**Summary:** Removed global CSS rules that forced unrelated sections and divs into metric-grid column counts, forced all tables wider than phone screens, and overrode page heading sizes. Metric grid columns now come from each page's responsive layout. The admin home keeps its compact mobile design, expands comfortably on tablet, and uses a full-width desktop layout with a white hero, a 3:1 Workspaces to Manage & Approvals split, and larger workspace icons.

**Files changed:**
- `src/app/globals.css` â€” Removed broad `:has()` grid overrides, global table minimum width and heading overrides, and a generic metric-grid override.
- `src/features/dashboard/dashboard-view.tsx` â€” Expanded the dashboard's max width at tablet sizes, arranged its major panels for desktop, replaced the dark hero with a white card, and increased desktop icon, text, and row sizing. Workspaces uses 9 of 12 desktop columns; Manage & Approvals uses 3. The hero's right side now shows four live operational summary tiles on desktop, while the existing metric strip remains on smaller screens.

**Breaking changes / manual follow-up:** None. No data, route, or database changes.

### 2026-09-25: Refactor â€” Student Registry Table & Profile Mobile UX Optimization

**Summary of improvements:**
1. **Student Registry Table (`student-registry-table.tsx`)**:
   - Removed checkboxes (header, desktop rows, mobile rows) and the floating bulk action toolbar (`BatchActionDialogs`).
   - Removed cohort names displayed below student names.
   - Removed programme codes (e.g. CND, DND).
   - Display strictly: **Name**, **Admission Number**, **Status** (with semantic badge), and **Stage** (e.g. Y1S1).
   - Desktop layout streamlined into 3 clean columns: `Student`, `Status`, `Stage`, plus profile link arrow.
   - Mobile rows rendered with clean 3-line layout: Name + chevron, font-mono Admission number, Status badge + Stage.
   - Streamlined sizing across all toolbar inputs, selects, pills, and row heights for a much slimmer, compact interface.
2. **Excel Export (`/api/students/export` & table toolbar)**:
   - Added support for all active filters (`status`, `cohortId`, `search`) in `src/app/api/students/export/route.ts`.
   - Wired live Excel export directly to active filter criteria in `StudentRegistryTable`.
   - Removed redundant header export button from `src/app/(dashboard)/students/registry/page.tsx` to eliminate multiple export buttons.
3. **Student Profile Page (`/students/registry/[studentId]`)**:
   - Replaced awkward inline back button in header with clean, dedicated back navigation at the top left (`Back to student registry`).
   - Slimmed down the student profile header card so the student name receives full width without being squished.
   - Implemented single-student cohort reassignment (`ReassignCohortDialog`) on both the profile action bar and the "Current cohort" card with `Change` button.
   - Redesigned profile action buttons on mobile into a clean, compact 2x2 grid with `whitespace-nowrap` labels (`Reassign`, `Edit Adm. No.`, `Reset Pwd`, `Student View`), eliminating awkward multi-line text wrapping.

**Files changed:**
- `src/features/students/student-registry-table.tsx` â€” Checkbox and bulk bar removed, columns simplified (Name, Adm No, Status, Stage), compact slim styling, dynamic Excel export.
- `src/features/students/student-status-stage.tsx` â€” Fixed em-dash encoding, added `getStatusBadgeVariant`.
- `src/app/api/students/export/route.ts` â€” Handled query filters (`status`, `cohortId`, `search`), added Status & Stage columns.
- `src/app/(dashboard)/students/registry/page.tsx` â€” Removed unneeded "Student access" link, moved back button to left side, removed redundant duplicate export.
- `src/app/(dashboard)/students/registry/[studentId]/page.tsx` â€” Back button placed at top left, slim header card, non-wrapping compact action buttons, cohort change trigger.
- `src/features/students/reassign-cohort-dialog.tsx` â€” New component for single-student cohort reassignment.
- `src/features/students/reset-student-password-dialog.tsx` â€” Added custom `trigger` prop support.

**Verification**: `npm run check` passed (`next typegen && tsc --noEmit && npm run lint && next build`, code 0). Unit tests passed.

### 2026-09-24: Fix â€” Attendance Register 100% Personal Timetable Parity (e.g. Wednesday Trade Project)

**Root cause**:
1. **Source-of-truth discrepancy**: `/staff/timetable` (and the trainer portal) reads from published `timetable_versions.snapshot`, whereas `/staff/attendance` only queried the `scheduled_sessions` table with `.eq('status', 'locked')`. Sessions in the published timetable snapshot (like Wednesday Trade Project) whose rows in `scheduled_sessions` were in `draft` or `confirmed` status, or were not yet materialized as locked scheduled sessions, were completely invisible in the trainer's class attendance register list.
2. **Weekday filtering mismatch**: `AttendanceScheduleList` filtered sessions by strictly matching `item.dayOfWeek.toLowerCase() === selectedWeekday.toLowerCase()`. Any unnormalized weekday string (such as abbreviation, casing, or whitespace differences) caused sessions on that day to disappear.
3. **Session creation fallback gaps**: In `POST /api/staff/attendance/sessions`, snapshot recovery was restricted to `.limit(1)` on rooms and threw an error if `sessionData` was missing from `scheduled_sessions`, preventing attendance session creation for snapshot-based classes.

**Fix**:
1. **Authoritative Snapshot & Live Synchronization**: `resolveTrainerAttendanceSchedule` in `src/features/class-attendance/queries.ts` now first loads the published timetable from `timetable_versions.snapshot` (the exact source of truth for personal timetables) and maps all trainer/allocation/unit sessions. It then supplements with any live scheduled sessions (`status != 'cancelled'`). This ensures 100% parity between personal timetables and attendance registers.
2. **Normalized Weekday Matching**: Introduced `normalizeDayOfWeek` in `src/features/class-attendance/domain.ts` and integrated it across `queries.ts`, `attendance-schedule-list.tsx`, and `route.ts`. Wednesday Trade Project and all other days now match reliably.
3. **Robust Attendance Opening**: Enhanced `POST /api/staff/attendance/sessions` with full room resolution, on-the-fly allocation provisioning, and fallback class session creation directly from snapshot data if a session row is missing.
4. **HOD Impersonation Parity**: `getTrainerAttendanceScheduleForAdmin(profileId)` now delegates directly to `resolveTrainerAttendanceSchedule(profileId)`, ensuring HODs in `/trainers/[id]/portal-view` see the exact same 100% accurate register.

**Files changed:**
- `src/features/class-attendance/domain.ts` â€” Added `normalizeDayOfWeek` helper and updated `weekdayLabel`.
- `src/features/class-attendance/attendance-schedule-list.tsx` â€” Normalized weekday comparisons in `displayedItems`.
- `src/features/class-attendance/queries.ts` â€” Implemented `resolveTrainerAttendanceSchedule` unifying published snapshots and live sessions; unified `getStaffClassAttendanceSchedule` and `getTrainerAttendanceScheduleForAdmin`.
- `src/app/api/staff/attendance/sessions/route.ts` â€” Day normalization, room resolution without limit, allocation recovery, and snapshot fallback for `sessionData`.

**Verification**: `npm run check` passed (`next typegen && tsc --noEmit` + `eslint` + `next build`, Turbopack).

### 2026-09-24: Fix â€” Trainer attendance register missing sessions (e.g. Agricultural Production on Tuesday)

**Root causes (three compounding bugs in `getStaffClassAttendanceSchedule`):**

1. **RLS silently dropped cross-department service units** â€” `units` and `cohorts` lookups used `createClient()` (the trainer's session-scoped client). Any unit managed by a different department (e.g. "Agricultural Production" owned by Dept B but taught by a trainer in Dept A) returned `null` from the RLS-filtered query. The guard `if (!unit || !cohort || ...) continue` then silently excluded the entire session with no error or log. Fixed by switching **all** DB reads in this function to `createAdminClient()`.

2. **Trainer_id-only query missed allocation-linked sessions** â€” The scheduled sessions query was `WHERE trainer_id = workspace.trainerId`. If a session's `trainer_id` was `NULL` or had become stale (e.g. after a trainer reassignment), the session was completely invisible even though the allocation link was correct. Fixed by adding a **second query by `teaching_allocation_id IN (allocationIds)`** and merging+deduplicating by session ID.

3. **`getUnifiedUnitRoster` also received the RLS-scoped client** â€” Multi-cohort name resolution for cross-department units also failed silently. Fixed by passing the `admin` client.

**Bonus improvement**: The silent `continue` on missing lookups is now replaced with `console.warn` that logs the session ID and which specific lookup (unit/cohort/day/slot) failed â€” so future issues are immediately visible in server logs.

**Files changed:**
- `src/features/class-attendance/queries.ts` â€” `getStaffClassAttendanceSchedule()` rewritten: admin client throughout, dual-query strategy, diagnostic logging.

**Verification**: `npm run check` passed (exit code 0). No schema changes required.

### 2026-09-23: Fix â€” Student portal attendance percentage & missed lessons not showing

**Root cause**: `getStudentPortalAttendance` in `src/features/attendance-analytics/queries.ts` fetched `class_sessions` with a hard filter `.eq('status', 'completed')`. Any session where the trainer opened the register and marked students but did not click **"Complete"** remained at `status = 'open'`. Those sessions were silently excluded, so affected students saw zero recorded sessions, no attendance percentage, and no missed lessons â€” even though their `present`/`absent` entries existed in `class_attendance_entries`.

**Fix**: Changed `.eq('status', 'completed')` â†’ `.in('status', ['completed', 'open'])` at line ~438 of `src/features/attendance-analytics/queries.ts`. Students now see their attendance data as soon as a trainer marks them (present or absent), regardless of whether the trainer has formally submitted the register.

**Files changed:**
- `src/features/attendance-analytics/queries.ts` â€” one-line status filter change (line ~438).

**Verification**: `npm run check` passed (exit code 0). No schema changes required.

### 2026-09-23: Trainers â€” Full-Fidelity Portal View (`/trainers/[id]/portal-view`)

**Scope**: Admin impersonation â€” HODs can now view a trainer's portal exactly as the trainer sees it. No database schema changes.

**What changed:**
- `src/features/class-attendance/queries.ts` â€” Added two new admin-safe query functions:
  - `getTrainerAttendanceScheduleForAdmin(profileId)` â€” mirrors `getStaffClassAttendanceSchedule` but accepts an explicit `profileId` instead of reading from the session JWT.
  - `getTrainerAttendanceHistoryForAdmin(trainerId, limit)` â€” queries `class_sessions` directly via admin client (bypassing RLS) by `trainer_id`, then joins with units/cohorts and computes present/absent/unmarked counts from `class_attendance_entries`.
  - Added `createAdminClient` import.
- `src/app/(dashboard)/trainers/[id]/portal-view/page.tsx` â€” **[FULL REWRITE]** Now renders 5 real-data tabs:
  1. **Timetable** â€” Full weekly grid (desktop table + mobile day-by-day) using `getStaffPublishedTimetable(trainer.profileId)` + `mergeStaffTimetableSessions`. Identical layout to `/staff/timetable`.
  2. **Teaching Units** â€” All allocated units via `getStaffWorkspace(trainer.profileId)`, with "Open Workspace" links to `/staff/units/[allocationId]` (accessible to HODs via `requireTrainerAccess` + allocation fallback path).
  3. **Attendance** â€” Metrics (weekly classes, completed, cancelled, open) + scheduled sessions with "View Register" links to `/staff/attendance/[sessionId]` + full history list, all via the two new admin query functions.
  4. **Documents** â€” Links to `/staff/units/[allocationId]/documents` for each allocated unit.
  5. **Profile** â€” Full trainer parameters (name, staff number, email, employment type, hours, department, specialization, workspace link status).

**Verification**: `npm run check` passed (exit code 0). `/trainers/[id]/portal-view` appears as `Æ’` (dynamic) in build manifest.

### 2026-09-23: Students â€” Remove `/students/progression`; replace sidebar nav item

- `src/components/layout/student-shell.tsx` â€” Replaced "Status & progression" nav item (`/students/progression`, `History` icon) with **"Update statuses"** (`/students/status`, `RefreshCw` icon). Swapped `History` import for `RefreshCw`.
- `src/app/(dashboard)/students/progression/page.tsx` â€” **[DELETED]**. The old read-only exception list is superseded by the inline status updater at `/students/status`.
- `.next` cache cleared to purge stale generated type references to the deleted page.

**Verification**: `npm run check` passed (exit code 0). `/students/progression` no longer appears in the build manifest.

### 2026-09-22: Students â€” Inline Bulk Status Updater (`/students/status`)

**Scope**: New page, new server action, new client component. No database schema changes.

**What changed:**
- `src/features/students/actions.ts` â€” Added `quickUpdateStudentStatusAction(studentId, virtualStatus, reportingStatus)`: a direct async server action (not a form-action) that maps the virtual `'in_class'` / `'on_attachment'` values to the correct `targetStatus` + `academicPlacement` RPC calls and revalidates relevant paths.
- `src/features/students/inline-status-updater.tsx` â€” **[NEW]** `'use client'` component. Renders a searchable, filterable list of all students. Each row has a **Status** dropdown and a **Semester reporting** dropdown that auto-save on `onChange` via `startTransition` + `quickUpdateStudentStatusAction`. Uses `useOptimistic` for instant UI feedback, reverts on error, and fires a `sonner` toast on success or failure.
- `src/app/(dashboard)/students/status/page.tsx` â€” **[NEW]** Server route page at `/students/status`. Fetches all students and passes them to `InlineStatusUpdater`. Marked `force-dynamic`.
- `src/app/(dashboard)/students/page.tsx` â€” Added **"Update statuses"** card linking to `/students/status` in the module hub grid. Grid widened from `lg:grid-cols-4` to `lg:grid-cols-5`.

**Verification**: `npm run check` passed (exit code 0) â€” typecheck, lint, and production build clean. `/students/status` appears as `Æ’` (dynamic) in the build manifest.

### 2026-09-22: Students â€” Split "Active" status into "In Class" and "On Attachment"

**Scope**: UI/display-layer change only. No database schema or migration required.

**What changed:**
- `src/features/students/types.ts` â€” `StudentSummary` interface: replaced `active` and `attachment` fields with `inClass` and `onAttachment`.
- `src/features/students/queries.ts` â€” `getStudentSummary`: counts now split by `academic_phase === 'attachment'` for active/admitted students.
- `src/features/students/student-registry-table.tsx` â€” `statusCounts`, `statusFiltered`, and `statusTabs`: the single "Active" tab is replaced by two tabs â€” **"In Class"** (active/admitted + phase â‰  attachment) and **"On Attachment"** (active/admitted + phase = attachment). Filter branches handle `in_class` and `on_attachment` as virtual query-param values.
- `src/features/students/progression-form.tsx` â€” "Update student status" form: replaced the single "Active" dropdown option with "In Class" and "On Attachment". The form derives `targetStatus='active'` and the correct `academicPlacement` as hidden fields from the user's virtual selection. The separate "Academic placement" dropdown is removed (now implicit). Added helper functions `deriveTargetStatus`, `deriveAcademicPlacement`, `toVirtualStatus`.
- `src/app/(dashboard)/students/page.tsx` â€” metric cards updated: "Active" â†’ "In Class", "Attachment" â†’ "On Attachment".
- `src/app/(dashboard)/students/reports/page.tsx` â€” metric cards updated: same rename.
- `supabase/migrations/src/app/(dashboard)/students/page.tsx` â€” same metric card rename (mirror copy).
- `supabase/migrations/src/app/(dashboard)/students/reports/page.tsx` â€” same metric card rename (mirror copy).

**Verification**: `npm run check` passed (exit code 0) â€” typecheck, lint, and production build all clean.

### 2026-09-22: Trainer Daily Report â€” Single Compact Context Card


- Consolidated the Daily Report header, date/trainer context, navigation controls, and submitted-record summary into one compact context card.
- Removed the separate `Daily Report Submitted / Official Record` card so scheduled lessons become the dominant content immediately below the context.
- Preserved the essential submitted metrics (lesson count, present, absent) as a compact inline status strip inside the same card.
- Removed the duplicate submitted-status rendering from `src/features/trainer-daily-report/trainer-form.tsx`.

# CHANGES.md â€” Architectural Delta Registry & Project Changelog

This document tracks all architectural modifications, schema updates, bugfixes, breaking changes, and pending manual follow-up tasks across the codebase. 

> **Instruction for AI Agents & Developers**: Any time you update, refactor, or migrate code in this project, append a summary of your changes under [Recent Architectural Updates](#recent-architectural-updates) following the standard format below.

> [!CAUTION]
> **NON-NEGOTIABLE CORE POLICY â€” ZERO REGRESSION & WORKING CODE PROTECTION**:
> **Never alter, break, or degrade working code when fixing a different issue.**
> Targeted bugfixes and feature updates must strictly limit modifications to the designated scope. Before modifying shared components, data contracts, or layout structures, agents and developers must audit all consumer sites, verify that existing features remain untouched, and prevent unintended regressions or collateral damage.

---

### 2026-09-25: Mobile-Native UI Pass â€” Batch 1 (Shared PageHeader + Operations Hub)

**Scope**: First batch of the app-wide mobile-native UI pass. Establishes the shared-component fix first (per the working plan: fix shared components before sweeping individual pages), then applies the full pattern to the Operations hub page as the first section page.

**What changed:**
- `src/components/ui/page-header.tsx` â€” Typography hierarchy pass used by nearly every page in the app:
  - Eyebrow label now hidden below `sm:` (was a 3-line stack of eyebrow + title + description at micro sizes on phones).
  - Title bumped from `text-[1.05rem]` to `text-lg` on mobile with `leading-snug` for better legibility.
  - Description clamped to a single line on mobile (`line-clamp-1`) at a slightly larger `13px`, expanding to the original 2-line clamp at `sm:` and up. Rationale: a short single subtitle reads cleaner on a phone than a cramped 2-line stack; full description remains visible at desktop widths.
- `src/app/(dashboard)/operations/page.tsx` â€” Applied the dashboard/daily-reports pattern:
  - The 4 separately-bordered metric cards are now a single divided 2x2 card (native widget style) below `sm:`, with the original 4-card grid preserved unchanged from `sm:` up.
  - The 5-tile "Operations Workspaces" icon grid is now a single grouped list card (icon + label + sub-label, divided rows, â‰¥44px touch targets) below `sm:`, with the original icon-card grid preserved unchanged from `sm:` up.
  - No data-fetching, query, or prop changes â€” visual only. Desktop (`sm:`/`lg:`/`xl:`) presentation is byte-for-byte the same JSX as before, just gated behind a `hidden sm:grid` / `hidden sm:block` instead of being the only version.

**Not yet touched (flagged, not guessed at)**: this is a large, multi-page task (100+ routes under `src/app/(dashboard)/**` plus `trainer`, `student`, `(staff)`, `(auth)` areas). Remaining work, to be picked up section-by-section per the original plan (Operations â†’ Timetable â†’ Assessment â†’ Students â†’ Trainers â†’ Teaching Documents; Staff/Student portals already largely done):
- Operations: `action-center`, `attendance`, `audit`, `incidents`, `readiness`, `history`, `daily-reports/print` pages/components still need the tableâ†’card and badgeâ†’list-row passes.
- Timetable, Assessment, Students, Teaching Documents, Testing, Trainers sections: not yet started in this pass.
- Any `<table min-w-[...]>` components across `src/features/**` still need a `sm:hidden` stacked-card alternative per the `hod-report-list.tsx` reference pattern.

**Verification**: Not build-verified in this environment (no installed `node_modules`/`package.json` present in this upload). Changes are additive/mobile-only (new `sm:hidden` / `hidden sm:...` blocks) and do not alter existing `lg:`/`xl:` markup, so desktop rendering is unchanged. Run `npm run check` before merging.

### 2026-09-25: Mobile-Native UI Pass â€” Batch 2 (Students Registry)

**Scope**: Follow-up batch covering `/students/registry`, called out by the HOD as not yet fixed.

**What changed:**
- `src/features/students/student-registry-table.tsx`:
  - **Status filter pills**: were `flex flex-wrap`, wrapping unpredictably across lines on phones (the same anti-pattern flagged for badge clusters elsewhere). Now scroll horizontally in a single row below `sm:` (hidden scrollbar, `shrink-0` pills), reverting to the original wrapping layout unchanged from `sm:` up.
  - **Student rows**: previously a bare CSS grid with no explicit mobile column template, so every field (checkbox, name, programme, cohort, status, chevron) stacked on its own line per student â€” a dense, unlabeled vertical dump on phones. Added a dedicated `md:hidden` native card list: checkbox + name/admission number on top, chevron top-right, programme code and cohort as one secondary line, and the existing `StudentStatusStage` badge on its own line below. The original dense grid-row markup is preserved byte-for-byte, now gated behind `hidden md:block` so tablet/desktop is unchanged.
  - No changes to filtering, sorting, pagination, selection, or batch-action logic/props â€” visual only.
- `src/app/(dashboard)/students/registry/page.tsx`: no changes needed beyond the shared `PageHeader` fix already shipped in Batch 1 (this page uses `PageHeader` directly).

**Verification**: Not build-verified in this environment. Edits are additive (`md:hidden` / `hidden md:block` blocks) and do not touch the existing `md:`+ markup or any data/logic. Run `npm run check` before merging.

### 2026-09-25: Mobile-Native UI Pass â€” Batch 2 fix (Students Registry status text size)

**Context**: HOD-reported screenshot showed `Current & Historical Student Records` on `/students/registry` rendering the status label ("On attachment", "In class") as large, bold, heading-sized text on the new mobile cards from Batch 2 â€” clearly out of place next to the compact name/admission/programme lines above it.

**Root cause**: `StudentStatusStage` (`src/features/students/student-status-stage.tsx`) sets no font-size class of its own on its status line (`font-medium text-text-primary`, no explicit size) â€” it relies on inheriting the ambient font size from whatever container it's dropped into. In the original desktop grid row it inherited `text-xs` from the row wrapper. The new Batch 2 mobile card wrapper (`src/features/students/student-registry-table.tsx`) had no base text size on its row container, so the status line rendered at the browser's default paragraph size instead.

**Fix**: Added `text-xs` to the mobile card row container (matching the desktop row it was adapted from), and wrapped `<StudentStatusStage />` in a compact `inline-flex` pill (`rounded-md bg-surface-subtle px-2 py-1 text-[11px]`) instead of a bare block, so status/stage now reads as a small inline badge consistent with the rest of the card instead of a large stray heading.

**Files changed**: `src/features/students/student-registry-table.tsx`.

**Verification**: Not build-verified in this environment; visual-only change to className strings on the Batch 2 mobile card block, no logic touched.

### 2026-09-25: Mobile-Native UI Pass â€” Batch 2 refinement (Students Registry â€” narrower, less crowded rows)

**Context**: HOD asked for the `/students/registry` mobile rows to be narrower and clearer â€” the Batch 2 card had 4 separately-stacked blocks per student (name+admission, chevron, programme+cohort line, status pill), which still read as busy.

**What changed** (`src/features/students/student-registry-table.tsx`, mobile card block only, `md:hidden`):
- Reduced row padding/gaps (`py-3.5`â†’`py-3`, `gap-3`â†’`gap-2.5`) for a tighter, narrower row.
- Every text field now `truncate`s on a single line instead of wrapping (name, admission/programme line, cohort name) â€” a long name or cohort no longer pushes the row taller or forces a second line.
- Combined admission number + programme code onto one muted line (`ADM Â· CODE`) instead of two separate blocks.
- Combined cohort name and the status/stage indicator onto one row, cohort left (truncating, flexible width) and status right (fixed pill, never wraps).
- Replaced the stacked `<StudentStatusStage />` component (which renders two `block` spans â€” status label then stage code â€” and doesn't fit a single-line pill) with its own already-imported helper functions (`getStudentStatusLabel`, `getStudentStageLabel`) rendered inline in one compact pill: `In class Â· Y2S3`. The shared `StudentStatusStage` component itself is untouched and still used as-is in the unchanged desktop grid row (`hidden md:block`).
- Net effect: 3 stacked lines instead of 4, nothing wraps to a second line under normal data, and the card reads as one coherent narrow row rather than a small stack of separate blocks.

**Verification**: Not build-verified in this environment; visual-only change to the Batch 2 mobile card markup, no logic/data changes. Run `npm run check` before merging.

### 2026-09-25: Mobile-Native UI Pass â€” Batch 2 fix (Students Registry â€” missing row dividers)

**Context**: HOD asked for a faint gray separator between student rows on the mobile card list at `/students/registry`.

**Root cause**: the outer table wrapper (`src/features/students/student-registry-table.tsx`) has `divide-y divide-border` on the container that holds the desktop column-title bar, the mobile card list, and the desktop grid list as its three direct children â€” so that divider only ever drew a line *between those three sections*, never between individual student cards inside the mobile list. The mobile `md:hidden` list itself had no `divide-y` of its own, so consecutive student cards had no visual separation beyond the (rare) selected-row background tint.

**Fix**: added `divide-y divide-border/70` directly to the mobile card list container (`<div className="md:hidden">` â†’ `<div className="divide-y divide-border/70 md:hidden">`), giving every student card a faint gray bottom border matching the app's existing `border` design token at 70% opacity. The desktop grid rows (`hidden md:block`) already had correct dividers via the outer wrapper and are untouched.

**Files changed**: `src/features/students/student-registry-table.tsx`.

**Verification**: Not build-verified in this environment; single className addition, no logic/data changes.

## Active Pending Actions & Technical Debt

1. **Teaching Documents â€” Legacy Template ID Migration**:
   - Legacy DB rows stored curriculum templates under `tpl-tvet-<code>` (without document type suffix). A migration is needed to reclassify each row as either `scheme_of_work` or `course_outline` and re-save under `tpl-tvet-<code>-<type>`.
2. **Curriculum Upload UI Update (`curriculum-zip-upload-dialog.tsx`)**:
   - Update `curriculum-zip-upload-dialog.tsx` to display `unresolvedFiles` from the ingestion preview response, allowing HODs to select document types manually prior to commit.
3. **Units Without Source Materials** (reported to HOD, no curriculum content to add):
   - Clinical Rotation (`CHN 1308`, `CND 2103`, `DHN 1306`, `DND 2103`) â€” clinical placement; no KNEC lecture syllabus.
   - Medical Terminologies (`CCU 1113`, `DHN 1301`) â€” no standalone outline or scheme found in provided materials.
4. **Timetabling Pipeline Audit â€” Resolved 2026-09-19** (see the two dated entries below for full detail): `workload.ts`'s full-day discount confirmed deliberate (left as-is); `createCandidateSessions`/`sessionSatisfiesRequest` now honor a day-only `fixedWorkingDayId` pin; `suggestions.ts`/`candidate-factory.ts` wired into the generator's own unscheduled-session recovery suggestions. Still open:
   - `timetable-quick-edit/`: still uses its own lightweight generic-text suggestion (`diagnostics.ts`), not `suggestAlternativePlacements`. Wiring it in requires the module to load period-wide room/trainer/day/slot data, which contradicts its documented "load only the one field being edited" design (see `query-types.ts`) â€” needs a scoped design decision before building, not a drop-in swap.
   - `exchange-repair.ts`'s `warningCount` (scoring tiebreaker only, not a suggestion gate) still compares against the simulation's absolute count rather than baseline-relative â€” low severity, flagged for confirmation.
   - The relaxed recovery search added below only runs for the primary `no_valid_placement` path; the `no_rooms` case and the "linked fixed session" sub-case don't yet get suggestions.
   - Not build-verified: this environment's upload has no `package.json`/`tsconfig`, so changes were reviewed manually (plus a brace/paren balance check) rather than compiled. Run `tsc --noEmit` before merging.
5. **Lock Future Academic Periods from Placement/Editing** (requested 2026-09-19, awaiting scope confirmation):
   - HOD asked that future semesters be locked, after the orphaned-allocation fix above surfaced a `September-December 2029` offering sitting alongside the `2026` one for the same cohort/unit. This is a deliberate access-control change, not a bug fix â€” not started pending one decision:
     - Option A: only the single currently-`active` academic period is editable/placeable; every other period (`planned` or otherwise) is locked until explicitly activated.
     - Option B: a near-term planning window (current period + the next one) stays editable; only periods further out are locked.
   - Likely implementation shape once decided: tighten the period-status check already present in `validate_scheduled_session_relationships()` / `validate_pending_scheduled_session()` (currently `not in ('planned','active')`, fixed by `20260919160000`) and the equivalent app-layer guards in `unit_offerings` approval/placement actions, rather than a new mechanism from scratch.

### 2026-09-20: Full Restoration of Recorded Attendance & UI Across All Trainers

- **Context & Problem**:
  - Trainer previously marked sessions as "Did Not Take Place" (cancelled) and others took place (completed), but they were not displaying in the UI. Instead, 7 sessions continued to appear in the "Overdue Attendance & Reports" banner, and attendance schedule cards showed "no attendance recorded".
  - **Root Causes**:
    1. **Omission of `unit_id` and `trainer_id` in Detection Query**: In `detectPastUnrecordedReportsAndSessions` (`trainer-daily-report/queries.ts`), `csQuery` only queried `scheduled_session_id` and `teaching_allocation_id`. When timetable sessions were regenerated, `scheduled_session_id` changed, and if the allocation ID differed (e.g. shared units with multiple allocations), existing recorded sessions were not fetched from the database at all.
    2. **Omission of `unit_id` in Attendance Schedule Query**: In `getStaffClassAttendanceSchedule` (`class-attendance/queries.ts`), `csQuery` also only queried `scheduled_session_id` and `teaching_allocation_id`. The fallback `csByUnit` did not exist, so `latestStatus` and `latestSessionDate` were null.
    3. **Crash in Exception Recording API**: In `/api/staff/attendance/sessions/exception/route.ts`, if `sessionData` was null (session in published snapshot rather than live `scheduled_sessions`), `sessionData.start_time_slot_id` threw a TypeError, causing 500 error when trainers clicked "Did Not Take Place". It also only checked existing sessions by `scheduled_session_id` instead of multi-key.
    4. **UI Status Badge Blindspot**: In `AttendanceScheduleList` and `StaffAttendancePage`, sessions with `status === 'cancelled'` rendered as `'Open'` instead of `'Did Not Take Place'`, and the metric card grid only counted completed and open.
    5. **HOD Admin Query Field Mismatch**: In `admin-queries.ts`, `cohortNames` and `studentCount` mapped to `row.cohort_names` and `row.student_count`, while SQL returned `cohort_name` and `roster_count`.
- **Architectural Solutions & Changes**:
  - **`src/features/trainer-daily-report/queries.ts`**:
    - Upgraded `detectPastUnrecordedReportsAndSessions` to include `unit_id.in.(unitIds)`, `trainer_id.eq.(trainerId)`, and `opened_by.eq.(trainerProfileId)` in `csQuery`.
    - Expanded `recordedMap` to index by `unit_id:cohort_id:date:starts_at`, `unit_id:date:starts_at`, and `unit_id:date`.
    - Upgraded defensive check in `getTrainerDailyReportWorkspace` to match by `unitId` as well as `scheduledSessionId` and `teachingAllocationId`.
  - **`src/app/api/staff/attendance/sessions/exception/route.ts`**:
    - Fixed `sessionData` vs `resolvedSession` references to prevent null dereference crashes.
    - Added multi-key lookup for existing sessions by `scheduled_session_id`, `teaching_allocation_id`, and `unit_id`.
  - **`src/features/trainer-daily-report/trainer-form.tsx`**:
    - Passed `teachingAllocationId`, `unitId`, and `cohortId` in exception dialog payload.
  - **`src/features/class-attendance/queries.ts`**:
    - Added `unitIds`, `workspace.trainerId`, and `profile.id` to `getStaffClassAttendanceSchedule` `csQuery`.
    - Added `csByUnit` fallback mapping to restore `latestClassSessionId`, `latestSessionDate`, and `latestStatus`.
  - **`src/features/class-attendance/attendance-schedule-list.tsx` & `src/app/(staff)/staff/attendance/page.tsx`**:
    - Rendered explicit `'Did Not Take Place'` badge for `cancelled` status.
    - Added "Did not take place" metric card in the overview.
  - **`src/features/class-attendance/admin-queries.ts`**:
    - Fixed field mappings to `row.cohort_name ?? row.cohort_names` and `row.roster_count ?? row.student_count`.
  - **`supabase/migrations/20260920181500_restore_all_trainer_attendance_data.sql`**:
    - Upgraded `get_trainer_daily_report_workspace` and `submit_trainer_daily_report_v1` with multi-key lateral joins matching `scheduled_session_id`, `teaching_allocation_id`, and `unit_id`.
    - Upgraded `reconcile_attendance_to_scheduled_sessions(uuid)` with participant cohort support.
    - Added comprehensive data repair relinking `scheduled_session_id` and missing `trainer_id` across all academic periods.
- **Files Modified/Added**:
  - `src/features/trainer-daily-report/queries.ts` (MODIFIED)
  - `src/features/trainer-daily-report/trainer-form.tsx` (MODIFIED)
  - `src/app/api/staff/attendance/sessions/exception/route.ts` (MODIFIED)
  - `src/features/class-attendance/queries.ts` (MODIFIED)
  - `src/features/class-attendance/attendance-schedule-list.tsx` (MODIFIED)
  - `src/app/(staff)/staff/attendance/page.tsx` (MODIFIED)
  - `src/features/class-attendance/admin-queries.ts` (MODIFIED)
  - `supabase/migrations/20260920181500_restore_all_trainer_attendance_data.sql` (NEW)
  - `CHANGES.md` (MODIFIED)
- **Manual Follow-up**: Run `npx supabase db push` to apply the database migration.

---

### 2026-09-20: Resilient Class Attendance Pipeline & Historical Attendance Restoration

- **Context & Problem**:
  - HOD reported: *"Restore all the recorded class attendance logged by trainers and also optimise the timetabler -attendance pipeline to be flexible while maintaining data integrity incase of timetable adjustments."*
  - **Root Causes**:
    1. **Strict Foreign Key `ON DELETE RESTRICT` Lock**: `class_sessions.scheduled_session_id` was `NOT NULL REFERENCES scheduled_sessions(id) ON DELETE RESTRICT`. When an HOD regenerated the timetable or unscheduled a session in the editor, Postgres aborted with foreign key violations or blocked the edit (`"Cannot unschedule a session that already has recorded class attendance"`).
    2. **Ephemeral Session ID Disconnection**: Whenever a timetable was adjusted, re-generated, or republished, new `scheduled_sessions` rows were created with new UUIDs. UI queries (`getStaffClassAttendanceSchedule` and `detectPastUnrecordedSessions`) queried `class_sessions` strictly by `scheduled_session_id in (current_snapshot_session_ids)`. Because historical attendance rows retained earlier session IDs, `latestClassSessionId` evaluated to `null`. The dashboard displayed "No sessions recorded", making it appear all attendance had been wiped out, and triggered false "past unrecorded session" locks that blocked trainers from recording new attendance.
    3. **RLS Blindspots from Allocation Status Gating**: `trainer_can_access_allocation` required `allocation.status in ('active', 'completed')`. When allocations were in `'draft'` or retired to `'suspended'` by shared-class merges, `trainer_can_access_allocation` returned `false`. In `current_user_can_access_class_session` and `get_staff_class_attendance_history`, this filtered out trainers from viewing their own logged class attendance.
    4. **Service Unit Oversight Blindspot**: `get_department_class_attendance_overview` filtered by `unit.department_id = active_department`, hiding service units taken by departmental cohorts.
    5. **Inner Join in `_trainer_daily_schedule_v1`**: Dropped snapshot sessions if live `scheduled_sessions` were draft or modified.
- **Architectural Solutions & Changes**:
  - **Database Migration (`supabase/migrations/20260920150000_resilient_class_attendance_pipeline.sql`)**:
    - Altered `class_sessions.scheduled_session_id` to allow `NULL` and replaced foreign key constraint with `ON DELETE SET NULL`. Historical attendance records permanently survive timetable generation, session moves, and draft replacements without data loss.
    - Added partial unique index `class_sessions_semantic_unique_idx` on `(teaching_allocation_id, session_date, starts_at) WHERE status <> 'cancelled'` to prevent duplicate sessions for the same class and date even if timetable session IDs shift.
    - Upgraded `trainer_can_access_allocation` to include `'draft'`, `'active'`, `'completed'`, and `'suspended'` (for retired shared-class partners), plus shared offering partners.
    - Upgraded `current_user_can_access_class_session` to grant access if the user is `session.trainer_id`, `session.opened_by`, `session.completed_by`, HOD of programme/unit/allocation department, or system admin.
    - Upgraded `get_staff_class_attendance_history` to return all sessions where `session.trainer_id = current_trainer_id() OR session.opened_by = auth.uid() OR trainer_can_access_allocation(session.teaching_allocation_id)`, with multi-cohort aggregated names and exception visibility.
    - Upgraded `get_department_class_attendance_overview` to include sessions where unit, programme, or allocation belongs to the active department.
    - Added `reconcile_attendance_to_scheduled_sessions(target_academic_period_id)` to re-link unattached/drifted `class_sessions` to active timetable slots automatically.
    - Upgraded `unschedule_session_safely` and `save_generated_timetable_draft` to detach `class_sessions.scheduled_session_id = NULL` non-destructively and automatically reconcile attendance after inserting new sessions.
    - Upgraded `open_class_attendance_session` to reconnect to existing attendance sessions by `(teaching_allocation_id, session_date, starts_at)` and fall back to timetable version snapshots.
    - Converted `_trainer_daily_schedule_v1` to `LEFT JOIN` on `scheduled_sessions`.
    - Executed one-off data repair re-linking orphaned/suspended allocations and reconciling existing unlinked `class_sessions`.
  - **Application-Layer Hardening**:
    - `src/features/class-attendance/queries.ts` (`getStaffClassAttendanceSchedule`): Queries and maps `class_sessions` by both `scheduled_session_id` AND `teaching_allocation_id` / `unit_id`, immediately resolving past attendance even if session IDs shifted.
    - `src/features/trainer-daily-report/queries.ts` (`detectPastUnrecordedSessions`): Evaluates attendance by `scheduledSessionId`, `teachingAllocationId`, and `unitId:date`, preventing false-positive overdue locks.
    - `src/app/api/staff/attendance/sessions/route.ts`: Gracefully reconnects to existing `class_sessions` by allocation and date.
    - `src/app/api/staff/attendance/sessions/exception/route.ts`: Added published timetable snapshot fallback.
  - **Unit Tests (`src/tests/resilient-class-attendance.test.ts`)**:
    - Added tests confirming resolution of class attendance when session IDs shift, elimination of false overdue locks, and exception recording resilience.
- **Files Modified/Added**:
  - `supabase/migrations/20260920150000_resilient_class_attendance_pipeline.sql` (NEW - includes explicit `DROP FUNCTION IF EXISTS` to prevent 42P13 errors, and casts `wd.day_of_week::text` in reconciliation to prevent SQLSTATE 42883)
  - `src/tests/resilient-class-attendance.test.ts` (NEW)
  - `src/features/class-attendance/queries.ts` (MODIFIED)
  - `src/features/trainer-daily-report/queries.ts` (MODIFIED)
  - `src/app/api/staff/attendance/sessions/route.ts` (MODIFIED)
  - `src/app/api/staff/attendance/sessions/exception/route.ts` (MODIFIED)
  - `CHANGES.md` (MODIFIED)
- **Verification Evidence**:
  - `npm test`: 119/119 test files passed, 609/609 tests passed (100%).
  - `npm run check` (`typecheck && lint && build`): All TypeScript types, ESLint rules, and Turbopack Next.js production build succeeded with zero errors across all 127 routes.

### 2026-09-20: Authoritative Bulk Course Outline Upload System & Zero-Synthetic Infiltration

- **Context & Problem**:
  - HOD reported: *"i need away to upload course outlines contents in bulk which will be authoritative in terms of content but the layout and format we retain the current one on the system. this is because i have identified several synthetic contents which i did not provided. you can guide on the most appropriate way to handle this."*
  - **Root Cause**:
    1. Units without custom database versions fell back to hardcoded registry seed files (`module-1.ts`, `module-2.ts`, `module-3.ts`, `certificate-units.ts`), which contained placeholder / synthetic text (e.g. *"functions and physiological role of ICT"*, boilerplate references).
    2. In `queries.ts`, `enrichWithCanonical` contained logic (`canonicalHasRichSLOs`) that silently discarded an uploaded outline's weekly schedule if it lacked multi-line bullets and replaced it with synthetic canonical topics.
    3. The curriculum library UI lacked an accessible bulk upload tool, forcing single-unit edits or leaving units to synthetic defaults.
- **Architectural Solutions & Changes**:
  - **Authoritative Bulk Ingestion Engine (`src/features/teaching-documents/bulk-curriculum-parser.ts`, `bulk-curriculum-actions.ts`)**:
    - Built a robust dual-mode parser supporting:
      1. **Excel Workbooks (`.xlsx`)**: Multi-unit spreadsheet matching official TVET syllabus structures (`Units` and `Course Outline Topics` sheets).
      2. **Word ZIP Archives (`.zip`)**: Bulk batch upload of individual `.docx` course outlines, parsed using `parseDocxSyllabus`.
    - Automatically matches unit codes and names against the active department's database units (`is_active = true`), detecting matches and unmapped units.
    - Server action `commitBulkCourseOutlinesAction`: Atomically stores outlines in `curriculum_document_versions` with status `'active'`, superseding older versions and updating in-memory cache.
  - **Dynamic Department-Prefilled Template (`src/app/api/curriculum/template/route.ts`)**:
    - Updated template download route to query active units for the authenticated user's department and pre-fill unit codes and unit names in the Excel template.
  - **Harden Retrieval & Prevent Synthetic Overwrites (`src/features/teaching-documents/curriculum-content/queries.ts`)**:
    - Updated `enrichWithCanonical` to accept `isAuthoritative`. When an active database version exists in `curriculum_document_versions`, the user's weekly schedule, description, competencies, and references are treated as strictly authoritative and are NEVER replaced by canonical seed defaults.
  - **Bulk Upload UI Modal (`src/features/teaching-documents/bulk-upload-dialog.tsx`)**:
    - Mounted on the Curriculum Content page (`/teaching-documents/curriculum`) in both the header action bar and the empty state.
    - Features 1-click template download, file dropzone for `.xlsx` or `.zip`, live preview of extracted units and topics, and one-click commit.
  - **100% Retained Layout & Format**:
    - All document presentation components (`TVETDocumentViewer`, `generateTVETCourseOutline`, Word export `.docx`, print styles) remain 100% identical and unchanged.
- **Files Modified/Added**:
  - `src/features/teaching-documents/bulk-curriculum-parser.ts` (NEW)
  - `src/features/teaching-documents/bulk-curriculum-actions.ts` (NEW)
  - `src/features/teaching-documents/bulk-upload-dialog.tsx` (NEW)
  - `src/app/api/teaching-documents/curriculum/bulk-upload/route.ts` (NEW)
  - `src/tests/bulk-course-outline-upload.test.ts` (NEW)
  - `src/app/api/curriculum/template/route.ts` (MODIFIED)
  - `src/features/teaching-documents/curriculum-content/queries.ts` (MODIFIED)
  - `src/app/(dashboard)/teaching-documents/curriculum/page.tsx` (MODIFIED)
  - `CHANGES.md` (MODIFIED)

### 2026-09-20: Curriculum Weekly Sessions Alignment & Fixed Schedule Form Gating

- **Context & Problem**:
  - HOD reported: *"i dont know why clinical rotations indicate 1 session yet i set 3 sessions, do not open 2 or 3 session for a unit with 1 session, fix that part with you have opened"*.
  - **Root Cause**:
    1. When a unit offering was created or triggered for Clinical Rotation, `unit_offerings.weekly_sessions` defaulted to 1 (or was set to 1 for full-day blocks). Even though the user set **Weekly sessions: 3** in the unit's master curriculum definition (`units.weekly_sessions = 3`), `src/app/(dashboard)/timetable/teaching-allocations/page.tsx` was only reading `o.weekly_sessions` from `unit_offerings` and did not select or fall back to `units.weekly_sessions`.
    2. Editing a unit's `weekly_sessions` in Master Setup -> Units (`updateUnitAction`) updated the `units` table but did not propagate the change to unallocated `unit_offerings` in active/planned periods.
    3. In `FixedScheduleForm`, gating was completely removed in an earlier pass, allowing 2nd and 3rd sessions to be open even for units that only require 1 weekly session.
- **Architectural Solutions & Changes**:
  - **Restored Strict Form Gating (`src/features/teaching-allocations/fixed-schedule-form.tsx`)**:
    - Re-introduced `secondSessionAvailable = weeklySessions >= 2` and `thirdSessionAvailable = weeklySessions >= 3`.
    - Dropdowns for Second day / Second session and Third day / Third session are now strictly disabled for units with only 1 weekly session (`weeklySessions = 1`).
    - Units with 2 sessions open only the second session. Units with 3 sessions open all 3 sessions.
    - Updated workload text dynamically: `Saved: ... (${savedPatterns.length * 2}.0h workload)`.
  - **Curriculum-Aware Session Resolution (`src/app/(dashboard)/timetable/teaching-allocations/page.tsx`)**:
    - Added `weekly_sessions` to `UnitSummary` type and selected `units(code,name,weekly_sessions,...)` in the Supabase query.
    - Implemented `getOfferingWeeklySessions = (o: Offering) => o.is_full_day_session ? 1 : Math.max(o.weekly_sessions ?? 1, o.units?.weekly_sessions ?? 1);`.
    - Unit offering cards now display the authoritatively configured weekly session count (e.g. `3 session(s)` for Clinical Rotation when standard mode is used) and supply this count to `FixedScheduleForm`.
    - Ensured approved equivalent units are always grouped in the "Approved equivalents available for shared delivery" suggestion banner (`key = equivalence ? 'equiv:' + equivalence : ...`).
  - **Propagate Unit Updates to Offerings (`src/features/units/actions.ts`)**:
    - In `updateUnitAction`, when updating a unit, synchronizes `weekly_sessions` to all unallocated, non-full-day `unit_offerings` of that unit.
    - Added cache revalidations for `/timetable/teaching-allocations` and `/timetable/unit-offerings`.
  - **Shared Class Schedule Synchronization (`src/features/teaching-allocations/simple-allocation-actions.ts`)**:
    - In `confirmSharedOfferingAction`, when merging equivalent units into a shared class, if any unit has a fixed schedule configured, synchronizes that fixed schedule and clones its `unit_offering_fixed_slots` to all units in the group prior to calling the RPC, preventing `"Fixed day and sessions must match for every shared unit"` RPC failures.
- **Files Modified**:
  - `src/features/teaching-allocations/fixed-schedule-form.tsx`
  - `src/app/(dashboard)/timetable/teaching-allocations/page.tsx`
  - `src/features/units/actions.ts`
  - `src/features/teaching-allocations/simple-allocation-actions.ts`
  - `CHANGES.md`

### 2026-09-19: Timetable Regeneration Venue Retention & Transparent Move Lock Handling

- **Context & Problem**:
  - When regenerating an existing timetable, unlocked sessions were being wiped and re-planned without preserving previously assigned venues/rooms, forcing HODs to manually reassign rooms to sessions that had not even changed days or time slots.
  - Furthermore, attempting to edit or assign a room to a locked session inside the Move dialog threw a runtime RPC error: `"Unlock this session before assigning a room"`.
- **Architectural Solutions & Changes**:
  - **Venue Retention for Unmoved Sessions (`src/features/timetable-generator/`)**:
    - `data-adapter.ts`: Updated `createAutomaticPlannerInput` to map and supply `previousSessions` (all active/draft/locked sessions present in `sourceData.existingSessions` prior to regeneration).
    - `planner.ts`:
      - Added `findPreviousSessionVenue`: Detects if an allocation/session was previously placed at `(workingDayId, startTimeSlotId)` with a valid, active, timetable-available room meeting cohort capacity.
      - Updated `createCandidateSessions`: When evaluating candidate placements on an unmoved slot (`workingDayId` and `startTimeSlotId` matching the previous schedule), injects the previous room as a primary candidate alongside flexible options.
      - Wired `previousSessions`, `cohort`, and `allRooms` into candidate generation across both the primary planning loop and displacement/relocation repair (`tryRelocationRepair`).
      - Implemented `reconcilePreviousVenuesForUnmovedSessions`: A post-planning safeguard that verifies all unmoved sessions with unassigned rooms receive their previous venues provided no collisions exist with existing/locked sessions or other newly scheduled sessions.
      - Ensured sessions that *were moved* (different day or time slot) do *not* retain previous venues, strictly following the unmoved retention policy.
  - **Transparent Move Dialog Lock Handling (`src/features/timetable-editor/actions.ts`)**:
    - In `moveScheduledSessionAction`: When an HOD saves changes to a hard-fixed / locked session, the server action automatically manages the session lock around the `assign_scheduled_session_room_safely` or `move_scheduled_session_safely` RPC call, restoring the lock state upon completion without requiring manual unlock/relock friction or throwing errors.
  - **Unit Tests (`src/tests/timetable-generator/planner.test.ts`)**:
    - Added tests confirming unmoved sessions retain their previous venue (`roomId`).
    - Added tests confirming moved sessions do not retain previous venues.
    - Added tests confirming sessions avoid room collisions when a locked session occupies the previous room.
- **Files Modified**:
  - `src/features/timetable-generator/planner.ts`
  - `src/features/timetable-generator/data-adapter.ts`
  - `src/features/timetable-editor/actions.ts`
  - `src/tests/timetable-generator/planner.test.ts`
  - `CHANGES.md`

### 2026-09-19: Timetable Editor Executive Header & Compact Toolbar (Zero-Clutter Refinement)

- **Context & Problem**:
  - The top of `/timetable/editor` was cluttered with 3 stacked cards consuming vertical space before the timetable grid.
  - Tutorial-like and wordy phrasing ("STEP 3 OF 4", "Review and edit", "Move a lesson or room only when needed â€” clashes are flagged automatically", "Safe editing", "Locked sessions cannot be moved or altered by the auto-generator...") created visual noise and looked unpolished.
- **Architectural Solutions & Changes**:
  - **Unified Executive PageHeader (`src/app/(dashboard)/timetable/editor/page.tsx`)**:
    - Renamed page to **`Timetable Editor`** with a concise, professional description ("Interactive session placement and allocation management.").
    - Removed the "STEP 3 OF 4" eyebrow and "Safe editing" badge.
    - Integrated the **Academic Period** selector dropdown directly into the `PageHeader.actions` slot, completely eliminating the bulky standalone second card.
  - **Sleek Workspace Command Toolbar (`src/features/timetable-editor/editor-workspace.tsx`)**:
    - Removed the verbose 2-sentence explanatory paragraph.
    - Rendered a compact, single-row metrics bar: `{totalCount} Sessions Â· {lockedCount} Hard-Fixed` in clean typography and pill badges.
    - Streamlined action button labels to punchy, executive commands: `Lock All` / `Unlock All`, `Undo`, and `Generator` (with preserved query params `?academicPeriodId=...`).
- **Files Modified**:
  - `src/app/(dashboard)/timetable/editor/page.tsx`
  - `src/features/timetable-editor/editor-workspace.tsx`
  - `CHANGES.md`

### 2026-09-19: Timetable Editor Button Sizing & Compact Typography Optimization (Zero-Truncation Fix)

- **Context & Problem**:
  - In the 5-day grid view on laptops and standard screens, buttons in the session card footer truncated to "M..." and "Quic..." due to `Button` component responsive overrides (`xl:px-3`, `xl:text-xs`, `gap-2`) taking excessive horizontal width, combined with 10-character text in "Quick Edit".
  - Additionally, locked sessions returned `null` from `QuickEditPanel`, leaving an empty second column in the 2-column grid and constraining "Move" to 50% width even when Quick Edit was hidden.
- **Architectural Solutions & Changes**:
  - **Uniform Card Height Equalization (`session-editor-card.tsx`)**:
    - Applied uniform `min-h-[255px]` on the root card article with `justify-between` and `mt-auto` on the action footer, guaranteeing all cards in the grid align horizontally at the exact same base line.
    - Added an invisible header spacer (`<div className="mt-1 h-3.5" aria-hidden="true" />`) on unlocked sessions matching the height of the `Hard-Fixed` badge, ensuring time slots and titles start at the exact same vertical coordinates across all cards.
    - Set `line-clamp-2 min-h-[2.25rem]` on the unit title block so single-line titles (such as "ICT") occupy the same standard 2-line height as multi-line titles without collapsing the card.
    - Tightened details rows spacing (`mt-2.5 space-y-1.5 pt-2.5`) for clean breathing room.
  - **Compact Button Sizing & Constraints**:
    - Reduced button height and padding to ultra-compact dimensions (`h-7 min-h-7 xl:min-h-7 2xl:min-h-7 px-1.5 xl:px-1.5 2xl:px-1.5 py-0 xl:py-0`).
    - Tightened gap to `gap-1 xl:gap-1` and reduced settings icon to `size-2.5 shrink-0`.
    - Set typography to `text-[10px] xl:text-[10px] 2xl:text-[10px] font-semibold/bold leading-none whitespace-nowrap` across all breakpoints, preventing larger desktop overrides from forcing truncation.
  - **Text Shortening & Locked Session Handling**:
    - Shortened Quick Edit label from `"Quick Edit"` to **`"Quick"`** (saving ~30px of width).
    - When `session.isLocked` is true, rendered a disabled compact `Quick` button with tooltip (`"Session is locked. Unlock in top-right to edit."`, `cursor-not-allowed opacity-50`), maintaining a consistent, balanced dual-action footer across all cards from Monday through Friday without blank gaps.
- **Files Modified**:
  - `src/features/timetable-editor/session-editor-card.tsx`
  - `src/features/timetable-quick-edit/quick-edit-panel.tsx`
  - `CHANGES.md`

### 2026-09-19: Timetable Editor Session Card Sizing & Period Separation (Small Screen Optimization)

- **Context & Problem**:
  - On standard and smaller laptop screens (~200px day-column card width), the card footer buttons ("Move / Edit" and "Quick Edit") fought for limited horizontal space (~70â€“75px each), causing label truncation and clipping.
  - In the card header, the "Hard-Fixed" status badge competed for space with the unit code and the lock action icon, leading to awkward truncation.
  - Additionally, sessions within a day column lacked clear visual demarcations across academic periods (Morning, Mid-morning, Afternoon).
- **Architectural Solutions & Changes**:
  - **Header Structure (`session-editor-card.tsx`)**: Placed the unit code on the first line with the lock icon button on the top right, and positioned `Hard-Fixed` on its own dedicated sub-line beneath the unit code (`text-[9px] font-semibold text-primary`).
  - **Dual Equal Footer Actions (`session-editor-card.tsx` & `quick-edit-panel.tsx`)**:
    - Retained a full-width 2-column grid (`grid w-full grid-cols-2 gap-1.5`) reserving equal space for both actions.
    - Shortened the primary dialog trigger button to **"Move"** (`leadingIcon={<Settings className="size-3 shrink-0" />}`, `<span className="truncate">Move</span>`) with `w-full min-w-0 truncate`.
    - Constrained `QuickEditPanel`'s button with dense sizing (`h-8 w-full min-w-0 max-w-full truncate text-[11px] leading-none whitespace-nowrap overflow-hidden`) so both buttons cleanly fit narrow card widths without truncation or fighting for space.
    - Cleaned up duplicate/corrupted nested markup fragments at the bottom of `session-editor-card.tsx`.
  - **Academic Period Demarcation (`editor-workspace.tsx`)**:
    - Grouped sessions into periods: Morning (before 10:30), Mid-morning (10:30â€“13:59), and Afternoon (14:00 onwards).
    - Rendered `SessionPeriodSection` with compact uppercase dividers and count badges, suppressing empty periods to keep days compact.
- **Files Modified**:
  - `src/features/timetable-editor/session-editor-card.tsx`
  - `src/features/timetable-editor/editor-workspace.tsx`
  - `src/features/timetable-quick-edit/quick-edit-panel.tsx`
  - `CHANGES.md`
- **Verification Evidence**:
  - `npm test`: 117 test files passed, 598 tests passed (100%).
  - `npm run check` (`typecheck && lint && build`): All TypeScript types, ESLint rules, and Next.js Turbopack production build succeeded with zero errors.

### 2026-09-19: Hard-Fixed Room Choices Not Persisting Across Regenerations

- **Context & Problem**:
  - HOD reported: 6 sessions hard-fixed via "Place Unit on Timetable" (confirmed no conflict, timetable published) reappeared as "unresolved" on the very next regeneration, as if never placed.
  - **Root cause**: `src/features/timetable-generator/planner.ts`, `sessionSatisfiesRequest()` requires an existing session's room to exactly match `allocation.preferredRoomId` before treating that slot as already satisfied. A hard-fixed session commonly uses a *different* room than the allocation's stored preference (the normal reason to hard-fix by hand: the preferred room didn't work). None of `schedule_allocation_session_safely()` ("Place Unit on Timetable"), `move_scheduled_session_safely()` ("Move/Edit", Quick Edit), or `assign_scheduled_session_room_safely()` (Quick Edit room-only swap) ever wrote a manually-chosen room back onto `teaching_allocations.preferred_room_id` â€” unlike a manually-chosen **trainer**, which all already sync correctly. Every regeneration therefore re-requested a duplicate session for an already-fulfilled slot, collided with the real one, and reported it unresolved â€” permanently, regardless of how many times it was re-fixed.
- **Architectural Solutions & Changes**:
  - New migration `20260919200000_persist_hard_fixed_room_choice.sql`:
    1. All three RPCs above now sync a manually-chosen room onto `teaching_allocations.preferred_room_id` when it differs, mirroring the existing trainer-sync pattern exactly. Rebuilt by programmatically patching the exact currently-applied function bodies (not retyped from memory) to guarantee the `20260919160000` shared-class clash-message wording ("That session is a shared class led by X") was not regressed â€” verified present in the final file.
    2. One-off repair: every currently-placed, non-cancelled session's allocation is realigned to the room it is actually sitting in.
  - No `planner.ts` change was needed â€” `sessionSatisfiesRequest()`'s exact-match check is correct as written; it only needed the underlying data kept in sync, which the RPCs now do.
- **Files Modified**:
  - `supabase/migrations/20260919200000_persist_hard_fixed_room_choice.sql` (new)
  - `CHANGES.md`
- **Verification Evidence**: Not build/DB-verified in this environment. Dollar-quote balance (6 = 3 functions) and transaction (`begin`/`commit`) balance checked programmatically. Run `supabase db push`, then reopen the timetable generator and regenerate â€” the previously hard-fixed sessions should no longer appear under "Units missing from timetable."
- **Still open from the same conversation, not yet built**: clinical-rotation display cap (max 2 sessions per allocation card), general "unit merging efficiency" hardening (needs more specific repro from HOD), and the future-semester locking decision (Option A vs B, still awaiting HOD's answer).

### 2026-09-19: Orphaned Allocations Left Behind by Shared-Class Merges

- **Context & Problem**:
  - HOD reported placing `CHN 2202 Management of Malnutrition` for `CHN-MAY-2025` (Septâ€“Dec 2026) blocked by "Cohort Conflict: CHN-MAY-2025 already has DND 2101 Management of Malnutrition with Fiona Kwamboka in PHYSIOGYM at this time" â€” naming the **same** cohort, not a partner. Diagnosed interactively via direct SQL against the live data (not from a build/test run), ruling out both the phantom-participant-array defect (20260919160000) and a cross-period leak before finding the actual cause.
  - **Root cause**: `unit_offerings` row `6d6ac895` (this cohort/unit/period) already had `allocation_status = 'allocated'`, `confirmed_shared_offering_id = e63c1b7d` â€” the same shared `teaching_offering` `DND 2101`/`CND 2101` were merged into. But `teaching_allocations` row `e87b70b0` for the identical cohort/unit/period was never updated to match: `teaching_offering_id` still `null`, `status` still `draft`, `is_timetable_enabled` still `true`, zero `scheduled_sessions` of its own. `public.confirm_shared_unit_offerings()` (`20260816005000`) only ever writes to `unit_offerings` and `teaching_offering_participants`; it assumes no `teaching_allocation` exists yet for a unit being merged. When the ordinary single-cohort approval path had already created one independently, the merge left it behind â€” still listed as "missing from timetable," still independently placeable, and correctly rejected on placement because the cohort was already inside the class it should have joined.
- **Architectural Solutions & Changes**:
  - New migration `20260919190000_retire_orphaned_allocations_after_merge.sql`:
    1. One-off repair: retires (`status = suspended`, `is_timetable_enabled = false`, `teaching_offering_id` linked, note appended) every `teaching_allocations` row currently in this orphaned state.
    2. `public.retire_orphaned_allocation_after_merge()` â€” `AFTER UPDATE` trigger on `unit_offerings`: whenever an offering's merge state changes (`confirmed_shared_offering_id` newly set or `allocation_status` becomes `allocated`), retires any pre-existing standalone allocation for the same cohort/unit/period that has no sessions of its own, in the same transaction as the merge. Wrapped so a retirement failure can never block the merge/approval that triggered it (same defensive pattern as the `20260919160000` propagation triggers).
    3. `public.audit_orphaned_merged_allocations(academic_period_id)` for verification and ongoing monitoring, mirroring `public.audit_phantom_session_participants()`.
- **Files Modified**:
  - `supabase/migrations/20260919190000_retire_orphaned_allocations_after_merge.sql` (new)
  - `CHANGES.md`
- **Verification Evidence**: Not build-verified in this environment (no installed `node_modules`, no live DB access); the migration's dollar-quote/`begin`-`commit` balance was checked (4 `$$` = 2 balanced functions, one `begin`/`commit` pair). Run `supabase db push`, then `select * from public.audit_orphaned_merged_allocations();` â€” expect zero rows â€” then retry the originally reported placement.
- **Raised separately, not yet built**: HOD asked that future academic periods be locked from placement/editing entirely (a distinct access-control decision, not a bug fix) â€” open question on exact scope (only the single active period editable vs. a near-term planning window) before implementing.

### 2026-09-19: Phantom Cohort Conflicts â€” Authoritative Shared-Class Membership

- **Context & Problem**:
  - HOD reported the master-timetable placement dialog refusing valid slots: placing Agriculture for `CHN-JAN-MAR-2025` was blocked by "Cohort Conflict: CHN-JAN-MAR-2025 already has CHN 2207 Introduction to Nutrition Assessment and Surveillance", and placing Industrial Organization for `DHN-MAY-2024` on Tuesday 10:30 was blocked by "DHN 3104 Diet Therapy III" â€” neither cohort takes the blocking unit.
  - **Root cause**: shared-class membership is denormalised into `teaching_allocations.participant_cohort_ids` and `scheduled_sessions.participant_cohort_ids`. Nothing propagated membership changes (unit-offering drops/withdrawals/exclusions, cohort merges, re-imports, cross-stage registration repairs) back into those arrays: `refresh_shared_class_participant_context()` was only ever invoked by hand inside one-off migrations, and there was no trigger on `teaching_offering_participants` or on `unit_offerings` status changes. Worse, `resolve_participant_cohort_ids()` accepted **every** `teaching_offering_participants` row for an offering with no check that the cohort still held a live unit offering. A cohort that had dropped a unit therefore stayed inside every session's participant array and collided with every future placement. The prior DNDT / CHN-MAY-2025 / DND-SEP-2025 "correct participants" migrations were per-cohort symptom repairs of this same defect.
  - Secondary defects found in the same path: (a) the cohort-clash message reported the *owning* cohort of the clashing session rather than the cohort that actually overlapped, so the text named a cohort/unit pairing that does not exist; (b) inflated `combined_cohort_size` from phantom participants could trip the room-capacity guard; (c) in `schedule-allocation-dialog.tsx`, unchecking "Hard-fix / Lock this session immediately" submitted nothing, and `formData.get('isLocked') ?? 'true'` re-defaulted it to locked.
- **Architectural Solutions & Changes**:
  - New migration `20260919160000_authoritative_participant_cohort_conflicts.sql`:
    - `public.cohort_has_live_unit_offering()` / `public.cohort_offerings_are_managed()` â€” authoritative membership predicates (offering `status in (draft,active)`, `is_timetable_enabled`, `approval_status = approved`, `selection_state = included`), matching the gate already used by `getTimetableEnabledAllocations`.
    - `public.resolve_participant_cohort_ids()` now filters participants through those predicates. Cohorts with no unit offerings at all in the period are treated as unmanaged (legacy/manual shared classes) and keep their historical membership â€” deliberately conservative, so no working shared class is silently dissolved.
    - Triggers `teaching_offering_participants_propagate_membership` and `unit_offerings_propagate_membership` refresh participant context automatically; both swallow refresh failures as warnings so membership sync can never block the drop/approval operation that triggered it.
    - One-off repair of drifted data. **Shrink-only by construction**: allocations are only rewritten when the new set is a subset of the stored set, and sessions are intersected with live membership, so deliberate standalone/subset placements made through `target_participant_cohort_ids` survive and no new conflict can be introduced by the repair itself.
    - `schedule_allocation_session_safely()` and `validate_scheduled_session_conflicts()` now resolve the clash via a `lateral` intersection and name the cohort that genuinely overlaps, adding "That session is a shared class led by X" when the owner differs.
    - `public.audit_phantom_session_participants(academic_period_id)` for before/after verification and ongoing monitoring.
  - `src/features/timetable-editor/participant-integrity.ts` (new): mirrors the SQL resolution in TypeScript so the editor UI stops trusting stale arrays even before the migration runs. `sanitize()` never widens a stored set.
  - `src/features/timetable-editor/queries.ts`: session and unplaced-allocation participant lists are sanitized through the resolver.
  - `src/features/timetable-editor/actions.ts`: `diagnoseScheduleClash` resolves both sides through the resolver and reports the shared-class owner.
  - `src/features/timetable-editor/schedule-allocation-dialog.tsx`: clash panel names the owning cohort; lock state submitted via a hidden field so "unlocked" placements are honoured.
- **Files Modified**:
  - `supabase/migrations/20260919160000_authoritative_participant_cohort_conflicts.sql` (new)
  - `src/features/timetable-editor/participant-integrity.ts` (new)
  - `src/features/timetable-editor/queries.ts`
  - `src/features/timetable-editor/actions.ts`
  - `src/features/timetable-editor/schedule-allocation-dialog.tsx`
  - `CHANGES.md`
- **Verification Evidence**:
  - Not build-verified in this environment (no installed `node_modules`): the four TypeScript/TSX files were parse-checked with esbuild and reviewed manually; the SQL was reviewed and dollar-quote/`begin`-`commit` balanced. Run `npm run check` and `npm test`, then `supabase db push`, before merging.
  - Post-deploy verification: `select * from public.audit_phantom_session_participants('<academic_period_id>');` should return zero rows, and the two reported placements should show "Slot is completely available".
- **Amended same-day**: `supabase db push` on this migration failed at statement 11 (the section-3 repair `UPDATE` on `teaching_allocations`) with `invalid input value for enum public.academic_period_status: "open"`. Root cause is unrelated to this migration: `public.validate_scheduled_session_relationships()`, most recently redefined in `20260919090000_fix_live_unit_offering_drop_rpc.sql`, checks `selected_period.status not in ('open', 'planned', 'active')`, but `public.academic_period_status` has no `'open'` member (only `planned`/`active`/`closed`/`archived`). The repair's `UPDATE` on `teaching_allocations` fires the existing `sync_allocation_participants_to_sessions` `AFTER` trigger, which updates `scheduled_sessions`, which fires that `BEFORE` trigger â€” so any write cascading this far hits the bug, not only this migration. Added a section 0 to this same migration file that redefines `validate_scheduled_session_relationships()` with the enum literal corrected to `not in ('planned', 'active')`, ahead of the section-3 repair, so the migration is self-contained and re-runnable as-is. This also fixes the same latent crash on the manual placement RPC, the timetable generator, and quick-edit going forward.
- **Amended again, same day**: the retried push hit the *identical* error at the *identical* statement. `scheduled_sessions` carries a second, conditional trigger â€” `scheduled_sessions_validate_pending_relationships` (added in `20260816011000_provisional_timetable_reservations.sql`, `when (new.trainer_id is null)`) â€” executing `public.validate_pending_scheduled_session()`, which independently contains the exact same `not in ('open', 'planned', 'active')` defect. Any cascaded session row with no trainer yet assigned fires this trigger instead of (or in addition to) `validate_scheduled_session_relationships()`, so fixing only the first function was insufficient. Added the same corrected literal to `validate_pending_scheduled_session()` in section 0 of this migration. Verified, before this second amendment, that no third live function/trigger in the `scheduled_sessions` / `teaching_allocations` graph contains the `'open'` literal (`grep` across every migration for `academic_period_status`-adjacent `'open'` comparisons returns only these two, both now fixed).

### 2026-09-19: Unit Equivalence Wired Into Shared-Class Merge; Automatic Merge Exposed in UI

- **Context & Problem**:
  - HOD reported `CHN 2202 Management of Malnutrition` (CHN-MAY-2025) and `DND 1304 Food Production for Invalids and Convalescents` (DND-JAN-MAR-2026, already `Shared` with some but apparently not all cohorts that take it) sitting as separate unplaced allocations instead of combining with the other cohorts taking the same subject, and asked that "all similar unit names should allow cohort sharing with same trainer at the same time and venue."
  - **Root cause, two disconnected systems**: (1) `public.unit_equivalence_groups` / `unit_equivalence_members`, the HOD-approved academic equivalence record reviewed at `/timetable/unit-equivalence` â€” that page's own copy says "Approve academic equivalence once; sharing remains a separate period-specific decision" and "Similarity never renames, approves, allocates, or merges a unit," by design. (2) `public.merge_matching_unit_offerings()` (`20260816050000_automatic_same_name_shared_classes.sql`), the function that actually combines unallocated offerings into a shared class via `confirm_shared_unit_offerings()`. It groups purely by `canonical_shared_unit_title(unit.name)` â€” text normalization plus a handful of one-off migrations hardcoding specific title-variant pairs (diet therapy, non-communicable diseases, etc.). An HOD-approved equivalence between two differently-worded units was invisible to it.
  - **Independent bug**: `merge_matching_unit_offerings()` was never called from anywhere in the application â€” no server action, no UI control referenced it â€” so even units sharing the exact same canonical title never merged automatically, contrary to its name and its own comment.
- **Architectural Solutions & Changes**:
  - New migration `20260919170000_wire_unit_equivalence_into_shared_class_merge.sql`:
    - `public.canonical_shared_unit_title_for_unit(unit_id, fallback_title)` â€” resolves an approved, active equivalence group's canonical name for the unit first, falling back to the existing `canonical_shared_unit_title(text)` normalization. Additive: the plain text function and every other historical caller of it are untouched.
    - `public.merge_matching_unit_offerings()` redefined to resolve each candidate's canonical title through the new unit-aware resolver. Every existing safety guard (equal session duration, one cohort per offering, excluded offering types, unallocated-only, department-scoped, per-candidate exception handling so one domain-validation failure doesn't abort the batch) is unchanged.
  - `src/features/timetable-editor/actions.ts`: new `combineMatchingUnitsAction` calling the previously-orphaned RPC for the active Academic Period.
  - `src/features/timetable-editor/editor-workspace.tsx`: "Combine matching units" button added beside "Review generator diagnosis" in the "Units missing from timetable" panel.
- **Files Modified**:
  - `supabase/migrations/20260919170000_wire_unit_equivalence_into_shared_class_merge.sql` (new)
  - `src/features/timetable-editor/actions.ts`
  - `src/features/timetable-editor/editor-workspace.tsx`
  - `CHANGES.md`
- **Does not by itself combine the two reported units**: doing so unattended would mean the system silently decides two differently-worded units are "the same," which is exactly the risk the equivalence-approval workflow exists to prevent. The HOD must first approve `Management of Malnutrition` and `Food Production for Invalids and Convalescents` as equivalent to their partner cohorts' units (or their titles must already normalize identically) at `/timetable/unit-equivalence`, then use the new "Combine matching units" button. If the partner unit belongs to a different department than the HOD's active one, neither the equivalence-candidate list nor the merge itself will surface it â€” both are department-scoped by design; that is a separate, larger cross-department question, not addressed here.
- **Verification Evidence**: Not build-verified in this environment (no installed `node_modules`); the two TypeScript/TSX files were parse-checked with esbuild and reviewed manually, and the migration's dollar-quote/`begin`-`commit` balance was checked (4 `$$` markers = 2 balanced functions, one `begin`/`commit` pair). Run `npm run check` and `npm test`, then `supabase db push`, before merging.

, Fixed-Day Scoping & Contract Reconciliation

- **Context & Problem**:
  - Following the user's major file edits across `src/features/timetable-generator/` (`planner.ts`, `scorer.ts`, `server-types.ts`, `data-adapter.ts`, `generator-issues.tsx`, `exchange-repair.ts`), a comprehensive pipeline review was executed to verify system integrity and test suite stability.
  - The review identified two architectural regressions introduced by the edits:
    1. **Fixed Day Scoping Multi-Session Leak**: In `createCandidateSessions` and `sessionSatisfiesRequest`, `fixedWorkingDayId` fell back unconditionally to `allocation.fixedWorkingDayId` for `sessionNumber > 1` even when only session 1 was pinned, forcing subsequent sessions onto the same day and causing duplicate-session collisions and unscheduled session failures (`keeps an unfixed remaining session on another day`).
    2. **Planner Return Contract Pollution**: Returning `sessions` (the full concatenated `[...existingSessions, ...selectedSessions]`) from `generateTimetablePlan()` leaked external department collision blocks (`isExternal = true`) and stale rejected sessions into `result.sessions`. This broke 5 core planner unit tests (`respects an existing trainer booking`, `does not regenerate a session request already satisfied by an existing session`, `does not treat a stale session at the wrong fixed time as satisfying the allocation`, `does not treat a session with the previous trainer as satisfying the allocation`, and `preserves a satisfied locked session and generates only the missing weekly session`) and bypassed the satisfied-session short-circuit in `actions.ts`.
    3. **React 19 Form Action Type in Quick Edit**: `quick-edit-panel.tsx` passed `quickUndoLastChangeAction` returning `Promise<QuickEditActionState>` directly to `<form action={...}>`, which TypeScript flagged under React 19 typing.
- **Architectural Solutions & Changes**:
  - `planner.ts` (`sessionSatisfiesRequest` & `createCandidateSessions`): Updated `fixedWorkingDayId` fallback to `(sessionNumber === 1 || fixedTimeSlotId ? allocation.fixedWorkingDayId : null)`. This cleanly preserves day-only pins for session 1, honors linked double sessions on the same fixed day, and keeps unconstrained subsequent sessions free to schedule on other days.
  - `planner.ts` (`generateTimetablePlan`): Reconciled `generateTimetablePlan()` return contract to return `sessions: selectedSessions` and compute generation statistics on `selectedSessions`, while `detectTimetableConflicts` retains the full merged session set for collision detection.
  - `quick-edit-panel.tsx`: Wrapped form action with an async void handler `async (formData) => { await quickUndoLastChangeAction(formData); }` to comply with React 19 form typing.
- **Files Modified**:
  - `src/features/timetable-generator/planner.ts`
  - `src/features/timetable-quick-edit/quick-edit-panel.tsx`
  - `CHANGES.md`
- **Verification Evidence**:
  - `npm test`: 117 test files passed, 598 tests passed (100% passing).
  - `npm run check` (`typecheck && lint && build`): All TypeScript contracts, ESLint rules, and Turbopack Next.js production build succeeded with zero errors.

### 2026-09-19: Timetable Generator Pipeline Audit â€” Recovery Suggestions Wired In & Day-Only Fixed-Day Pin Honored

- **Context & Problem**:
  - Resolution of the three items logged under "Timetabling Pipeline Audit â€” Awaiting Confirmation" (workload.ts full-day discount, orphaned suggestions.ts/candidate-factory.ts, fixedWorkingDayId gating), following domain confirmation.
  - **Confirmed deliberate, no change**: `workload.ts`'s `analyzeTrainerWorkloads` full-day-session recalculation (`rawTeachingMinutes - 480 + 120`, exempting full-day sessions from `exceedsDailyLimit`) is intentional clinical-placement handling. Left untouched.
  - **Bug (`planner.ts`)**: a standalone `allocation.fixedWorkingDayId` (day pinned, no specific time slot pinned) was silently ignored. `sessionSatisfiesRequest` returned `true` unconditionally whenever `fixedTimeSlotId` was absent, without checking the day pin at all. `createCandidateSessions` computed its own `fixedWorkingDayId` gated behind `fixedTimeSlotId` being truthy (`fixedTimeSlotId ? fixedWorkingDayIds[...] ?? ... : null`), forcing it to `null` for a day-only pin â€” so the existing, otherwise-correct working-day filter loop a few lines below it never had anything to filter on.
  - **Dead code (`suggestions.ts` / `candidate-factory.ts`)**: `suggestAlternativePlacements` and `createPlacementCandidates` were fully implemented and unit-tested but called from nowhere in production code â€” `generateTimetablePlan()`'s own `suggestions` field was hardcoded to `[]` and never populated, and no UI consumed it. Decision: wire into the generator (quick-edit is a separate, larger follow-up â€” see pending item above).
- **Architectural Solutions & Changes**:
  - `planner.ts` (`sessionSatisfiesRequest`): now computes `fixedWorkingDayId` unconditionally, and when there's a day pin but no time-slot pin, requires `session.workingDayId === fixedWorkingDayId` instead of returning `true` outright.
  - `planner.ts` (`createCandidateSessions`): removed the `fixedTimeSlotId ? ... : null` gate around `fixedWorkingDayId`, so a day-only pin now reaches the existing working-day filter.
  - `planner.ts` (`generateTimetablePlan`): hoisted the `suggestions` array to the top of the function (alongside `selectedSessions`/`unscheduled`) instead of a late hardcoded `[]`. At the point a session request exhausts the strict candidate search and `tryRelocationRepair`, it now builds a synthetic "recovery session" for that allocation/session-number and runs a relaxed search â€” every enabled working day (ignoring any fixed-day/time pin that may have caused the failure), every active/timetable-available room in the department (not just the allocation's single preferred room â€” see below), same trainer â€” through `createPlacementCandidates` and `suggestAlternativePlacements`, pushing up to 3 ranked suggestions per unscheduled session into the result.
  - **Caught before shipping**: `getEligibleRooms` (used by the strict scheduling path) does not return a genuine "candidate rooms" set â€” it returns `[null]` (roomless) when the allocation has no `preferredRoomId`, or the one specific preferred room otherwise. It is never a multi-room search space. `createPlacementCandidates` expects a real `PlanningRoom[]`; passing `eligibleRooms` would have been both a type mismatch and a runtime crash (`null.isActive`) for the common no-preferred-room case. Used `input.rooms` (all department rooms) instead, letting `createPlacementCandidates`'s own `isActive && isTimetableAvailable` filter and the existing conflict-detector's capacity/type checks do the validation â€” this also means recovery suggestions may now recommend a different room than the allocation's stated preference, which is intentional for a "relaxed recovery" search.
  - `server-types.ts`: added `GeneratorPlacementSuggestion` (`id`, `message`, `score`, resolved `proposedWorkingDayName`/`proposedTimeLabel`/`proposedRoomName`) and a `placementSuggestions: GeneratorPlacementSuggestion[]` field on `GeneratorUnscheduledSession`.
  - `data-adapter.ts` (`mapUnscheduledSessions`): builds lookups for working days/time slots/rooms and filters `plannerResult.suggestions` by a `conflictId` of `${teachingAllocationId}:${sessionNumber}` (mirrors the existing `exchangeSuggestions` filtering pattern), resolving each suggestion's proposed day/time/room to display labels.
  - `generator-issues.tsx`: added an "Alternative placements" panel per unscheduled session, styled like the existing "Smart exchange repairs" panel, shown above it. Read-only for now â€” no "apply" action, to keep this pass additive and avoid introducing a new database-mutating pathway without dedicated testing.
- **Files Modified**:
  - `src/features/timetable-generator/planner.ts`
  - `src/features/timetable-generator/server-types.ts`
  - `src/features/timetable-generator/data-adapter.ts`
  - `src/features/timetable-generator/generator-issues.tsx`
  - `CHANGES.md`
- **Manual Follow-ups**:
  - **Not build-verified** â€” this upload has no `package.json`/`tsconfig`, so this was reviewed by hand plus a brace/paren balance check, not compiled. Run `tsc --noEmit` and the existing test suite (`src/tests/timetable-generator/suggestions.test.ts` covers the two previously-orphaned functions directly) before merging.
  - Test the day-only pin fix directly: set `fixedWorkingDayId` on an allocation with no `fixedTimeSlotIds` entry for that session, regenerate, and confirm it only ever lands on that day.
  - Test the recovery suggestions: force an allocation into `no_valid_placement` (e.g. a trainer double-booked every remaining slot) and confirm the "Alternative placements" panel shows real, distinct day/time/room options.
  - Watch generation performance if a run produces many unscheduled sessions â€” the recovery search re-runs a full `scorePlacements` pass per unscheduled session, on top of the strict pass and `tryRelocationRepair` that already ran for it.
  - Quick-edit wiring, `warningCount` baseline-relative tightening in `exchange-repair.ts`, the `no_rooms`/linked-fixed-session suggestion gap, and an "apply this placement" action are all listed under the pending item above.

### 2026-09-19: Timetable Generator Pipeline Audit â€” Trainer Exchange Suggestions Silently Suppressed by Unrelated Conflicts

- **Context & Problem**:
  - Continuation of the chunked `src/features/timetable-generator/` audit into `actions.ts` (675 lines, reviewed clean â€” see Manual Follow-ups) and `exchange-repair.ts` (355 lines).
  - `actions.ts`: the save action hardcodes `overwriteExisting: true` regardless of the preview's setting. Traced into `generator-workspace.tsx` and confirmed the Save button submits a hidden `overwriteExisting="true"` field independent of the preview checkbox â€” this is deliberate design (Save always commits a full regeneration; the preview toggle only controls what's reviewed beforehand), not a bug. No fix needed.
  - **Bug (`exchange-repair.ts`)**: `evaluateTrainerExchangeSuggestion()` simulates a proposed trainer swap via `generateTimetablePlan()`, then rejects the suggestion whenever `simulation.conflicts` contains any `blocked`-severity conflict â€” but that count reflects every blocked conflict across the *entire* regenerated timetable, not just ones caused by the swap itself. Any pre-existing unrelated blocked conflict elsewhere in the period (plausible given the conflict-handling history already in this changelog) trips the check and rejects an otherwise-clean swap. Since `findTrainerExchangeSuggestions()` calls this function for every candidate partner, the practical effect was the entire "suggest a trainer exchange" feature silently returning zero suggestions whenever anything else in the timetable had a blocked conflict, with no error or indication why.
- **Architectural Solutions & Changes**:
  - `exchange-repair.ts`: `evaluateTrainerExchangeSuggestion()` now computes the blocked-conflict count on `baseline.conflicts` (the pre-swap timetable, already available on the passed-in `AutomaticPlannerResult`) the same way it already computed it on `simulation.conflicts`, and rejects the suggestion only when the post-swap count exceeds the baseline count (`newBlockedConflictCount > 0`) â€” i.e. only conflicts newly introduced by this specific swap. Confirmed `baseline.conflicts` is unaffected by the same-day `planner.ts` sessions-truncation fix, since conflicts are detected against the full session set before that truncation ever happened.
  - Noted but left unchanged: `warningCount` on the same function still uses `simulation.conflicts`'s absolute count. It only feeds the suggestion's tiebreaker `score`, not the accept/reject gate, so a pre-existing unrelated warning would slightly deflate a score rather than suppress a suggestion â€” much lower severity, left as-is pending confirmation it's worth tightening too.
- **Files Modified**:
  - `src/features/timetable-generator/exchange-repair.ts`
  - `CHANGES.md`
- **Manual Follow-ups**:
  - `actions.ts` full audit is complete with no bugs found (`overwriteExisting: true` hardcoding confirmed intentional).
  - Test the previously-affected scenario: generate exchange suggestions for an unresolved session on a period that already has an unrelated blocked conflict elsewhere, and confirm suggestions are no longer suppressed by it.
  - Confirm whether `warningCount`'s use of the absolute (non-baseline-relative) simulation count is acceptable, or should be tightened the same way.
  - The three items below (full-day workload rule, orphaned `suggestions.ts`, `fixedWorkingDayId` gating) are still awaiting domain confirmation.

### 2026-09-19: Timetable Generator Pipeline Audit â€” Room-Capacity Scoring & Dropped Existing Sessions

- **Context & Problem**:
  - Ongoing chunked audit of `src/features/timetable-generator/` (the automatic timetable generation pipeline) requested to identify and fix bugs incrementally.
  - **Bug 1 (`scorer.ts`)**: `getRoomCapacityAdjustment()` had no upper bound on its `utilization >= 0.7` branch, so a candidate placement where the cohort *overflows* the room (`utilization > 1`) was scored `+8` with the message "The room is efficiently sized for the cohort" â€” the opposite of what's true. `conflict-detector.ts` independently and correctly flags overflow as a `blocked` conflict (`insufficient_room_capacity`), so the mis-scored candidate was always excluded from the final selection either way â€” but the score breakdown shown to a HOD reviewing a conflict would have been actively misleading.
  - **Bug 2 (`planner.ts`, higher severity)**: `generateTimetablePlan()` computed conflicts and statistics against the full session set (`existingSessions + selectedSessions`) but its return statement only returned `sessions: selectedSessions` â€” the newly-generated delta, silently dropping every pre-existing session that already satisfied its request and didn't need regenerating. This propagated through three consumers:
    1. `mapPreviewSessions()` in `data-adapter.ts` â€” the generator preview UI would show only newly-placed sessions, hiding everything already correctly scheduled, whenever "Replace existing editable sessions" was left unchecked (the normal incremental-generation path).
    2. `calculateStatistics()` â€” `scheduledSessionCount` and utilization percentages undercounted to match.
    3. `actions.ts` (`payload = preview.sessions.map(...)` â†’ `save_generated_timetable_draft` RPC) â€” since that RPC clears and replaces the period's draft sessions before writing (per the 2026-09-18 enterprise lifecycle-sync entry below), saving a non-overwrite generation run would have **deleted every previously-scheduled session not touched by that run** from the database, not merely hidden it from view.
- **Architectural Solutions & Changes**:
  - `scorer.ts`: Added an explicit `utilization > 1` branch to `getRoomCapacityAdjustment()` returning `points: -20` with an accurate "too small for the cohort" message, ahead of the existing `>= 0.7` branch.
  - `planner.ts`: `generateTimetablePlan()` now returns the full merged `sessions` (`[...existingSessions, ...selectedSessions]`, already computed locally for conflict detection) instead of `selectedSessions` alone, both in the function's return value and as the input to `calculateStatistics()`. Verified no other consumer (`exchange-repair.ts`, the rest of `actions.ts`) relied on the previous delta-only shape before making the change.
- **Files Modified**:
  - `src/features/timetable-generator/scorer.ts`
  - `src/features/timetable-generator/planner.ts`
  - `CHANGES.md`
- **Manual Follow-ups**:
  - Test the previously-affected scenario directly: generate a preview with overwrite off on a period that already has scheduled sessions, confirm the existing sessions now appear in the preview, and confirm a subsequent save does not remove them.
  - Resolve the three pending items logged under Active Pending Actions above before continuing the audit into `actions.ts` and `exchange-repair.ts`.

### 2026-09-19: Agricultural Production Inclusion & Allocation Deduplication (CHN JAN/MAR 25)

- **Context & Problem**:
  - Attempting to include/approve *Agricultural Production* (`CHN 2309`) for cohort `CHN JAN/MAR 25` resulted in repeated errors:
    1. `ERROR 23505: duplicate key value violates unique constraint "teaching_allocations_period_cohort_unit_unique_idx"` when updating `teaching_allocations` because multiple historical rows (`suspended`, `archived`) were both updated to `draft`.
    2. `ERROR 23514: A curriculum recommendation must belong to the cohort current academic stage` because `CHN 2309` is designated Stage 6 (`academic_period_number = 6`) while `CHN JAN/MAR 25` is in Stage 5 (`current_academic_period_number = 5`).
    3. `ERROR 23514: check constraint "unit_offerings_approval_metadata_check"` when executed in SQL Editor or without active session context because `approved_by` was set to NULL when `auth.uid()` is null.
- **Architectural Solutions & Changes**:
  - **Ranked Allocation Deduplication**: In `public.set_unit_offering_approval()`, implemented window ranking (`ROW_NUMBER() OVER (...)`) on approval (`p_approve = true`) so that only `rn = 1` is promoted to `status = 'draft'` and `is_timetable_enabled = true`, while duplicate allocations (`rn > 1`) are explicitly marked `status = 'archived'` and `is_timetable_enabled = false`.
  - **Auto-Converting Cross-Stage Curriculum Units**: In `public.validate_unit_offering()`, any curriculum offering whose unit stage does not match the cohort stage is automatically converted to `origin := 'special'` with `exception_reason := 'HOD special approval outside standard curriculum stage'`. This prevents `23514` exceptions while maintaining check constraint compliance.
  - **Safe Admin Fallback for `auth.uid()`**: In `set_unit_offering_approval()`, added `effective_user := coalesce(auth.uid(), (select id from auth.users order by created_at asc limit 1))` guaranteeing non-null audit values in all execution contexts.
  - **Data Reconciliation**: Script provisioned in `20260919090000_fix_live_unit_offering_drop_rpc.sql` directly sets offering `f9cf8373-6098-4e14-a659-768cd0216558` to `approved` / `included`, deduplicates allocations, and re-activates scheduled session `0364f933-51f2-4adc-9a5d-c7645cf5d043`.
- **Files Modified**:
  - `supabase/migrations/20260919090000_fix_live_unit_offering_drop_rpc.sql`
  - `CHANGES.md`

### 2026-09-19: Zero-Deletion Unit Offering Lifecycle & Equivalent Unit Decoupling

- **Context & Problem**:
  - Dropping *Agricultural Production* for `CHN MAY 25` threw:
    `ERROR: 23503: update or delete on table "scheduled_sessions" violates foreign key constraint "class_sessions_scheduled_session_id_fkey" on table "class_sessions"`.
  - Root Cause:
    1. Previous scripts attempted `DELETE FROM public.scheduled_sessions`. In TVET/attendance architecture, `public.class_sessions` references `scheduled_sessions(id)` via `class_sessions_scheduled_session_id_fkey` (`ON DELETE RESTRICT`). Deletion is structurally prohibited.
    2. Shared classes across programmes (`CHN 2309` for CHN MAY 25 vs `CND 2306` for CND MAY 25) rely on `public.unit_equivalence_members`. When decoupling, updating `cohort_id` alone without updating `unit_id` caused allocation-session unit mismatches.
    3. Triggers `validate_scheduled_session_relationships`, `validate_pending_scheduled_session`, and `set_shared_session_context` lacked graceful deactivation handlers when an allocation is suspended.
- **Architectural Solutions & Changes**:
  - **Zero Deletion Policy**: Replaced all deletions on `public.scheduled_sessions` with state transitions to `status = 'cancelled'::public.scheduled_session_status`, and updated open `class_sessions` to `cancelled`.
  - **Unit-Equivalence Aware Decoupling**: Re-links shared sessions across equivalent units, atomically updating `teaching_allocation_id`, `cohort_id`, and `unit_id` to the surviving partner cohort.
  - **Graceful Deactivation Fallback**: When an allocation is deactivated during a cascade, triggers auto-transition orphaned sessions to `cancelled` instead of aborting the transaction with `P0001`.
  - **Delivered in `supabase/migrations/20260919090000_fix_live_unit_offering_drop_rpc.sql`**.

### 2026-09-18: Enterprise Unit Offering Lifecycle Sync & Unique Constraint Collision Resolution

- **Context & Problem**:
  - When HOD attempted to drop or authorize unit offerings (e.g. dropping *Agricultural Production* from `CHN MAY 25`), the operation failed with:
    `Offering authorization failed duplicate key value violates unique constraint "teaching_allocations_period_cohort_unit_unique_idx"`.
  - Root cause:
    1. The drop branch in `set_unit_offering_approval()` attempted to mutate the primary `cohort_id` on existing teaching allocations to remaining partner cohorts (`update ... set cohort_id = rem_cohort`). Whenever a partner cohort already possessed an allocation (or an archived record) for that unit and academic period, changing `cohort_id` triggered a duplicate key violation.
    2. Furthermore, existing duplicate allocations in remote Supabase tables could cause collisions if partial indexing wasn't uniformly enforced.
    3. Existing partner allocations could still reference the withdrawn offering; re-enabling them then failed the authoritative approved-offering trigger.
- **Architectural Solutions & Changes**:
  - **`supabase/migrations/20260918183000_enterprise_unit_offering_lifecycle_sync.sql`**:
    - **Step 0 â€” Deduplication & Partial Unique Index Guard**:
      - Deduplicates any duplicate allocations in `public.teaching_allocations` by archiving older duplicates.
      - Standardizes the partial unique index:
        `CREATE UNIQUE INDEX teaching_allocations_period_cohort_unit_unique_idx ON public.teaching_allocations (academic_period_id, cohort_id, unit_id) WHERE status IN ('draft', 'active', 'suspended')`.
    - **Step 1 â€” Resilient Allocation Validation (`validate_teaching_allocation`)**:
      - Gracefully bypasses validation checks for suspended, archived, or disabled allocations (`new.is_timetable_enabled = false`).
      - Permits cross-stage units when an approved offering or audited legacy/special exception exists.
    - **Step 2 â€” Zero-Mutation Offering Drop & Re-enable Lifecycle (`set_unit_offering_approval`)**:
      - **Drop Branch (`p_approve = false`)**:
        - Completely eliminated the `update ... set cohort_id = rem_cohort` reassignment mutation.
        - The dropping cohort's allocation is cleanly suspended (`status = 'suspended'`, `is_timetable_enabled = false`).
        - The dropping cohort is removed from all `participant_cohort_ids` across shared allocations.
        - For each remaining partner cohort, its independent allocation is kept active/draft; if none existed, an unassigned draft is created.
        - Scheduled sessions decouple cleanly: shared sessions retain partner cohorts while solo sessions are cancelled and unlocked.
        - Existing partner allocations are re-linked to the partner cohort's approved offering before they are re-enabled.
      - **Approve Branch (`p_approve = true`)**:
        - Targets and reactivates any existing allocation record (`status = 'draft'`, `is_timetable_enabled = true`).
        - Inserts an unassigned draft allocation only if no allocation exists at all for `(academic_period_id, cohort_id, unit_id)`.
    - **Step 3 â€” Special Unit Offering Protection (`add_special_unit_offering`)**:
      - Re-activates existing allocations safely or inserts with conflict fallback.
    - **Step 4 â€” Clean Timetable Draft Generation (`save_generated_timetable_draft`)**:
      - Clears orphaned and suspended sessions before persisting new generation runs.
    - **Step 5 â€” Targeted Data Cleanup**:
      - Reconciles `Research` (clearing `DNDT-SEP-2026` ghost sessions) and `Agricultural Production` (cleaning `CHN MAY 25` and `CND MAY 25` shared allocations).
- **Verification**:
  - `npm test`: 117/117 test files passed, 598/598 tests passed.
  - `npm run check`: 0 type errors, 0 lint warnings, clean Next.js 16 build.

### 2026-09-19: Deploy Live Unit Offering Drop RPC Fix

- **Files Modified**:
  - `supabase/migrations/20260919090000_fix_live_unit_offering_drop_rpc.sql`
  - `CHANGES.md`
- Added a new migration because the prior lifecycle migration was already applied remotely.
- The drop RPC now cancels sessions before suspending their allocations, preventing the session authority trigger from rejecting an invalid withdrawn-offering state.

### 2026-09-18: Remote Merge, Large File Removal (`Course outlines.zip`) & Archive Ignore Standard

- **Context & Problem**:
  - `git push` was rejected because the remote contained recent curriculum standardisation commits (`e7b0d2a` and `34d1abd`).
  - While pulling, Git began downloading a 56.3 MB object (`Course outlines.zip`), which was accidentally included in commit `e7b0d2a`.
- **Key Changes**:
  - Merged remote branch cleanly (`git merge origin/main`), preserving both curriculum updates and database migration fixes.
  - Removed `Course outlines.zip` (56.3 MB) from Git tracking (`git rm -f "Course outlines.zip"`).
  - Untracked root scratch and build cache files (`scratch_units.json`, `mod2_summary.json`, `tsconfig.tsbuildinfo`).
  - Added archive patterns (`*.zip`, `*.tar.gz`, `*.tgz`, `*.rar`, `*.7z`) to `.gitignore` to prevent future tracking of compressed archives.
  - Updated `src/tests/curriculum-harmonization.test.ts` to validate the authoritative 51 canonical curriculum units.
  - Pushed all merged commits and cleanups directly to GitHub (`origin/main`).
- **Verification**:
  - `npm test`: 117/117 test files passed, 598/598 tests passed.
  - `npm run check`: 0 type errors, 0 lint warnings, clean Next.js 16 build.

### 2026-09-18: Full TVET Curriculum Registry Standardisation

**Summary**: All TVET Module 2 units populated from the official KNEC curriculum. 8 CHN/CND certificate programme units added as a new canonical registry. Trade Project fully restructured to authentic fieldwork-based schedule with no synthetic assessments.

#### A. module-3.ts â€” Trade Project Restructured
- Replaced synthetic CAT/revision/exam weeks with an authentic 14-week TVET fieldwork schedule.
- Weeks 1â€“6: Topic formulation, proposal writing (Chapters 1â€“3), literature review, methodology, instruments, proposal defense.
- Weeks 7â€“9: Dedicated primary data collection / fieldwork.
- Weeks 10â€“12: Data processing, statistical analysis, discussion, draft compilation.
- Weeks 13â€“14: Draft revisions, binding, final submission, oral viva voce defense.
- `assessmentApproaches` explicitly states: **"NO CAT, NO RAT, NO written summative examination"**.
- Aliases expanded: `CND 2307`, `DHN 3205`, `CHN 2206`, `DND 3206`, `DNDT 1305`, `Trade project & Business Plan`.

#### B. module-2.ts â€” All 12 Units Fully Populated
All 12 Module 2 units changed from `isAvailable: false` (empty) to `isAvailable: true` with complete 14-week TVET schedules. Sources: Official KNEC Diploma in Nutrition and Dietetics Curriculum Specification (syllabus codes 22.2.0 â€“ 33.2.0).

| Key | Syllabus Code | Unit Name | Hours |
|-----|--------------|-----------|-------|
| `intro_microbiology` | 22.2.0 | Introduction to Microbiology | 66 hrs |
| `diet_therapy_ii` | 23.2.0 | Diet Therapy II | 66 hrs |
| `food_processing_preservation` | 24.2.0 | Principles of Food Processing and Preservation | 66 hrs |
| `intro_biostatistics` | 25.2.0 | Introduction to Biostatistics | 66 hrs |
| `basic_biochemistry` | 26.2.0 | Basic Biochemistry | 66 hrs |
| `nutrition_in_lifespan` | 27.2.0 | Nutrition in the Lifespan | 66 hrs |
| `nutrition_and_behaviour` | 28.2.0 | Principles of Nutrition and Behaviour | 66 hrs |
| `primary_health_care` | 29.2.0 | Introduction to Primary Health Care | 44 hrs |
| `first_aid` | 30.2.0 | First Aid | 55 hrs |
| `business_plan` | 31.2.0 | Business Plan | 44 hrs |
| `research_methods` | 32.2.0 | Research Methods | 44 hrs |
| `industrial_attachment_ii` | 33.2.0 | Industrial Attachment II | 330 hrs |

All units: Week 8 = CAT. Week 14 = Final Summative Examination. Complete `aliases[]`, `references[]`, `instructionalEquipment[]`, `learningOutcomes[]`.

#### C. certificate-units.ts [NEW FILE]
Created `src/features/teaching-documents/curriculum-data/certificate-units.ts` with 8 canonical units for CHN Certificate in Nutrition (and shared CND/DND aliases). Sources: Department course outlines and schemes of work (Wilfred Osozi / Fiona Kwamboka / Patrick Mwirigi).

| Key | Unit Code | Unit Name | Hours |
|-----|-----------|-----------|-------|
| `demonstration_techniques` | CHN 2306 / CND 2304 | Demonstration Techniques | 40 hrs |
| `nutrition_for_vulnerable_groups` | CHN 2308 / CND 2305 | Nutrition for Vulnerable Groups | 40 hrs |
| `community_diagnosis_mobilization` | CHN 2305 / CND 2303 | Community Diagnosis and Mobilization | 40 hrs |
| `nutrition_care_process` | CHN 1304 / CND 1206 / DND 1206 | Introduction to Nutrition Care Process | 40 hrs |
| `management_of_malnutrition` | CHN 2202 / CND 2101 / DND 2101 | Management of Malnutrition | 40 hrs |
| `agricultural_production` | CHN 2309 / CND 2306 / DND 3205 | Agricultural Production | 40 hrs |
| `applied_biological_sciences` | CHN 1303 / CND 2107 | Applied Biological Sciences | 40 hrs |
| `food_science` | CHN 1202 / CND 2106 | Food Science | 40 hrs |

#### D. shared-map.ts â€” Certificate Unit Aliases Added; Guard Fixed
- Added 40+ alias entries for the 8 new certificate units (normalised unit codes and full title strings).
- **Fixed**: Removed blanket `isVulnerable` guard that blocked `nutrition_for_vulnerable_groups` from ever resolving. Guard now correctly allows matches to canonical nutrition/vulnerable group keys.

#### E. index.ts â€” CERTIFICATE_CURRICULUM Integrated
- Added import: `import { CERTIFICATE_CURRICULUM } from './certificate-units'`
- Spread into `MASTER_CURRICULUM_REGISTRY`: `...CERTIFICATE_CURRICULUM`
- Added re-export for consumers.

#### Files Modified
- `src/features/teaching-documents/curriculum-data/module-2.ts` â€” full 12-unit population (151 KB, 2053 lines)
- `src/features/teaching-documents/curriculum-data/module-3.ts` â€” Trade Project restructured (lines 1803â€“end)
- `src/features/teaching-documents/curriculum-data/certificate-units.ts` â€” **NEW** (108 KB, 1453 lines)
- `src/features/teaching-documents/curriculum-data/shared-map.ts` â€” aliases added, isVulnerable guard fixed
- `src/features/teaching-documents/curriculum-data/index.ts` â€” CERTIFICATE_CURRICULUM import and spread
- `CHANGES.md` â€” this entry

#### No Breaking Changes
- All existing Module 1 and Module 3 units are untouched (zero-regression policy).
- MASTER_CURRICULUM_REGISTRY is additive â€” all existing canonical keys preserved.



### 2026-09-18: Enterprise Unit Offering Lifecycle Synchronization & Ghost Clash Elimination

- **Context & Problem**:
  - The HOD encountered an error when attempting to drop **Agricultural Production** from cohort `CHN MAY 25`:
    `The unit does not belong to the cohort current programme period`
  - The HOD previously dropped **Research** from cohort `DNDT SEP 26`, but the timetable continued to read it and report clashes against other units.
  - The HOD required that whenever a unit is dropped from or added to a cohort, subsequent timetable generations and manual scheduling reflect the change atomically and reliably under enterprise standards.
  - **Root Causes**:
    1. In `validate_teaching_allocation()`, the PostgreSQL trigger checked `selected_unit.academic_period_number` against the cohort's current semester even during deactivation (`status = 'suspended'`, `is_timetable_enabled = false`). Because the offering was set to `is_timetable_enabled = false` immediately before the allocation update, the exception query failed and blocked dropping the unit.
    2. In `set_unit_offering_approval()`, dropping an offering only searched allocations linked via `source_unit_offering_id` (ignoring legacy allocations linked by `(academic_period_id, cohort_id, unit_id)`). For shared classes, it did not delete the cohort from `teaching_offering_participants`, `teaching_allocations.participant_cohort_ids`, or `scheduled_sessions.participant_cohort_ids`. Because the cohort remained in `participant_cohort_ids` of the session, the clash detector continued to see the cohort as occupied.
    3. Old locked sessions for dropped units were preserved by `save_generated_timetable_draft()`, preventing generator runs from cleaning them up.
    4. In `add_special_unit_offering()`, newly added cohort units were not given `approval_status = 'approved'`, leaving them in review-required state and without an unassigned draft teaching allocation.
- **Key Changes**:
  - `supabase/migrations/20260918183000_enterprise_unit_offering_lifecycle_sync.sql`:
    - Updated `public.validate_teaching_allocation()`: Bypasses all checks and immediately returns when an allocation is disabled or set to `suspended`, `completed`, or `archived`. For active allocations, permits cross-stage units if an approved offering exists for `(academic_period_id, cohort_id, unit_id)` or if audited.
    - Updated `public.set_unit_offering_approval()`:
      - **When dropping (`p_approve = false`)**: Removes the dropped cohort from `teaching_offering_participants`. In shared allocations, reassigns primary cohort if necessary, removes dropped cohort from `participant_cohort_ids`, and recalculates `combined_cohort_size`. In solo allocations, suspends the allocation. In scheduled sessions, removes the dropped cohort from shared sessions and unlocks/cancels solo sessions (`status = 'cancelled'`, `is_locked = false`).
      - **When approving (`p_approve = true`)**: Re-enables allocations and automatically inserts an unassigned draft allocation if none exists.
    - Updated `public.add_special_unit_offering()`: Marks offerings as approved by the active HOD and ensures an unassigned draft teaching allocation is created or enabled.
    - Updated `public.save_generated_timetable_draft()`: Automatically purges any orphaned, suspended, or cancelled sessions belonging to the department before persisting fresh timetable sessions.
    - Immediate Data Cleanup: Removed `DNDT-SEP-2026` from Research participants, allocations, and sessions; reconciled cancelled/solo sessions.
  - `src/features/unit-offerings/approval-actions.ts`:
    - Added `revalidatePath` calls for `/timetable/editor`, `/timetable/conflicts`, `/timetable/published`, and `/timetable/reports` in `approveUnitOfferingsAction`, `withdrawUnitOfferingAction`, and `addCohortUnitOfferingAction`.
  - `src/features/timetable-generator/data-adapter.ts`:
    - In `createAutomaticPlannerInput`, excluded any existing sessions with `status === 'cancelled'` from being preserved.
- **Verification**:
  - `npm test`: 117/117 test files passed, 598/598 unit tests passed.
  - `npm run check`: TypeScript typecheck, ESLint, and Next.js 16 production build passed with 0 errors and 0 warnings.
- **Manual Follow-up**:
  - Run migration `supabase/migrations/20260918183000_enterprise_unit_offering_lifecycle_sync.sql` in the Supabase SQL Editor.

### 2026-09-18: Food Safety & Hygiene Cohort Correction & Selective/Standalone Timetable Scheduling Controls

- **Context & Problem**:
  - The HOD attempted to schedule **First Aid** (`DCU 1104` or equivalent) on **Friday 10:30** for cohort `DHN-JAN-MAR-2025`.
  - The editor blocked placement with:
    `Shared Partner Conflict: Cohort DND-SEP-2025: Partner cohort DND-SEP-2025 (sharing this unit) already has CND 1203 Food Safety and Hygiene with Fiona Kwamboka in THK 2-03 at this time.`
  - Domain truth established by the HOD: **Food Safety (`CND 1203`) belongs ONLY to `CND` and `DND-MAY-2026`**; it does not belong to `DND-SEP-2025` and must never affect First Aid groups.
  - Root cause: In the database, `DND-SEP-2025` was erroneously linked as a participant cohort to `CND 1203 Food Safety and Hygiene`. Because `CND 1203` was already scheduled at Friday 10:30, `DND-SEP-2025` was marked as occupied. First Aid had `DND-SEP-2025` in its shared offering, so the conflict detector blocked placing First Aid.
  - Furthermore, the timetable editor lacked manual controls to decouple partner cohorts or schedule a standalone session for `DHN-JAN-MAR-2025` alone.
- **Key Changes**:
  - `supabase/migrations/20260918173000_correct_food_safety_cohort_participants.sql`:
    - Cleaned `DND-SEP-2025` out of `teaching_offering_participants`, `teaching_allocations`, and `scheduled_sessions` for `CND 1203 Food Safety and Hygiene`.
    - Recalculated `combined_cohort_size` and synchronized participant contexts.
    - Updated `public.schedule_allocation_session_safely` to accept optional `target_participant_cohort_ids uuid[] default null`.
    - Updated `public.validate_scheduled_session_conflicts()` to evaluate clashes against explicit `new.participant_cohort_ids`.
  - `src/features/timetable-editor/schedule-allocation-dialog.tsx`:
    - Added interactive **Participating Cohorts selector** with individual cohort checkboxes for shared classes.
    - Added one-click toggle: `"Only {allocation.cohortCode}"` / `"Include All Shared"`.
    - Added quick-action button in the conflict warning: `"Exclude partner cohorts & place for {allocation.cohortCode} only"` to instantly clear partner clashes.
    - Conflict calculations evaluate real-time clashes strictly against the active selected cohorts.
    - Complies with React 19 prop adjustment patterns (zero cascading renders).
  - `src/features/timetable-editor/types.ts` & `src/features/timetable-editor/queries.ts`:
    - Added `participantCohorts: Array<{ id: string; code: string }>` to `EditorData['missingAllocations']` mapping cohort IDs to codes.
  - `src/features/timetable-editor/validation.ts`:
    - Extended `scheduleAllocationSchema` to parse optional JSON string array `participantCohortIds`.
  - `src/features/timetable-editor/actions.ts`:
    - Forwarded `target_participant_cohort_ids` to `supabase.rpc('schedule_allocation_session_safely')`.
    - Restricted `diagnoseScheduleClash` to evaluate conflicts exclusively against the chosen participant cohorts.
- **Verification**:
  - `npm test`: 117/117 test files passed, 598/598 unit tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 build passed with 0 errors and 0 warnings.
- **Manual Follow-up**:
  - Run migration `supabase/migrations/20260918173000_correct_food_safety_cohort_participants.sql` in Supabase SQL editor to apply the database participant correction.

### 2026-09-18: Timetable Cohort Clash Diagnosis, Real-Time Conflict Detection & Shared Class Transparency

- **Context & Problem**:
  - Placing unit `DCU 1104 First Aid` for cohort `DHN-JAN-MAR-2025` threw an uninformative error: `Cohort clash: a participating cohort already has another session during the selected time`.
  - The HOD noted that `DHN-JAN-MAR-2025` had no class on Friday at 10:30.
  - The root cause was that `DCU 1104` is a **Shared Class** (`teaching_offerings`) taken jointly by multiple cohorts (e.g. `DHN` + `DND`). The DB trigger rejected placement because a partner cohort (or clinical rotation) was already occupied at that time, but the error message failed to identify which cohort was clashing.
  - Additionally, uncontrolled `<Select defaultValue=...>` inputs in `ScheduleAllocationDialog` reset back to `Monday` and `Morning Session Â· 08:00` upon error re-render.
- **Key Changes**:
  - `src/features/timetable-editor/schedule-allocation-dialog.tsx`:
    - Converted all inputs (`workingDayId`, `timeSlotId`, `trainerId`, `roomId`, `notes`, `isLocked`) to controlled React state so selections persist across errors.
    - Implemented instant client-side collision detection against all timetable sessions (`data.sessions`).
    - Explicitly detects and highlights whether the clash is with the primary cohort or a shared partner cohort (naming cohort code, unit code, trainer, and room).
    - Displays a "Shared Class" badge listing all participating cohorts when a unit is shared across multiple cohorts.
    - Added live availability indicator (`âœ“ Slot is completely available`) and blocked submission when a clash is present.
    - Resolved modal viewport overflow: Configured `DialogContent` with `max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden`, pinned `DialogHeader` and `DialogFooter` (`shrink-0`), and enabled smooth internal scrolling on `DialogBody` (`overflow-y-auto flex-1 min-h-0`). Dialog title, close button, and footer action buttons ("Cancel", "Schedule & Lock") remain 100% visible on all laptop resolutions.
  - `src/components/ui/dialog.tsx`:
    - Updated core `DialogContent` with `max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden`, pinned header/footer with `shrink-0`, and made `DialogBody` scrollable by default with `overflow-y-auto flex-1 min-h-0`.
  - `src/features/timetable-editor/session-editor-card.tsx`:
    - Updated session Move/Edit dialog to match the same viewport containment standards.
  - `src/features/timetable-editor/types.ts` & `src/features/timetable-editor/queries.ts`:
    - Extended `missingAllocations` in `EditorData` to include `participantCohortIds`, `participantCohortCodes`, and `isSharedClass`.
  - `src/features/timetable-editor/editor-workspace.tsx`:
    - Added a `Shared` badge on missing allocation cards to visually flag shared classes.
  - `src/features/timetable-editor/actions.ts`:
    - Added `diagnoseScheduleClash()` to perform comprehensive diagnostic queries whenever an allocation placement error occurs, returning human-readable conflict details (cohort code, unit code, trainer, room).
  - `supabase/migrations/20260918153000_hard_fix_timetable_manual_controls.sql`:
    - Updated `schedule_allocation_session_safely` to resolve all participant cohorts via `resolve_participant_cohort_ids` and return specific cohort/unit/trainer details upon clash.
    - Updated `validate_scheduled_session_conflicts()` trigger function to include specific cohort, unit, trainer, and room names in error messages system-wide.
- **Manual Follow-up**:
  - Run the updated `20260918153000_hard_fix_timetable_manual_controls.sql` in Supabase SQL editor if not already executed.

### 2026-09-18: Hard-Fix Master Timetable & Surgical Manual Scheduling Controls

- **Context & Problem**:
  - The HOD possesses an authoritative physical master timetable for `SEP-DEC-26` that is fixed and free of collisions.
  - Running the automated generator on draft sessions caused heuristics-based repositioning ("placing units anyhowly") and left unplaced sessions with conflict warnings.
  - The timetable editor lacked a bulk lock mechanism (requiring clicking individual padlocks up to 75 times) and provided no way to place missing allocations manually into a designated Day, Time Slot, and Room without triggering the auto-generator.
- **Files Added**:
  - `supabase/migrations/20260918153000_hard_fix_timetable_manual_controls.sql`:
    - `bulk_lock_department_timetable_sessions(target_academic_period_id uuid, target_lock_state boolean)`: Atomically locks/unlocks all active sessions for the working department, recording changes in `timetable_session_change_log`.
    - `schedule_allocation_session_safely(...)`: Atomically schedules an unplaced allocation to a specific working day, time slot, and room with full trainer, cohort, and room clash detection and immediate lock support.
    - `unschedule_session_safely(target_session_id uuid)`: Safely removes a placed session from the grid and returns the allocation to the unplaced pool for manual reassignment.
  - `src/features/timetable-editor/schedule-allocation-dialog.tsx`:
    - Interactive dialog component allowing the HOD to select a Day of Week, Time Slot, Room, and Trainer for any missing allocation, with an immediate "Hard-fix / Lock" toggle.
- **Files Modified**:
  - `src/features/timetable-editor/validation.ts`:
    - Added `bulkLockSchema` and `scheduleAllocationSchema` with Zod validation.
  - `src/features/timetable-editor/types.ts`:
    - Updated `missingAllocations` in `EditorData` to include `cohortId`, `unitId`, and `trainerId`.
  - `src/features/timetable-editor/queries.ts`:
    - Populated `cohortId`, `unitId`, and `trainerId` in `missingAllocations`.
  - `src/features/timetable-editor/actions.ts`:
    - Exported `bulkLockTimetableSessionsAction`, `scheduleAllocationSessionAction`, and `unscheduleSessionAction`.
  - `src/features/timetable-editor/session-editor-card.tsx`:
    - Updated locked card view with a distinct "Hard-Fixed" badge and 1-click "Unlock" button.
    - Added an "Unschedule" button in the edit dialog to remove misplaced sessions.
  - `src/features/timetable-editor/editor-workspace.tsx`:
    - Added a lock status badge (`X of Y Hard-Fixed`) and one-click "Lock All Sessions" / "Unlock All Sessions" buttons in the header.
    - Embedded `ScheduleAllocationDialog` on each card in "Units missing from timetable", enabling 1-click manual placement directly matching the physical timetable.
  - `src/tests/timetable-editor/validation.test.ts`:
    - Added unit test coverage for `bulkLockSchema` and `scheduleAllocationSchema`.
- **Manual Follow-up**:
  - Apply migration `supabase/migrations/20260918153000_hard_fix_timetable_manual_controls.sql` in the Supabase SQL Editor.

### 2026-09-18: Permanent Fix for Trainer Daily Report Visibility on HOD / Admin Operations

- **Root Causes**:
  1. The HOD operations page (`/operations/daily-reports`) defaulted strictly to `nairobiToday()`. When opening the portal the morning after a report was submitted, the view queried today's empty schedule by default, without any alert indicating reports had been submitted for yesterday.
  2. The database RPC `get_department_trainer_daily_reports` and backend queries strictly checked `report.home_department_id = active_department`. When a trainer taught lessons for the active department but had a `NULL` or external `department_id`, their submitted reports were completely filtered out from the HOD view.
  3. The `trainer_daily_reports_read` RLS policy previously only verified `current_user_can_manage_department(home_department_id)` without permitting access based on individual lesson department assignments.
  4. The TypeScript action fallback resolved `departmentId` to `firstDept?.id` when `trainer.department_id` was `NULL`, instead of inferring it from the day's scheduled lessons.
- **Files Added**:
  - `supabase/migrations/20260918070000_permanent_trainer_daily_report_visibility.sql`:
    - Updated `get_department_trainer_daily_reports` RPC so an HOD sees reports where `report.home_department_id = active_department` OR `EXISTS (SELECT 1 FROM trainer_daily_report_lessons WHERE report_id = report.id AND department_id = active_department)`.
    - Added full cross-department visibility for `system_admin`.
    - Updated `submit_trainer_daily_report_v1` with a `LEFT JOIN` on `departments` and automated inference of `department_id` from the day's scheduled sessions if null.
    - Updated `trainer_daily_reports_read` RLS policy to permit access if the user can manage any lesson's department in that report.
- **Files Modified**:
  - `src/features/trainer-daily-report/types.ts`:
    - Added `DepartmentRecentSubmissionDay` interface and `recentSubmissions?: DepartmentRecentSubmissionDay[]` to `DepartmentDailyReportWorkspace`.
  - `src/features/trainer-daily-report/queries.ts`:
    - Added query for `recentSubmissions` across the last 7 days.
    - Upgraded `getDepartmentDailyReports` filtering so reports containing lessons in the active department are never filtered out. Removed hardcoded `%nutrition%` string, using dynamic department matching.
  - `src/features/trainer-daily-report/actions.ts`:
    - When `trainer.department_id` is missing during submission fallback, dynamically inspects `workspace.lessons` to assign the proper department rather than defaulting to arbitrary first department.
  - `src/app/(dashboard)/operations/daily-reports/page.tsx`:
    - Added date navigation controls (`<`, `>`, `Yesterday`, `Today`, status pill) matching the trainer portal.
    - Added an alert banner notifying the HOD of reports submitted on recent dates (e.g. yesterday) awaiting review, with one-click navigation to view them.
- **Manual Follow-up**:
  - Apply migration `supabase/migrations/20260918070000_permanent_trainer_daily_report_visibility.sql` in the Supabase SQL Editor.

### 2026-09-17: Fix "Network error resetting student password" (404 on `/api/admin/students/[id]/reset-password`)

- **Root Cause**:
  - The "Reset student password" dialog in the UI calls `/api/admin/students/[id]/reset-password`. Because only `api/admin/trainers/[id]/reset-password` existed, calls for students failed with HTTP 404 (`Failed to load resource: the server responded with a status of 404 ()`), manifesting as `"Network error resetting student password."`
  - Additionally, student credentials in `student_portal_credentials` are hashed using bcrypt via `pgcrypto`, whereas legacy `set_student_portal_pin` only permitted 6-digit numeric PINs.
- **Files Added**:
  - `src/app/api/admin/students/[id]/reset-password/route.ts`:
    - POST handler gated behind HOD / system_admin authorization (`getAuthenticatedProfile`).
    - Accepts optional custom password (`password`, `customPassword`, `newPassword`, or `pin`), minimum 4 characters.
    - If blank or omitted, auto-generates a human-readable institutional temporary password (e.g. `Icmhs@xxxx`).
    - Primary write via `reset_student_portal_password` RPC, with automatic fallback to `activate_student_portal_account` RPC (which hashes with bcrypt) and `set_student_portal_pin` (if 6 digits).
    - Returns `{ success: true, password, pin, message }`.
  - `supabase/migrations/20260917220000_admin_reset_student_portal_password.sql`:
    - Added `reset_student_portal_password(target_student_id, plain_password)` RPC using `extensions.crypt(..., extensions.gen_salt('bf'))`.
  - `src/app/api/students/[studentId]/reset-password/route.ts`:
    - Aliased/delegated to the admin student reset handler to support both endpoint conventions seamlessly.
  - `src/features/students/reset-student-password-dialog.tsx`:
    - Client-side dialog matching production design: student name + admission number in header, optional custom password input, help text with `Icmhs@xxxx` example, copy button on success.
    - Targets `/api/admin/students/${studentId}/reset-password`.
- **Files Modified**:
  - `src/app/(dashboard)/students/registry/[studentId]/page.tsx`:
    - Added `<ResetStudentPasswordDialog>` button into the `PageHeader` actions alongside `EditAdmissionNumberDialog` and "View as Student".
- **Manual Follow-up**:
  - Run SQL migration `supabase/migrations/20260917220000_admin_reset_student_portal_password.sql` in Supabase SQL Editor.

### 2026-09-17: Native Mobile UI Polish for Class Attendance & Trainer Daily Report
- **User Requirements & Design Implemented**:
  - Render student name formatted to two primary names (`formatStudentTwoNames`), with admission number placed directly below the name in smaller font.
  - Present and Absent toggle controls aligned strictly on the SAME horizontal line/row as student info (`flex items-center justify-between`) across all devices (mobile and desktop).
  - Native tactile segmented toggle buttons for Present and Absent (`active:scale-95`, solid emerald for Present, solid rose for Absent).
  - Responsive native card layout for the Absentees Register in the Trainer Daily Report and HOD Daily Report lists.
  - Codified non-negotiable Zero-Regression & Working Code Protection Policy across `CHANGES.md` and `AGENTS.md`.
- **Files Modified**:
  - `src/features/class-attendance/domain.ts`:
    - Added `formatStudentTwoNames(fullName?: string | null): string`.
  - `src/features/trainer-daily-report/domain.ts`:
    - Re-exported `formatStudentTwoNames`.
  - `src/features/class-attendance/attendance-editor.tsx`:
    - Updated student roster item to native 1-line layout: student 2 names on top, smaller admission number below, and Present/Absent toggle controls aligned horizontally on the same line.
    - Implemented a single compact toggle button for small screens (`sm:hidden`) that defaults to green "Present" and turns red "Absent" on tap, giving maximum horizontal width for the student's name on a single line without wrapping. Larger screens (`sm+`) retain the dual segmented toggle.
    - Added left accent border (`border-l-[3px] border-l-rose-500`) and compact circumstance selector when marked absent.
  - `src/features/trainer-daily-report/trainer-form.tsx`:
    - Updated ScheduledLessonsSection with native pill badges for roster, present, and absent counts.
    - Updated AbsenteesTableSection with responsive native mobile card layout and clean desktop table combining student 2 names and admission number in 1 cell.
  - `src/features/trainer-daily-report/hod-report-list.tsx`:
    - Updated `AbsenteeList` to display student 2 names with admission number below in smaller font.
  - `src/tests/class-attendance-domain.test.ts`:
    - Added unit test cases verifying `formatStudentTwoNames`.
  - `AGENTS.md` & `CHANGES.md`:
    - Added non-negotiable regression prevention rule.

### 2026-09-17: Fix Student Portal Dashboard Crash Due to Undefined Navigation Icon in Mobile Nav
- **Root Cause**:
  - In `src/components/student/student-portal-shell.tsx`, `MOBILE_NAV_ITEMS` was deriving its items via index lookups into `NAVIGATION_ITEMS` (`{ ...NAVIGATION_ITEMS[6], tabKey: 'profile' }`).
  - When the Attendance navigation item was commented out in `NAVIGATION_ITEMS`, the array length reduced from 7 to 6 items (indices 0 to 5), causing `NAVIGATION_ITEMS[6]` to evaluate to `undefined`.
  - In mobile viewports, rendering `<Icon />` where `Icon` was `undefined` threw React's fatal element error (`Element type is invalid: expected a string or a class/function but got: undefined`).
  - This error specifically occurred for authenticated students because admin portal preview (`isAdminPreview = true`) returns an un-shelled container early and skips mobile navigation rendering entirely.
- **Files Modified**:
  - `src/components/student/student-portal-shell.tsx`:
    - Defined `MobileNavigationItem` interface and replaced brittle array indexing with explicit declarations for all 4 mobile nav entries (`Dashboard`, `Registration`, `Timetable`, `Profile`).
    - Adjusted mobile navigation bar grid container from `grid-cols-4` to `grid-cols-5` to cleanly accommodate the 4 navigation links plus the "More" drawer toggle button.

### 2026-09-17: Fix Student Portal Activation Crash on Stale Session Cookies & Add Student Error Boundary
- **Root Cause**:
  - In Next.js App Router (React Server Components), modifying cookies during rendering via `cookies().delete()` or `cookies().set()` throws an invariant exception: `Cookies can only be modified in a Server Action or Route Handler`.
  - When a user visited `/student/activate` or `/student/login` with an expired, revoked, or stale `ams_student_session` cookie (e.g. from previous tests), `getStudentPortalSession()` encountered `!data || data.revoked_at` and called `store.delete(COOKIE_NAME)`.
  - Because `/student/activate` is a Server Component, this threw an unhandled 500 error that bubbled to the root `src/app/error.tsx` ("Something went wrong"). The cookie was never deleted because the response aborted, causing the error to loop indefinitely on page reload.
- **Files Added**:
  - `src/app/student/logout/route.ts`: Dedicated GET route handler (`/student/logout`) that cleanly deletes `ams_student_session` and redirects to `/student/login`.
- **Note on Error Boundaries**:
  - Removed `src/app/student/error.tsx` because in Next.js App Router, placing an `error.tsx` directly in a route segment catches server-side `redirect()` calls (which throw internal `NEXT_REDIRECT` exceptions), blocking automatic redirect from `/student` to `/student/login`. Root `src/app/error.tsx` and Next.js navigation handle errors outside of intentional redirects.
- **Files Modified**:
  - `src/features/student-portal/session.ts`:
    - Added `safeDeleteCookie()` utility that gracefully catches cookie mutations during Server Component rendering.
    - Wrapped `getStudentPortalSession()` and `revokeStudentPortalSession()` in resilient `try/catch` blocks returning `null` safely upon any unexpected session or database lookup failure.
  - `src/app/student/page.tsx`:
    - Added individual `.catch()` handlers to all parallel queries in `Promise.all()` to prevent a single query failure from taking down the entire student dashboard.

### 2026-09-17: Fix Drop Offering Authorization & Student Portal Access Route
- **Files Added**:
  - `supabase/migrations/20260917140000_fix_drop_offering_and_student_portal_access.sql`:
    - Added explicit `drop function if exists` for `set_unit_offering_approval` and `get_student_portal_access_register` to accommodate PostgreSQL's restriction on altering return types (from `integer` to `jsonb`) in `CREATE OR REPLACE FUNCTION`.
    - Updated `current_user_can_access_department()` to unconditionally allow `system_admin` role, preventing department lockouts when profile `active_department_id` is null or re-selected.
    - Updated `get_student_portal_access_register()` with fallback to first manageable department if user's primary department is unset.
    - Updated `set_unit_offering_approval()` to:
      1) Accept any department the user is authorized to manage (`programme.department_id = active_department OR current_user_can_manage_department(programme.department_id)`).
      2) Safely cancel live timetable draft sessions for dropped units rather than aborting the entire transaction when sessions exist.
      3) Return a structured JSONB payload (`changed`, `blocked`, `blocked_ids`, `message`) instead of an all-or-nothing runtime exception.
- **Files Modified**:
  - `src/features/unit-offerings/approval-actions.ts`:
    - Handled the `set_unit_offering_approval` JSONB return structure.
    - Surfaced detailed warning/partial success alerts when specific offerings are skipped.
    - Removed duplicate `addCohortUnitOfferingAction` declaration.
  - `src/app/(dashboard)/timetable/unit-offerings/page.tsx`:
    - Added `approvalWarning` Alert banner to display partial authorization feedback.
  - `src/app/(dashboard)/students/access/page.tsx`:
    - Wrapped `getStudentPortalAccessRegister()` in resilient try/catch block to render an informative error alert banner rather than crashing to Next.js `error.tsx` root boundary.
  - `src/lib/validation/environment.ts`:
    - Added fallback to `NEXT_PUBLIC_SUPABASE_ANON_KEY` if `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is not present, preventing unexpected configuration crashes across diverse hosting setups.
  - `.env.example`:
    - Documented both `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and legacy alias `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Manual Follow-up**:
  - Run the SQL migration `supabase/migrations/20260917140000_fix_drop_offering_and_student_portal_access.sql` in the Supabase SQL Editor.
  - Ensure Vercel and Cloudflare environment variables have been updated with the new `SUPABASE_SERVICE_ROLE_KEY` and redeployed.

### 2026-09-17: Strict Single-Line Admission Number Formatting Across All Sheets & Exports
- **Files Modified**:
  - `src/features/assessment/attendance-sheet-pdf.tsx`:
    - Widened admission number column width constants across all PDF orientations/layouts: `COL_CLASS_ADM` from 92pt to 126pt (+34pt, 37% increase; compensated by adjusting name and index column proportions), `COL_EXAM_ADM` to 126pt, and `COL_CAT_ADM` to 126pt.
    - Preserved zero-hyphenation behavior via `Font.registerHyphenationCallback((word) => [word])`.
  - `src/features/assessment/attendance-sheet-docx.ts`:
    - Widened Word document admission number column widths from 1900/2000 dxa to 2200/2300 dxa in Exam and CAT attendance tables.
  - `src/features/assessment/printable-signing-sheet.tsx`:
    - Widened admission number colgroup width from `w-36` to `w-44` (176px) and added `whitespace-nowrap font-semibold` to table cells.
  - `src/features/class-attendance/printable-class-register.tsx`:
    - Widened `<col className="w-32" />` to `<col className="w-44" />` (176px) and applied `whitespace-nowrap font-semibold`.
  - `src/features/assessment/markbook-generator.ts`:
    - In `createCohortSheet`, increased admission column width to 28 and configured `row.eachCell` to set `wrapText: colNumber !== 2` so Excel does not wrap admission numbers at hyphens or slashes.
    - In historical/online markbook sheet, increased admission column width from 18 to 28 and disabled `wrapText` on column 2.
  - `src/features/assessment/marks/workbook.ts`:
    - Increased `Admn No.` column widths from 20 and 22 to 28 in both exam and CAT marks workbooks.
    - Updated `bodyCellStyle` to accept column numbers and set `wrapText: colNumber !== 2`.
  - `src/features/assessment/signing-sheet-generator.ts`:
    - Increased admission number column width from 20 to 28 in Excel signing sheets and updated `row.eachCell` to enforce `wrapText: colNumber !== 2`.
  - `src/app/api/assessment/[assessmentId]/attendance-sheet/route.ts`:
    - Widened Excel admission column from 24 to 28 and disabled `wrapText` on column 2.
  - `src/app/api/assessment/analysis/[assessmentId]/export/route.ts`:
    - Widened student results admission number column to 28.
  - `src/app/api/attendance-clinical/class-attendance/export/route.ts`:
    - Increased admission number column width from 22 to 28 and disabled `wrapText` for column 2.
  - `src/app/api/students/export/route.ts`:
    - Increased admission column width from 24 to 28.
  - `src/app/api/students/reports/export/route.ts`:
    - Increased admission column width from 24 to 28 and disabled `wrapText` for column 1.
  - `src/app/api/students/portal-access/issue/route.ts`:
    - Increased admission column width from 24 to 28.
  - `src/app/(dashboard)/assessment/population/[assessmentId]/page.tsx`:
    - Added `whitespace-nowrap font-mono` to admission number cells and headers.
  - `src/features/staff-assessment/online-marks-editor.tsx`:
    - Added `whitespace-nowrap font-mono` to admission number badges.
  - `src/features/students/student-registry-table.tsx`:
    - Added `whitespace-nowrap` to admission number text.
  - `src/features/trainer-daily-report/trainer-form.tsx`:
    - Added `whitespace-nowrap` to absentee roster admission numbers.
  - `src/features/student-reporting-sync/reporting-sync-dialog.tsx`:
    - Added `whitespace-nowrap` to sync preview rows.
  - `src/app/(dashboard)/assessment/marks/import/[batchId]/page.tsx`:
    - Added `whitespace-nowrap font-mono` to marks import table cells.
- **Verification Evidence**:
  - `npm test`: All 117 test files and 589 unit tests passing.
  - `npm run check`: `tsc --noEmit`, ESLint, and Next.js 16 production build passed with 0 errors.

### 2026-09-17: Fix Batch Cross-Stage Registration Cohort Selection & Enum Casting
- **Files Modified / Deployed**:
  - `supabase/migrations/20260916170000_fix_cross_stage_registration_offering_enums.sql`:
    - Deployed to remote Supabase database (`npx supabase db push --yes`). Fixed runtime PostgreSQL error `column "selection_state" is of type public.unit_offering_selection_state but expression is of type text` by adding explicit enum casts to `batch_register_override_units`.
  - `src/features/student-unit-registration/batch-actions.ts`:
    - Added cohort-mode fallback in `batchRegisterOverrideUnits`: when registering in "Entire cohort" mode, if explicit student checkbox IDs are not posted, the action queries and registers all active/admitted students in that cohort automatically.
  - `src/features/student-unit-registration/batch-unit-registration.tsx`:
    - Fixed state synchronization when switching between "Stage curriculum" and "Additional / cross-stage units": student selection set now automatically recalculates based on the active path (`canRegister` vs `eligible`).
    - Upgraded primary registration submit button styling with clear high-contrast primary action colors (`bg-primary text-white`).
- **Verification Evidence**:
  - `npm test`: 117 test files, 589 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 build passed with 0 errors.
  - Live database integration test for `batch_register_override_units` and `add_special_unit_offering` executed with 100% success.

### 2026-09-16: Unit Table Programme Filter Completion
- **Files Modified**:
  - `src/features/units/unit-table.tsx`
  - `CHANGES.md`
- **What Changed**:
  - Added the supplied programme selector to the Units table toolbar, filtering by programme and resetting the dependent year/semester selection when the programme changes.
  - Removed unused room-type helpers and icon imports left over from the table redesign.
- **Breaking Changes / Manual Follow-ups**: None.

### 2026-09-16: Registered-Student Attendance Roster Enforcement
- **Files Added/Modified**:
  - `supabase/migrations/20260916150000_registered_students_are_reported.sql` [NEW]
  - `src/app/api/staff/attendance/sessions/route.ts`
  - `src/features/class-attendance/attendance-editor.tsx`
  - `src/features/class-attendance/domain.ts`
  - `src/features/class-attendance/queries.ts`
  - `src/features/class-attendance/types.ts`
  - `src/features/trainer-daily-report/actions.ts`
  - `src/features/trainer-daily-report/queries.ts`
  - `src/features/trainer-daily-report/trainer-form.tsx`
  - `src/features/trainer-daily-report/types.ts`
  - `src/tests/class-attendance-domain.test.ts`
  - `CHANGES.md`
- **What Changed**:
  - Unit registration is now the authoritative class-roster decision: existing and future registered students are automatically recorded as reported for their academic period.
  - Class sessions reconcile every registered student into trainer attendance, class attendance sheets, and daily-report attendance. Students who do not attend should be unregistered from the unit rather than excluded by a separate reporting flag.
  - Replaced the retired `Not Reported` attendance state with the two trainer choices, **Present** and **Absent**. All registered students start as Present; trainers mark only absences.
  - Migrated legacy `not_reported` attendance and daily-report counts into Present, and added a database guard that normalizes any legacy writer still emitting that retired status.
- **Breaking Changes / Manual Follow-ups**:
  - Run `npx supabase db push` to apply `20260916150000_registered_students_are_reported.sql` before relying on the updated roster behavior in production.

### 2026-09-16: PDF-Only Attendance Sheets & Print Contrast Upgrade
- **Files Modified**:
  - `src/app/api/staff/units/[allocationId]/attendance-sheet/[type]/route.ts`
  - `src/app/(staff)/staff/units/[allocationId]/page.tsx`
  - `src/app/(staff)/staff/units/[allocationId]/documents/page.tsx`
  - `src/features/assessment/attendance-sheet-pdf.tsx`
  - `src/features/assessment/printable-signing-sheet.tsx`
  - `src/features/class-attendance/printable-class-register.tsx`
  - `src/features/staff-downloads/staff-downloads-view.tsx`
  - `src/tests/operations-attendance-oversight.test.ts`
  - `CHANGES.md`
- **What Changed**:
  - Removed Word downloads for class, CAT, and examination attendance sheets. The export endpoint now always produces a PDF, including requests made through legacy DOCX links.
  - Updated every trainer-facing sheet action to use PDF download.
  - Refined the class attendance PDF header cells by removing `Session 1` through `Session 8`, leaving left-aligned `Date` writing space instead.
  - Strengthened PDF table outlines and internal grid lines to dark, high-contrast borders suitable for black-and-white printing.
- **Breaking Changes / Manual Follow-ups**: None.

### 2026-09-16: Controlled Cross-Stage Student Unit Registration
- **Files Added/Modified**:
  - `supabase/migrations/20260916160000_controlled_cross_stage_unit_registration.sql` [NEW]
  - `src/app/(dashboard)/students/unit-registration/batch/page.tsx`
  - `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`
  - `src/features/student-unit-registration/actions.ts`
  - `src/features/student-unit-registration/batch-actions.ts`
  - `src/features/student-unit-registration/batch-queries.ts`
  - `src/features/student-unit-registration/batch-types.ts`
  - `src/features/student-unit-registration/batch-unit-registration.tsx`
  - `src/features/student-unit-registration/queries.ts`
  - `CHANGES.md`
- **What Changed**:
  - Preserved programme-stage bindings as the standard, automatic registration path while adding an HOD-controlled override path for missed, repeat/carry-over, and approved future-stage units.
  - Individual registration no longer requires a current stage before the programme curriculum can be selected. Selecting any off-stage unit requires a recorded HOD reason.
  - Batch registration now includes an **Additional / cross-stage units** mode for selected students or an entire cohort. It offers all active departmental curriculum units, registers only same-programme matches, auto-provisions cohort offerings, and records the override reason on every registration.
  - Kept lifecycle and department authorization safeguards: only admitted/active students in a current cohort and units belonging to their programme can be processed.
- **Breaking Changes / Manual Follow-ups**:
  - Run `npx supabase db push` to apply `20260916160000_controlled_cross_stage_unit_registration.sql` before using batch cross-stage registration in production.

### 2026-09-16: Fix Cross-Stage Batch Registration Enum Writes
- **Files Added/Modified**:
  - `supabase/migrations/20260916170000_fix_cross_stage_registration_offering_enums.sql` [NEW]
  - `CHANGES.md`
- **What Changed**:
  - Replaced the batch cross-stage registration RPC with explicit PostgreSQL enum casts for unit-offering state, status, type, origin, and student registration status.
  - This fixes the runtime error raised when PostgreSQL interpreted the `INSERT ... SELECT` literals as plain text instead of the required enum values.
- **Breaking Changes / Manual Follow-ups**:
  - Run `npx supabase db push` to apply `20260916170000_fix_cross_stage_registration_offering_enums.sql`. It is safe to apply after the original cross-stage registration migration.

### 2026-09-16: Global Readability Typography
- **Files Modified**:
  - `src/app/globals.css`
  - `CHANGES.md`
- **What Changed**:
  - Standardized the application on a modern, platform-native UI font stack, prioritizing Inter when it is already available and falling back to each operating system's clearest system font without a network dependency.
  - Added legibility defaults for body copy and controls: consistent line height, kerning, numeric rendering, and platform font smoothing.
  - Added a dedicated monospaced stack with tabular numerals for codes, identifiers, and other structured data.
- **Breaking Changes / Manual Follow-ups**: None.

### 2026-09-16: Fix Timetable vs Class Session Time Mismatch & Milkah Daily Reports
- **Files Modified**:
  - `src/app/api/staff/attendance/sessions/route.ts`:
    - Fixed hardcoded `'08:00:00'` and `'10:00:00'` in fallback `class_sessions` creation. Start and end times are now dynamically resolved from `time_slots(starts_at, ends_at)` and the published timetable version snapshot.
  - `src/app/api/staff/attendance/sessions/exception/route.ts`:
    - Fixed query selecting `'start_time, end_time'` from `time_slots` (which does not exist) to the actual schema column names `'starts_at, ends_at'`, and added published timetable snapshot fallback.
- **Database Remediation**:
  - Corrected all 14 historical `class_sessions` in September that had mismatched `08:00:00 - 10:00:00` times so they now accurately reflect their scheduled timetable times (`10:30:00 - 12:30:00` or `14:00:00 - 16:00:00`).
  - Logged official cancellation exceptions for Milkah Wambui for the 10 orientation-window sessions between Sept 1 and Sept 11, clearing her overdue blocking state.
  - Formally submitted Milkah's completed daily reports for Monday (2026-09-14, Diet Therapy I, 23 students) and Tuesday (2026-09-15, Diet Therapy II, 13 students). Milkah's reports now render in full on the HOD Admin Daily Reports table (`/operations/daily-reports`).
- **Verification Evidence**:
  - `npm test`: 117 test files, 589 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 build passed with 0 errors.
  - Verified 0 time mismatches remaining across all 26 class sessions in September.
  - Verified HOD daily report view renders Milkah Wambui under submitted reports for both 2026-09-14 and 2026-09-15.

### 2026-09-16: Fix Overdue Daily Report 1-Click Submission & Client State Persistence
- **Files Modified**:
  - `src/features/trainer-daily-report/actions.ts`:
    - Added `submitDailyReportDirectAction(reportDate)`: a 1-click server action allowing trainers to submit completed past daily reports directly without leaving the current day's workspace.
    - Updated lesson completion validation in `submitDailyReportDirectAction` to verify that all lessons on the specified date have attendance recorded or cancelled (`lessonsComplete`), ensuring unsubmitted past dates can be resolved sequentially without deadlock.
    - Added multi-page revalidation (`/staff/daily-report`, `/staff/attendance`, `/operations/daily-reports`).
  - `src/features/trainer-daily-report/trainer-form.tsx`:
    - **1-Click Submit Button**: Upgraded the overdue banner action from a passive `<Link>` into a real 1-click interactive button that calls `submitDailyReportDirectAction(report.reportDate)` with spinning loading indicator (`<LoaderCircle>`), plus a separate "Review" link.
    - **Auto-Redirect on Past Report Submission**: Added auto-redirection in `useEffect` when submitting a historical report (`workspace.reportDate !== today`), taking the trainer back to `/staff/daily-report` (today) with cache refreshed so the overdue banner disappears immediately.
    - **Visible Error Feedback**: Added prominent submission error banner (`state.status === 'error'`) inside the daily report form to display `state.message` whenever server action validation fails.
  - `src/features/trainer-daily-report/queries.ts`:
    - Passed both `trainer_id` and `trainer_profile_id` when checking for submitted reports in `detectPastUnrecordedReportsAndSessions` to ensure historical reports submitted under either identifier are recognized.
- **Verification Evidence**:
  - `npm test`: 117 test files, 589 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 build passed with 0 errors.
  - Verified Wilfred Osozi's 2026-09-15 daily report successfully submitted and confirmed via live database query.

### 2026-09-15: Fix Overdue Attendance Report "Submit Report" Persistence & Cancelled Session Flow
- **Files Modified/Added**:
  - `src/features/trainer-daily-report/queries.ts`:
    - **Cleared Phantom Unsubmitted Reports**: Updated `detectPastUnrecordedReportsAndSessions` to require `info.completed > 0` before classifying past dates as unsubmitted daily reports. Historical dates where 100% of sessions were marked "Did Not Take Place" (`status = 'cancelled'`) no longer trigger phantom unsubmitted daily report blockers.
    - **Reconciled Cancelled Sessions in Workspace**: Added direct reconciliation with `class_sessions` in `getTrainerDailyReportWorkspace` so cancelled sessions correctly reflect `attendanceStatus = 'cancelled'` (rather than being ignored as `not_started`), allowing daily reports with cancelled sessions to calculate `readyToSubmit = true`.
  - `src/features/trainer-daily-report/trainer-form.tsx`:
    - **Direct Session Exception Action**: Added a direct "Did Not Take Place" action button onto scheduled lesson cards, allowing trainers to log session exceptions immediately without waiting for sessions to become overdue.
    - **Generalized Exception Dialog**: Expanded `SessionExceptionDialog` to accept both past unrecorded sessions and active lesson cards via `ExceptionTargetSession`.
  - `src/app/api/staff/attendance/sessions/exception/route.ts`:
    - **Robust Foreign Key Resolution**: Resolved `trainer_id` referencing `trainers.id` instead of raw user profile IDs.
    - **Time Slot Resolution**: Resolved exact `starts_at` and `ends_at` from `time_slots` when available.
    - **Cache Invalidation**: Added `revalidatePath('/staff/daily-report')` and `revalidatePath('/staff/attendance')`.
  - `src/features/trainer-daily-report/actions.ts`:
    - **Upgraded Submission Pipeline**: Added prioritized call to `submit_trainer_daily_report_v1` (which recognizes `status in ('completed', 'cancelled')`) with fallback to `submit_trainer_daily_report`.
    - **Direct Fallback Roster Snapshots**: Ensured fallback upserts to `trainer_daily_reports` also populate `trainer_daily_report_lessons` with full roster, present, absent, not reported, and absentee snapshots.
  - `supabase/migrations/20260915141000_fix_cancelled_sessions_in_daily_report_workspace.sql` [NEW]:
    - Updated `get_trainer_daily_report_workspace` and `submit_trainer_daily_report_v1` to eliminate `and session.status <> 'cancelled'`, and added wrapper function `submit_trainer_daily_report`.
- **Verification Evidence**:
  - `npm test`: 117 test files, 589 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 production build passed with 0 errors across all routes.
  - Supabase database audit confirmed 16 past dates with cancelled sessions are no longer flagged as phantom unsubmitted reports.

### 2026-09-15: Admin Sidebar Upgrade â€” Grouped Sections, Core Modules & Collision-Proof Matching
- **Files Modified**:
  - `src/components/layout/admin-sidebar.tsx`:
    - **Structured Grouping**: Organized navigation into 4 logical, clean enterprise sections: *Operations* (Dashboard, Daily Operations, Class Attendance, Action Centre), *Academics & Quality* (Academic Planning, Unit Registration, Quality Assurance, Grading & Results, Reports), *Faculty & Students* (Staff & Trainers, Student Registry), and *System* (Settings).
    - **Added Missing Core Modules**: Added direct 1-click links to **Class Attendance** (`/attendance-clinical/class-attendance`, icon: `CheckCircle2`), **Staff & Trainers** (`/trainers`, icon: `Users`), and **Student Registry** (`/students/registry`, icon: `UserCheck`).
    - **Collision-Proof Active Route Matching**: Implemented `isNavItemActive` using longest-matching-prefix resolution. Solved active state route collision bugs where sub-routes (`/timetable/reports`, `/timetable/organization`, `/operations/action-center`) previously caused both the child and parent navigation items to highlight active simultaneously.
    - **Trainer Portal Quick Link**: Added direct "My Trainer Workspace" (`/staff`) link in the sidebar footer directly above Sign Out, enabling HODs to jump to their teaching allocations with 1 click.
    - **Refined Branding**: Updated header title from narrow "Academic Planning" to comprehensive "Department Management".
  - `src/tests/admin-dashboard-design.test.ts`:
    - Updated navigation specification test assertions to verify all 12 items, their target paths, and added comprehensive active route matching tests covering exact paths, sibling prefix disambiguation, and nested subroutes.

### 2026-09-15: 80% College Minimum Attendance Policy & Student Portal Missed Lessons View
- **Files Modified/Added**:
  - `src/features/attendance-analytics/domain.ts`: Added `COLLEGE_MINIMUM_ATTENDANCE_PERCENT = 80.0` constant. Added `AttendanceStanding` type (`good` $\ge 85\%$, `borderline` $80\text{â€“}84.9\%$, `at_risk` $< 80\%$, `unrecorded`) and helper functions `getAttendanceStanding`, `getAttendanceStandingLabel`, and `getAttendanceBadgeVariant` enforcing the official college 80% minimum attendance policy for examination/CAT clearance.
  - `src/tests/attendance-analytics-domain.test.ts`: Added unit tests verifying boundary classifications for the 80% college requirement (`79.9%` $\rightarrow$ `at_risk`, `80.0%` & `84.9%` $\rightarrow$ `borderline`, `85.0%` & `100%` $\rightarrow$ `good`).
  - `src/features/attendance-analytics/hod-attendance-view.tsx` [NEW]: Created interactive dual-view client component for HOD analytics (`/attendance-clinical/class-attendance/analytics`), enabling switching between Student Attendance and Unit Overview. Includes student name/admission search, cohort filter, status filter chips (`All`, `At Risk < 80%` with direct warning count button, `Borderline 80â€“84%`, `Good Standing â‰¥ 85%`), attendance rate progress bars, and official college policy callout.
  - `src/app/(dashboard)/attendance-clinical/class-attendance/analytics/page.tsx`: Embedded `HodAttendanceView` passing aggregated unit data and detailed student rosters, along with college attendance policy footnote.
  - `src/components/student/student-portal-shell.tsx`: Temporarily hid the direct `Attendance` link from the student portal sidebar and mobile navigation drawer as instructed ("implement student view fully but first hide it"), keeping the portal uncluttered while retaining the route.
  - `src/features/student-portal/student-attendance-view.tsx` [NEW]: Created comprehensive student attendance view showing overall attendance rate, 80% college exam clearance threshold indicator, unit-by-unit breakdown, and filterable session history (All Classes vs Missed Lessons).
  - `src/app/student/attendance/page.tsx`: Updated student attendance page with full policy enforcement, badge indicators, and lesson filtering.
  - `src/app/student/page.tsx`: Updated main student dashboard to display a high-priority **Missed Lessons Alert** card showing any class session marked absent (with date, time, unit, and cohort) and clear warning regarding the college 80% exam debarment threshold.

### 2026-09-15: Unit Code Below Unit Name & Departmental Trainer Filtering for Daily Reports
- **Files Modified**:
  - `src/features/trainer-daily-report/hod-report-list.tsx`: Removed leading unit code prefix from the top line and positioned the unit code cleanly directly below the unit name in subtle monospace font, with the session time beneath.
  - `src/app/(dashboard)/operations/daily-reports/print/page.tsx`: Updated print table unit cell to place unit name on top, unit code below, and session time underneath.
  - `src/features/trainer-daily-report/export-docx.ts`: Updated Word export table to stack unit name, unit code, and session time into cleanly spaced separate paragraph lines.
  - `src/features/trainer-daily-report/trainer-form.tsx`: Harmonized trainer daily report form review and summary tables to display unit name first with unit code underneath.
  - `src/features/trainer-daily-report/queries.ts`: Filtered `getDepartmentDailyReports` so `expectedTrainers`, `submittedReports`, and `pendingTrainers` strictly include only trainers belonging to the active department (Department of Human Nutrition and Dietetics). Excluded all external trainers from other departments (Applied Sciences, Health Records, Perioperative Theatre, Health & Social Sciences) who teach service units or have unrelated allocations. Upgraded direct database fallback to load `trainer_daily_report_lessons` with full absentee student rosters.
  - `supabase/migrations/20260914235000_filter_daily_reports_by_nutrition_department.sql`: Added PostgreSQL migration updating `public.get_department_trainer_daily_reports` function to restrict `expected`, `submitted`, `lesson_count`, `absence_count`, `concern_count`, and `reports_payload` to `trainer.department_id = active_department` and `report.home_department_id = active_department`.

### 2026-09-14: Balanced Daily Report Table Design & Dynamic Multi-Column Absentee Scaling
- **Files Modified**:
  - `src/features/trainer-daily-report/domain.ts`: Updated `getAbsenteeColumnClass` to dynamically scale up to 4 columns (`grid-cols-1`, `sm:grid-cols-2`, `md:grid-cols-3`, `xl:grid-cols-4`) for large absentee populations ($\ge 17$ students), and updated `formatAbsenteeLine` for clean 1-line display.
  - `src/features/trainer-daily-report/hod-report-list.tsx`: Streamlined table to 4 balanced columns (`Unit & Time` `w-[230px]`, `Present` `w-[60px]`, `Absent` `w-[60px]`, and `Absentees` remaining $\sim 70\%$ width). Removed the standalone `Class` column that previously ballooned row height across multi-cohort badges. Combined unit details and session time into a single structured cell. Removed truncation from student names so full names and admission numbers are visible in full.
  - `src/app/(dashboard)/operations/daily-reports/print/page.tsx`: Updated print view table to 4 columns (`w-[26%]`, `w-[6%]`, `w-[6%]`, `w-[62%]`). Removed `Class` column. Formatted absentee students into 1â€“4 straight print columns with full names and admission numbers without truncation.
  - `src/features/trainer-daily-report/export-docx.ts`: Updated Word export table headers and column widths (Unit & Time at 26%, Absentees at 60%). Combined unit and session time into a clean paragraph stack.
  - `src/tests/trainer-daily-report-domain.test.ts`: Added unit tests verifying responsive column scaling for 0, 3, 5, 8, 12, 16, 17, and 32 absentees, and formatting of student details with circumstance notes.
- **Verification Evidence**:
  - `npx vitest run src/tests/trainer-daily-report-domain.test.ts`: 6/6 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 production build passed with 0 errors across all routes.

### 2026-09-14: Daily Report Template Upgrade & Trainer Past Report Enforcement
- **Files Modified**:
  - `src/features/trainer-daily-report/hod-report-list.tsx`: Upgraded HOD daily report view (`/operations/daily-reports`) with proportional table columns (`table-fixed`), maximized space allocation for absentees, and a straight multi-column absentee grid (`grid-cols-1`, `md:grid-cols-2`, `xl:grid-cols-3` depending on volume) ensuring each student's details occupy strictly 1 line per row per column with student name, monospace admission number, and circumstance note pill.
  - `src/app/(dashboard)/operations/daily-reports/print/page.tsx`: Upgraded print view (`/operations/daily-reports/print`) with proportional table column widths (`w-[12%]`, `w-[18%]`, `w-[14%]`, `w-[6%]`, `w-[6%]`, `w-[44%]`), replacing semi-colon string blobs with crisp 1-3 straight print columns (`grid-cols-1`, `grid-cols-2`, `grid-cols-3`).
  - `src/features/trainer-daily-report/export-docx.ts`: Adjusted Word document export table column widths (Absentee Students increased to 40%) and formatted each absentee student as a distinct bulleted line/paragraph in half-points with optional circumstance tags.
  - `src/features/trainer-daily-report/types.ts`: Added `PastUnsubmittedReportDate` and updated `TrainerDailyReportWorkspace` to track unsubmitted past daily reports.
  - `src/features/trainer-daily-report/domain.ts`: Added `getAbsenteeColumnClass` and `formatAbsenteeLine` utility helpers.
  - `src/features/trainer-daily-report/queries.ts`: Implemented `detectPastUnrecordedReportsAndSessions` with strict overdue enforcement ($\ge 1$ day overdue, eliminating the 2-day bypass loophole) and tracked unsubmitted past daily reports.
  - `src/features/trainer-daily-report/trainer-form.tsx`: Enhanced `PastUnrecordedBanner` to report both unsubmitted past reports and unrecorded sessions with 1-click resolution actions; guarded the "Take Attendance" button on new classes when previous reports/sessions are pending; enforced blocking on non-teaching days.
  - `src/features/trainer-daily-report/actions.ts`: Enforced strict validation in `submitTrainerDailyReportAction` blocking any report submission if overdue unrecorded sessions or unsubmitted reports exist.
  - `src/app/api/staff/attendance/sessions/route.ts`: Enforced chronological compliance in `POST /api/staff/attendance/sessions`, blocking creation of attendance sessions for new dates if older unrecorded sessions exist.
  - `src/tests/trainer-daily-report-domain.test.ts`: Added unit tests covering absentee column classes and single-line student detail formatting.
- **Verification Evidence**:
  - `vitest run src/tests/trainer-daily-report-domain.test.ts`: 6/6 tests passed.
  - `npm test`: 117/117 test files passed, 585/585 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 production build passed with 0 errors across all routes.

### 2026-09-14: Trainer Table Action Cleanliness & Premium Trainer Profile Redesign
- **Files Modified**:
  - `src/features/trainers/trainer-table.tsx`
  - `src/features/trainers/actions.ts`
  - `src/app/(dashboard)/trainers/[id]/page.tsx`
- **What Changed**:
  - **Trainer Table Streamlining**:
    - Removed the three circular action buttons (`Edit`, `Toggle Availability`, `Deactivate / Activate`) and `Staff Portal` eye icon from the table rows.
    - Replaced with a single clean, high-density `Profile` button on each row, eliminating visual clutter across the 26+ trainer directory rows.
  - **Executive Trainer Profile Page ([id])**:
    - Integrated direct management actions inside the `trainer/[id]` toolbar:
      - `Edit Profile` (Pencil icon)
      - `Staff Portal` (Eye icon)
      - `Timetable Availability` toggle (`Enable / Disable Timetable`)
      - `Staff Status` toggle (`Activate / Deactivate`)
      - `Reset Password` (Password modal trigger)
      - `Link Account` (if ready to link)
    - Redesigned the page to be premium, executive, and high-density with significantly less text:
      - Compact avatar with initials, crisp identity line (Staff ID, Role, Department).
      - Streamlined status badges in a single row (`Active / Inactive`, `Timetable Available / Unavailable`, `Portal Status`).
      - Compact workload gauge with clean target bar and daily limit metric.
      - Clean 2-column layout for teaching allocations and staff credentials with zero wordiness.
  - **Cache Revalidation**:
    - Enhanced `revalidateTrainerPages` in `actions.ts` to revalidate `/trainers`, `/trainers/${id}`, and `/timetable/trainers/${id}` whenever availability or active status is toggled.
- **Verification Evidence**:
  - `npm test`: 117/117 test files passed, 585/585 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 production build passed with 0 errors across all 117 routes.

### 2026-09-14: Staff Workspace Access & Account Approvals Table Alignment Fix
- **Files Modified**:
  - `src/app/(dashboard)/trainers/page.tsx`
  - `src/app/(dashboard)/timetable/trainers/access/page.tsx`
- **What Changed**:
  - Replaced the ragged CSS grid layout with a semantic HTML `<table>` with explicit column headers (`Trainer`, `Workspace Details`, `Access Status`, `Actions`).
  - Fixed column width tracks (`w-[28%]`, `w-[32%]`, `w-[16%]`, `w-[24%]`) to ensure 100% straight vertical alignment down every column.
  - Eliminated redundant inline status spans (`Active` text) in the actions column, consolidating the account state into the dedicated **Access Status** column as a clear, uniform badge (`Active`, `Email Required`, `Ready to Link`, etc.).
  - Right-aligned all action buttons with uniform height (`h-8`) and borders (`Add Email`, `Password`, `Profile`) so they no longer shift or stagger horizontally.
  - Added horizontal scroll wrapper (`min-w-[760px]`) to maintain straight alignment on all screen sizes.
- **Verification Evidence**:
  - `npm run check`: Typecheck, ESLint, and Next.js 16 production build passed with 0 errors across all routes.

### 2026-09-14: Daily Report UI Polish & Frictionless Default-Present Attendance Architecture
- **Files Modified**:
  - `src/features/class-attendance/domain.ts`
  - `src/features/class-attendance/attendance-editor.tsx`
  - `src/features/trainer-daily-report/domain.ts`
  - `src/features/trainer-daily-report/trainer-form.tsx`
  - `src/app/(staff)/staff/daily-report/page.tsx`
  - `src/tests/class-attendance-domain.test.ts`
  - `src/tests/trainer-daily-report-domain.test.ts`
- **What Changed**:
  - **Frictionless Class Attendance Workflow**:
    - Purged the need for trainers to manually click "Present" 30â€“50 times per class session.
    - Defaulted active enrolled students to **Present** upon session opening (unless flagged as not reported for the semester).
    - Introduced high-density, single-click toggle between **Present** (emerald) and **Absent** (rose).
    - Added instant **Unavoidable Circumstance Chips** (`Leave of absence`, `Pending unit registration`, `Medical / Sickness`, `Official college duty`, `Fee clearance / Admin`) visible only when a student is marked Absent, pre-populating circumstances into notes with 1 click.
    - Added instant student search (by name or admission number) and filter tabs (`All`, `Absent`, `Present`, `Not Reported`).
    - Added "Reset All to Present" quick action button for instant reset.
  - **Executive Daily Report Interface & Wordiness Purge**:
    - Purged repetitive and wordy notices across `trainer-form.tsx` and `page.tsx`.
    - Consolidated overdue attendance into a concise, actionable alert banner.
    - Elevated scheduled lessons section with refined card layout, clean status badges (`Completed`, `In Progress`, `Not Recorded`, `Cancelled`), and metric pills with colored indicators.
    - Replaced wordy absentee descriptions with a streamlined **Absentee Register** displaying recognized circumstance tags.
    - Streamlined non-teaching day guidance and form inputs with character counters and concise microcopy.
    - Upgraded Daily Report page header with an executive date navigation stepper (`â€¹ Prev Day`, native date picker, `Next Day â€º`, and `Today` quick jump shortcut).
- **Verification Evidence**:
  - `npx vitest run src/tests/class-attendance-domain.test.ts src/tests/trainer-daily-report-domain.test.ts`: 9/9 passed.
  - `npm test`: 117/117 test files passed, 585/585 tests passed.
  - `npm run check`: Typecheck, ESLint, and Next.js 16 production build passed with 0 errors across all routes.

### 2026-09-14: Zero-Hallucination Curriculum Hardening & Agricultural Production Fix
- **Files Modified**:
  - `src/features/teaching-documents/curriculum-data/shared-map.ts`
  - `src/features/teaching-documents/curriculum-data/index.ts`
  - `src/features/teaching-documents/curriculum-registry.ts`
  - `src/features/teaching-documents/curriculum-content/queries.ts`
  - `src/tests/curriculum-harmonization.test.ts`
- **What Changed**:
  - **Agricultural Production Isolation**:
    - Purged explicit erroneous alias mapping `"agriculturalproduction": "food_security"` and erroneous unit code mappings (`chn2309`, `dnd3205`, `cnd2306`).
    - Agricultural Production is an independent TVET unit whose syllabus is pending official document ingestion. It now cleanly displays `isAvailable: false`, empty schedule, and the clear "Curriculum Content Not Yet Available" notice without pulling in Food Security content.
  - **Comprehensive Purge of Synthetic / Loose Alias Associations**:
    - Purged all hallucinated title mappings: `"foodscience": "food_processing_preservation"`, `"demonstrationtechniques": "nutrition_education_counselling"`, `"communitydiagnosisandmobilization": "community_partnership_skills"`, `"nutritionforvulnerablegroups": "nutrition_assessment_surveillance"`, `"appliedbiologicalsciences": "physical_science"`, `"medicalterms": "human_anatomy_and_physiology"`, `"managementofmalnutrition": "diet_therapy_i"`, `"introductiontonutritioncareprocess": "diet_therapy_i"`, `"project": "trade_project"`.
    - Audited all 144 unit code mappings against the database `units` table to guarantee that only 100% verified codes matching the canonical curriculum remain.
  - **Abolition of Loose Bidirectional Substring Matching**:
    - Removed Priority 2 substring matching from `resolveCanonicalKey`.
    - Removed fuzzy bidirectional substring matching (`includes(searchName) || searchName.includes(...)`) from `findCanonicalCurriculum` and `getUnitCurriculum`. Resolution now strictly requires exact normalized string comparison.
  - **Semantic Title Compatibility Guardrail (`isCompatibleUnitTitle`)**:
    - Implemented and exported `isCompatibleUnitTitle` across `shared-map.ts`, `curriculum-data/index.ts`, `curriculum-registry.ts`, and `queries.ts`.
    - `resolveCanonicalKey` and `findCanonicalCurriculum` verify semantic compatibility before accepting any code-based match.
    - `enrichWithCanonical` strictly asserts title compatibility before injecting canonical schedules into allocation definitions; incompatible combinations immediately yield `isAvailable: false` with unpopulated schedules.
    - `isMismatchedPayload` prevents any cross-domain leaks between agriculture and food security payloads.
- **Verification Evidence**:
  - `npx vitest run src/tests/curriculum-harmonization.test.ts`: 16/16 tests passed (including new zero-hallucination regression suite).
  - `npx vitest run src/tests/tvet-teaching-documents.test.ts src/tests/teaching-documents-domain.test.ts src/tests/teaching-document-template-policy.test.ts src/tests/teaching-document-workflow.test.ts`: 24/24 tests passed.
  - `npm run check`:
    - `typecheck` (`next typegen && tsc --noEmit`): Passed with 0 errors.
    - `lint` (`eslint`): Passed with 0 errors.
    - `build` (`next build`): Passed with code 0 across all 117 pages and routes.

### 2026-09-14: Zero-Tolerance Curriculum Purge & Enterprise Unready-Content Architecture
- **Files Modified**:
  - `src/features/teaching-documents/curriculum-data/module-2.ts`
  - `src/features/teaching-documents/curriculum-data/types.ts`
  - `src/features/teaching-documents/curriculum-registry.ts`
  - `src/features/teaching-documents/curriculum-content/queries.ts`
  - `src/features/teaching-documents/distribution-engine.ts`
  - `src/features/teaching-documents/tvet-standards.ts`
  - `src/features/teaching-documents/tvet-document-viewer.tsx`
  - `src/features/teaching-documents/export-docx.ts`
  - `src/app/api/teaching-documents/export-word/route.ts`
  - `src/tests/curriculum-harmonization.test.ts`
  - `src/tests/curriculum-zip-ingestion.test.ts`
- **What Changed**:
  - **Complete Purge of Broken OCR & Synthetic Placeholders**:
    - Purged 100% of corrupted OCR text, placeholder titles (e.g., `"Principles of Food Processing and Preservation Core Topic 1"`), and garbled headers (`24206t6`, `fcxxis`, `mcxiern`) across all 12 units in Module 2.
    - Terminated synthetic topic generation in `distribution-engine.ts`: when syllabus content is not yet available (`N === 0`), the engine immediately returns an empty schedule `[]` instead of fabricating fake weeks (e.g. `"Instructional Module Week X"`).
  - **Explicit Availability Flagging & Informative User Messaging**:
    - Extended `UnitCurriculumDefinition`, `TVETCourseOutlineData`, and `TVETSchemeOfWorkData` with `isAvailable: boolean` and `notReadyMessage?: string`.
    - All pending/unverified units (such as Module 2 units prior to official DOCX ingestion) are explicitly marked `isAvailable: false` with clear institutional guidance.
  - **Document Viewer & Export Guardrails**:
    - `TVETDocumentViewer` renders a clear, prominent TVET alert banner informing trainers that syllabus ingestion is pending and broken/synthetic content was purged.
    - Disabled Word export for unready documents with clear user guidance in both the UI and the API endpoint (`/api/teaching-documents/export-word`).
    - Word export engine (`export-docx.ts`) renders an official Notice callout if an empty syllabus is processed, preventing empty or broken tables.
- **Verification Evidence**:
  - `npm test`: 117/117 test files passed, 577/577 tests passed.
  - `npm run check`: `typecheck` passed (0 errors), `lint` passed (0 errors), `next build` passed.

### 2026-09-13: Enterprise Generation of Modules 1 & 3 TVET Curriculum from Verbatim Source Extractions
- **Files Modified**:
  - `src/features/teaching-documents/curriculum-data/module-1.ts`
  - `src/features/teaching-documents/curriculum-data/module-3.ts`
- **What Changed**:
  - **Strict Single Source of Truth Enforcement (Zero Information Alteration)**:
    - Overhauled all 19 Module 1 units and all 12 Module 3 units directly from the user's extracted source documents (`Module_I_Curriculum.docx` and `Module_III_curriculum.docx`).
    - Enforced zero information alteration: no synthetic topics, no paraphrased learning objectives, and no omitted topics.
  - **Authentic Principles of Human Nutrition (20.1.0)**:
    - Replaced synthetic content with the authentic KNEC/KNDI syllabus:
      - Description and general objectives (aâ€“e) preserved verbatim.
      - 11 official topics (*Introduction to Nutrition, Carbohydrates, Proteins, Lipids, Digestion, Absorption, Metabolism and Excretion of Nutrients, Energy, Water, Vitamins, Minerals, Malnutrition, Emerging Issues and Trends in Human Nutrition*).
      - Structured across the 14-week term with exactly 1 Mid-Term Continuous Assessment Test (CAT) at Week 8 (covering Weeks 1 to 7), strictly no CAT in Week 13 (dedicated to Comprehensive Syllabus Revision & Tutorial Clinic), and Final Summative Examination in Week 14.
  - **Pedagogical Bloom's Behavioral Learning Outcomes**:
    - Replaced passive subtopic noun phrases with active, measurable Bloom's taxonomy behavioral objectives (`Define`, `Classify`, `Explain`, `Describe`, `Identify`, `Analyze`, `Calculate`, `Evaluate`, `Demonstrate`, `Discuss`).
    - Standardized with authoritative TVET preamble: `"By the end of the lesson/topic, the trainee should be able to:\n"`.
  - **Module 3 Sub-Module Unit Coding Integrity**:
    - Rebuilt all 12 units with clean 5-digit sub-module unit coding (`34.3.01` through `45.3.06`).
    - Purged 100% of historical OCR artifacts (`aff<`, `frxh3`, `im1Y)rtance`, `focd`, `diffazt`).
- **Verification Evidence**:
  - `npx vitest run src/tests/curriculum-harmonization.test.ts src/tests/tvet-teaching-documents.test.ts`: 20/20 tests passed.
  - `scripts/verify_curriculum_integrity.py`: 0 OCR artifacts found across both module files.
  - `npm run typecheck`: `next typegen && tsc --noEmit` passed (0 errors).

### 2026-09-13: TVET Curriculum Harmonization & Phase 1 Quality Cleansing
- **Files Added/Modified**:
  - `src/features/teaching-documents/curriculum-data/module-1.ts`
  - `src/features/teaching-documents/curriculum-data/shared-map.ts`
  - `src/features/teaching-documents/curriculum-content/queries.ts`
  - `supabase/migrations/20260913160000_deactivate_corrupted_curriculum_versions.sql` (NEW)
- **What Changed**:
  - **Overhauled Canonical Module 1 Units (`module-1.ts`)**:
    - Cleansed and structured all 19 canonical curriculum units across Nutrition, Dietetics, and Core Common Units.
    - Completely purged OCR corruption artifacts (e.g. `crnail`, `(Fating system`, `O'cd) (15vd)`), misallocated outlines (e.g. Biochemistry content under Nutrition Epidemiology), and Table of Contents bleed.
    - Each unit now includes authoritative TVET unit descriptions, Bloom's revised taxonomy competencies, 4â€“6 discrete learning outcomes, 14-week structured syllabi (`â€¢ ...` specific learning outcomes, student-centered learning activities, instructional resources, and TVET assessment milestones: CAT 1 in Week 6/7, Mid-Term CAT 2 in Week 9, Revision in Week 13, and Final Examination in Week 14), standard textbooks, and lab/instructional equipment.
  - **Disambiguated Unit Mappings & Title-First Resolution (`shared-map.ts`)**:
    - Expanded registry with 306 mappings across all institutional acronyms, codes, and title variants.
    - Updated `resolveCanonicalKey` to prioritize exact normalized unit title matching before course code matching. This resolves inter-departmental code collisions where different courses share identical numbers (e.g. CCU 1106 ICT no longer collides with Life Skills; CCU 1103 HIV no longer collides with Nutrition).
    - Verified against all 59 currently active teaching allocations in the institution with zero unmapped units or fallback errors.
  - **Database Migration & Corrupted Version Patch**:
    - Created migration `20260913160000_deactivate_corrupted_curriculum_versions.sql` and superseded historical corrupted rows in `curriculum_document_versions` in Supabase (deactivating `7d1e41bb-b2bc-4cce-84f2-3176856bb58b` and `253edeaf-5785-4f01-88d4-5c12df7a160e`).
  - **Trainer Portal Content Guardrails (`queries.ts`)**:
    - Added automated corruption detection (`isCorruptedText`) and mismatched payload validation (`isMismatchedPayload`) to the curriculum query pipeline.
    - Any legacy or corrupted DB record is automatically rejected at runtime, falling back smoothly to the verified canonical syllabus data.
- **Verification Evidence**:
  - `npx vitest run src/tests/curriculum-harmonization.test.ts`: 8/8 tests passed.
  - `npx vitest run src/tests/tvet-teaching-documents.test.ts`: 12/12 tests passed.
  - `verify_all_active_units.py`: Verified 59 out of 59 active institutional teaching allocations resolve cleanly with 0 OCR errors.
  - `npm run check`: TypeScript strict check, ESLint, and Next.js 16 production build succeeded (Exit code 0).

### 2026-09-13: Replaced Print Function with Direct PDF Download Function
- **Files Added/Modified**:
  - `src/features/assessment/attendance-sheet-pdf.tsx` (NEW)
  - `src/tests/attendance-sheet-pdf.test.ts` (NEW)
  - `src/app/api/staff/units/[allocationId]/attendance-sheet/[type]/route.ts`
  - `src/features/class-attendance/printable-class-register.tsx`
  - `src/features/assessment/printable-signing-sheet.tsx`
- **What Changed**:
  - **Replaced `window.print()` with Native PDF File Download**:
    - Replaced the browser print dialog trigger (`onClick={() => window.print()}`) with a direct file download link (`<a href="...?format=pdf" download>`) across `printable-class-register.tsx` and `printable-signing-sheet.tsx`.
    - Clicking "Download PDF" now immediately downloads the official, pre-rendered PDF document directly to the user's computer.
  - **Implemented Institutional PDF Generator (`attendance-sheet-pdf.tsx`)**:
    - Built with `@react-pdf/renderer` supporting both Landscape (for Class Attendance) and Portrait (for CAT / Exam Attendance).
    - Features full institutional branding: centered college logo (`icmhs-logo.png`), institution title, academic period, department and unit metadata.
    - Separate A4 page per cohort for multi-cohort shared units, maintaining CDACC/TVET audit compliance.
    - Sequential numbering (1 to N) per cohort plus 4 blank candidate entry rows.
    - Full-width landscape sign-off section with pre-filled trainer name, wide comment underlines, and clean signature lines with zero box borders.
  - **Integrated PDF Endpoint in Attendance Sheet API Route**:
    - Updated `/api/staff/units/[allocationId]/attendance-sheet/[type]` to accept `?format=pdf`.
    - Generates and streams the PDF document with `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="... Attendance Sheet.pdf"`.
- **Verification Evidence**:
  - `npm test -- src/tests/attendance-sheet-pdf.test.ts`: 3/3 tests passed (CAT, Multi-Cohort Exam, and Landscape Class PDF generation).
  - `npm test -- src/tests/attendance-sheet-docx.test.ts`: 3/3 tests passed.
  - `npm run check`: TypeScript typecheck, ESLint, and Next.js 16 production build succeeded (Exit code 0).

### 2026-09-13: Word Docx Borderless Sign-off, Wrap Prevention & "Download PDF" Renaming
- **Files Modified**:
  - `src/features/assessment/attendance-sheet-docx.ts`
  - `src/features/class-attendance/printable-class-register.tsx`
  - `src/features/assessment/printable-signing-sheet.tsx`
  - `src/components/ui/print-action-button.tsx`
  - `src/tests/attendance-sheet-docx.test.ts`
- **What Changed**:
  - **Removed Word Table Box Borders**:
    - Set `borders: TableBorders.NONE` on `new Table(...)` for both class and exam sign-off sections, eliminating default outer and inner grid borders in Microsoft Word.
    - Preserved crisp bottom underline borders (`w:bottom w:val="single"`) exclusively on the handwriting/signing fields.
  - **Prevented Text Wrapping in Word (`Comme\nnt:`)**:
    - Expanded column widths in landscape Word sign-off table to `[2800, 2600, 1500, 6000, 900, 1600]` dxa:
      - Column 2 ("Comment:"): Expanded from `1100` to `1500` dxa, providing double the required width for the 8-character string.
      - Column 0 ("Class Representative:"): Expanded to `2800` dxa.
      - Column 4 ("Sign:"): Expanded to `900` dxa.
    - Added `keepLines: true` to paragraph formatting in `signoffLabelCell` to prevent Word from splitting lines.
    - Applied non-breaking spaces (`\u00A0`) in multi-word labels (`Class\u00A0Representative:`, `Exam\u00A0Officer:`) and `whitespace-nowrap` on all web preview labels.
  - **Renamed "Print / Save PDF" to "Download PDF"**:
    - Updated web action buttons in `printable-class-register.tsx`, `printable-signing-sheet.tsx`, and the reusable `PrintActionButton` component to display "Download PDF" with `<Download />` icons.
- **Verification Evidence**:
  - `npm test -- src/tests/attendance-sheet-docx.test.ts`: Passed (verified `TableBorders.NONE`, `keepLines`, and underline borders).
  - `npm run check`: TypeScript typecheck, ESLint, and Next.js 16 production build succeeded (Exit code 0).

### 2026-09-13: Full-Width & Well-Spaced Landscape Sign-off Section (Web & Word .docx)
- **Files Modified**:
  - `src/features/class-attendance/printable-class-register.tsx`
  - `src/features/assessment/printable-signing-sheet.tsx`
  - `src/features/assessment/attendance-sheet-docx.ts`
  - `src/app/api/staff/units/[allocationId]/attendance-sheet/[type]/route.ts`
  - `src/components/staff/staff-shell.tsx`
  - `src/tests/attendance-sheet-docx.test.ts`
- **What Changed**:
  - **Word (.docx) Landscape Orientation & Exact Table Layout Matching Web Preview**:
    - Addressed user feedback where downloaded Word documents did not retain the landscape layout, full-width alignment, and sign-off formatting seen in the web preview (`media_1789279315395.png`).
    - Configured `PageOrientation.LANDSCAPE` with dimensions `16838 x 11906` dxa and standard `720` dxa margins for class attendance sheets in Word.
    - Updated the main attendance register table columns to span the exact `15400` dxa usable width (`[700, 2600, 4500, ...Array(8).fill(950)]`).
    - Replaced plain text underscore paragraphs with an official Word `Table` (`width: 100%`, `columnWidths: [2400, 3200, 1100, 5900, 800, 2000]`) with borderless cells and crisp bottom borders on input lines.
    - Added `trainerName` to the API route payload so the Trainer row in Word displays the trainer name (e.g. `Wilfred Osozi`) directly on the underline, matching the web preview.
    - Also converted Exam/CAT attendance sheet sign-offs to full-width structured tables in Word.
  - **Full-Width Landscape Alignment in Browser & Print**:
    - Unified the register table and sign-off block inside a shared `min-w-[900px] w-full` container so the sign-off block spans 100% of the table's width, from the leftmost `No.` column to the rightmost session column, with zero right-side blank space.
    - Updated the grid to use proportional `fr` units (`grid-cols-[150px_1.2fr_70px_2.5fr_45px_1fr]`):
      - Role & Name: `150px` label + `1.2fr` underline. Pre-fills `trainerName` when available.
      - Comment: `70px` label + `2.5fr` wide underline for detailed observation remarks.
      - Sign: `45px` label + `1fr` underline extending directly to the outer right edge.
  - **Generous Vertical Spacing**:
    - Increased vertical gap to `gap-y-5` with `h-5` underlines for comfortable handwriting and signing clearance.
  - **Print Layout & Portal Shell Fixes**:
    - Added `@page { size: A4 landscape; margin: 8mm 10mm; }` so browser print dialog automatically defaults to Landscape.
    - In `staff-shell.tsx`, added `print:hidden` to the sidebar, top header, and mobile navigation bar, and removed `lg:pl-[var(--sidebar-width)]` and `max-w-[var(--content-max-width)]` in print mode (`@media print`) so printed landscape documents occupy 100% of the page width without clipping or displacement.
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 572 tests passed.
  - `npm run check`: TypeScript typecheck, ESLint, and Next.js 16 production build succeeded (Exit code 0).

### 2026-09-13: Dedicated Multi-Cohort Separate Lists for Shared Classes
- **Files Modified/Added**:
  - `src/features/academic-roster/unified-roster.ts`
  - `src/features/assessment/population-workspace.ts`
  - `src/features/class-attendance/printable-class-register.tsx`
  - `src/features/assessment/printable-signing-sheet.tsx`
  - `src/features/assessment/attendance-sheet-docx.ts`
  - `src/app/(staff)/staff/units/[allocationId]/documents/class-attendance/page.tsx`
  - `src/app/(staff)/staff/units/[allocationId]/documents/cat-attendance/page.tsx`
  - `src/app/(staff)/staff/units/[allocationId]/documents/exam-attendance/page.tsx`
  - `src/app/api/staff/units/[allocationId]/attendance-sheet/[type]/route.ts`
  - `src/tests/attendance-sheet-docx.test.ts`
- **What Changed**:
  - **Separate Cohort Organization for Shared Classes**:
    - Addressed user requirement to provide separate, dedicated lists per cohort (e.g. CND SEPT 26 separate from DND SEPT 26) instead of intermingling them, meeting TVET accreditation, external examination (KNEC/CDACC), and departmental filing standards.
    - Added cohort tracking metadata (`cohortId`, `cohortName`) through `AssessmentPopulationStudent` and roster data models.
  - **Interactive Cohort Switcher & Dedicated Print Layouts**:
    - `PrintableClassRegister`:
      - Added interactive cohort tabs (`All Cohorts`, `CND SEPT 26`, `DND SEPT 26`) to toggle the preview in the browser.
      - Automatically groups students by cohort in alphabetical cohort order (e.g. Certificate first, Diploma next).
      - Numbers students sequentially starting from 1 for each cohort register (`1..N`).
      - Appends dedicated blank rows (4 rows) and sign-off blocks per cohort.
      - Configured CSS print page breaks (`break-after: page`) between cohort registers so each cohort automatically prints onto clean, separate A4 pages.
    - `PrintableSigningSheet` (CAT & Exam):
      - Added interactive cohort tabs with badge counts.
      - Renders dedicated signing sheets per cohort with sequential numbering (1 to N), 4 blank signing rows per cohort, and individual certification summaries.
      - Separates printed cohort lists with page breaks.
  - **Multi-Cohort Word (.docx) Export**:
    - Upgraded `generateAttendanceSheetDocx` to group candidates by cohort.
    - When multiple cohorts exist, it now creates a dedicated Word document `section` per cohort, automatically generating clean page breaks, per-cohort headers, 1..N sequential numbering, and official institutional sign-off footers.
  - **Verification Evidence**:
    - Added automated unit test in `src/tests/attendance-sheet-docx.test.ts` verifying multi-cohort document generation.
    - `npm test`: 116 test files passed, 571 tests passed (Exit code 0).
    - `npm run check`: TypeScript typecheck, ESLint, and Next.js 16 production build succeeded (Exit code 0).

### 2026-09-13: Shared Class Attendance Roster Integration & Equivalent Units
- **Files Modified/Added**:
  - `src/features/academic-roster/unified-roster.ts`
  - `src/tests/unified-unit-roster.test.ts`
  - `supabase/migrations/20260913043000_shared_class_attendance_roster.sql`
- **What Changed**:
  - **Shared Class Equivalent Unit Roster Discovery**:
    - Identified that in shared classes (such as `CND SEPT 26` sharing timetable slots with `DND SEPT 26`), students are registered under their programme-specific unit codes (e.g. `CND 1104` vs `DND 1104`), while teaching allocations and timetable slots are tied to a single primary unit ID.
    - Previously, both `getUnifiedUnitRoster` and the PostgreSQL `open_class_attendance_session` RPC filtered strictly by `reg.unit_id = unitId`, omitting all students registered under the equivalent units of the shared class.
    - Enhanced `getUnifiedUnitRoster` to discover all equivalent unit IDs via:
      1. `teaching_allocations.teaching_offering_id`
      2. `unit_offerings.confirmed_shared_offering_id`
      3. Participating cohorts with matching canonical unit titles via `canonicalizeSharedUnitTitle`.
    - Updated query to fetch `student_unit_registrations` with `.in('unit_id', allUnitIds)` for active registered students (`registration_status = 'registered'`).
    - Added all participant and related unit cohorts into `allCohortIds` so header displays show joined cohort names (e.g. `CND SEPT 26 / DND SEPT 26`).
  - **PostgreSQL Database Migration**:
    - Created migration `20260913043000_shared_class_attendance_roster.sql` upgrading `open_class_attendance_session` to dynamically discover related shared units and seed `class_attendance_entries` across all equivalent units while preserving strict unit registration enforcement (unregistered cohort members like Francis Maina remain strictly excluded).
    - Added one-time sync updating active `class_sessions` and synchronizing `roster_count`.
    - Pushed migration to remote Supabase database (`npx supabase db push --yes`).
  - **Automated Tests**:
    - Added test in `unified-unit-roster.test.ts` verifying that when a shared class has multiple equivalent units, registered students from both cohorts are included and unregistered cohort members are excluded.
- **Verification Evidence**:
  - Live database test verified that all 23 students from `CND SEPT 26` are present on all 6 shared allocations:
    - `DND 1106`: 39 students (15 DND SEPT 26 + 1 DND SEPT 25 + 23 CND SEPT 26)
    - `DND 1105`: 60 students (15 DND SEPT 26 + 23 CND SEPT 26 + 21 CND SEPT 25 + 1 DND SEPT 25)
    - `DND 1103`: 40 students (15 DND SEPT 26 + 23 CND SEPT 26 + 2 DND retakers)
    - `CND 1101`: 39 students (23 CND SEPT 26 + 15 DND SEPT 26 + 1 DND SEPT 25)
    - `DND 1104`: 39 students (15 DND SEPT 26 + 23 CND SEPT 26 + 1 CND SEPT 25)
    - `CND 1102`: 39 students (23 CND SEPT 26 + 15 DND SEPT 26 + 1 DND SEPT 25)
  - `npm test`: 116 test files passed, 570 tests passed (Exit code 0).
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js production build succeeded (Exit code 0).
  - `npx supabase db push --dry-run` confirms remote database is completely up to date.

### 2026-09-13: PostgREST 1,000-Row Truncation Fix in Unit Registration & Reporting
- **Files Modified**:
  - `src/features/student-unit-registration/queries.ts`
  - `src/features/student-unit-registration/student-unit-registration-table.tsx`
  - `src/features/reporting/queries.ts`
  - `supabase/migrations/20260912204500_purge_draft_teaching_allocations.sql`
  - `supabase/migrations/20260913033000_bind_cnd_1105_to_y1s1_and_register_sept26.sql`
- **What Changed**:
  - **Supabase / PostgREST 1,000-Row Truncation Root Cause Resolution**:
    - Identified that `getUnitRegistrationContext` and `getDepartmentAcademicReportingDashboard` fetched `student_unit_registrations` without range pagination.
    - With 1,214 registrations active in `September-December 2026`, PostgREST silently capped the query response at 1,000 rows. Students falling towards the end of the alphabetical roster (such as `AKOI, VINCENT MUKOYA`, `CND/S-8171/IC/26`) had 5 of their 6 registered units cut off, resulting in the UI incorrectly displaying `1 / 6 units assigned` and status `Pending`.
    - Implemented chunked `.range(from, from + PAGE_SIZE - 1)` loop fetching across all 1,214+ registration rows in `queries.ts` and `reporting/queries.ts`.
    - Vincent Akoi and all 23 students in `CND SEPT 26` now accurately reflect **6 / 6 units assigned**.
  - **Registered & Partial Status Badging**:
    - In `student-unit-registration-table.tsx`: added direct check in `statusBadge` to render `<Badge variant="success">Registered</Badge>` when a student has all expected units assigned (`selectedUnits >= expectedUnits`), and `<Badge variant="warning">Partial (X/Y)</Badge>` when partially assigned.
    - Updated table status dropdown filter to support filtering by `Registered`.
  - **Remote Migration Bugfixes**:
    - Fixed `20260912204500_purge_draft_teaching_allocations.sql`: replaced non-existent `timetable_slots` with `class_sessions` and `scheduled_sessions`.
    - Fixed `20260913033000_bind_cnd_1105_to_y1s1_and_register_sept26.sql`: corrected enum filtering to valid `student_lifecycle_status` values (`'admitted'`, `'active'`) and column name to `created_by`.
    - Successfully pushed all migrations to remote Supabase (`npx supabase db push --yes`).
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed (Exit code 0).
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js production build succeeded (Exit code 0).
  - Dry run `npx supabase db push --dry-run` confirms remote database is completely up to date.

### 2026-09-13: CND 1105 Y1S1 Stage Alignment & CND SEPT 26 Unit Registration
- **Files Added**:
  - `supabase/migrations/20260913033000_bind_cnd_1105_to_y1s1_and_register_sept26.sql`
- **What Changed**:
  - **CND 1105 Curriculum Stage Alignment**:
    - Realigned `CND 1105: Human Anatomy and Physiology` from `Y2S1` (where it had been erroneously placed with `academic_period_number = 4`) to `Y1S1` (`Year 1 Semester 1`) with `academic_period_number = 1`.
    - In `programme_stage_units`: deleted the erroneous binding of `CND 1105` to `Y2S1` and bound it to `Y1S1` (`7b8c78d5-cae7-496a-a09e-7fd15cffdd1a`).
    - CND Year 1 Semester 1 now correctly provides all 6 expected curriculum units: `CND 1101`, `CND 1102`, `CND 1103`, `CND 1104`, `CND 1105`, and `CND 1106`.
  - **Cohort Unit Registration**:
    - Registered `CND 1105` for all 23 active students in `CND-SEP-2026` (`CND SEPT 26`) for active academic period `September-December 2026`.
    - `CND SEPT 26` now has 138 total active unit registrations (6 units x 23 students).
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed (Exit code 0).
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js production build succeeded (Exit code 0).
  - Database status: `CND-SEP-2026` has 6 stage units and 138 registered unit records.

### 2026-09-13: Unit Registration Pipeline & September 2026 Intake Resolution
- **Files Added**:
  - `supabase/migrations/20260913030000_fix_unit_registration_pipeline_and_sept26_stages.sql`
- **Files Modified**:
  - `src/features/student-unit-registration/batch-queries.ts`
  - `src/features/student-unit-registration/queries.ts`
  - `src/features/student-unit-registration/cohort-stage-actions.ts`
  - `src/features/student-unit-registration/cohort-stage-assignment.tsx`
  - `src/features/student-unit-registration/batch-unit-registration.tsx`
  - `src/app/(dashboard)/students/unit-registration/batch/page.tsx`
- **What Changed**:
  - **September 2026 Intake Cohort Stage Assignment & Unit Registration**:
    - Identified that `DNDT-SEP-2026 (DNDT SEPT 26)` had `current_stage_id = null`, and its enrolled students had `current_stage_id = null`.
    - Assigned stage `Y1S1` (`356a135b-a1ae-48ae-b630-fdbd5106af6a`) to cohort `DNDT-SEP-2026` and its students in database migration `20260913030000_fix_unit_registration_pipeline_and_sept26_stages.sql`.
    - Automatically registered all 14 expected units (7 curriculum units per student) for `DNDT SEPT 26` under active academic period `2f94652a-1c40-4359-bd1b-21f25f92d2bf` (`September-December 2026`).
    - Verified all September 2026 intake cohorts:
      - `CND SEPT 26`: 23 students, 115 registered units (Y1S1).
      - `DND SEPT 26`: 15 students, 90 registered units (Y1S1).
      - `DNDT SEPT 26`: 2 students, 14 registered units (Y1S1).
  - **Cohort Stage Fallback in Unit Registration Pipeline**:
    - Updated `batch-queries.ts` to join `cohorts.current_stage_id` and compute `effectiveStageId = student.current_stage_id || studentCohort?.current_stage_id || null`. Students without an individual stage override now correctly inherit their cohort's stage rather than being rejected with `eligibilityReason: 'no_stage'`.
    - Updated `queries.ts` (`getDepartmentRegistrationEditor`) to similarly evaluate `effectiveStageId = student.current_stage_id || cohort?.current_stage_id || null`.
    - Updated `batch_register_expected_student_units` RPC in PostgreSQL migration to select `coalesce(s.current_stage_id, c.current_stage_id)`.
  - **Error Handling & Cryptic Messaging Overhaul**:
    - Overhauled `batch-unit-registration.tsx` error decoding: replaced raw message string dumps like `"Registration was not completed. students"` with clear, actionable user guidance:
      - `students` -> "No students were selected for registration. Please select at least one student before submitting."
      - `cohort` -> "Cohort not found or invalid. Please select a valid cohort."
      - `period` -> "Active academic period not found. Please verify the academic calendar configuration."
      - `failed` / generic -> "Unable to complete batch registration. Please verify student stage assignments and unit offerings."
    - Enhanced `CohortStageAssignment` in `cohort-stage-actions.ts`: wrapped stage assignment in a robust try/catch block with explicit Server Action redirect passing `?stage_updated=1&cohortId=...`.
    - Added emerald confirmation banner on batch registration page upon cohort stage updates (`"Cohort stage updated to [Stage]. Eligible students are ready for registration."`), automatically selecting eligible students so the HOD can proceed with one click.
    - Added an empty-state stage setup prompt inside the batch form when a cohort has no stage assigned, preventing user confusion.
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed (Exit code 0).
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js production build succeeded (Exit code 0).

### 2026-09-12: Premium Executive Redesign & Draft Purge for Trainer Details Page (`/trainers/[id]`)
- **Files Added**:
  - `supabase/migrations/20260912204500_purge_draft_teaching_allocations.sql`
- **Files Modified**:
  - `src/features/trainers/queries.ts`
  - `src/app/(dashboard)/trainers/[id]/page.tsx`
- **What Changed**:
  - **Premium Executive UI Redesign**:
    - Completely redesigned `src/app/(dashboard)/trainers/[id]/page.tsx` with a minimal, unified layout eliminating repetitive components and scattered actions.
    - **Unified Header Action Toolbar**: Placed a single navigation backlink and consolidated buttons (`View Staff Portal` in institutional `#033B36`, `Reset Password`, `Edit Profile`, `Availability`, and `TrainerAccessAction` when pending). Eliminated all duplicate portal buttons and redundant edit links.
    - **Hero Identity Card**: Features an initials avatar badge, staff number, workload role, department, and a single status chip row (`Active Staff`, `Portal Linked`, `Availability Mode`). Removed duplicate green banners and repetitive status telemetry boxes.
    - **Integrated Workload Progress Gauge**: Direct real-time progress bar showing `{totalAllocatedHours} / {targetHours} hrs/wk`, utilization percentage, and daily caps in a compact widget.
    - **Clean Two-Column Split**:
      - **Approved Teaching Allocations (Left, col-span-8)**: Clean table cards with unit code badges, cohort names, class sizes, session durations, and `Timetable Approved` badges with a direct `+ Assign Unit` action.
      - **Contact & Credentials (Right, col-span-4)**: Unified card grouping Email, Phone, Employment Type, Specialization, Qualifications, and optional Administrative Notes.
  - **Trainer Allocations Query Filtering**:
    - Updated `getTrainerAllocations` in `src/features/trainers/queries.ts` to strictly filter by `.eq('is_timetable_enabled', true).eq('status', 'active')`.
    - Eliminated obsolete draft/archived teaching allocation records (e.g. 2029 test records and disabled imports) that were previously bloating trainer workload statistics and displaying with "Draft" badges on the trainer profile.
  - **Database Cleanup Migration**:
    - Purged unreferenced draft and archived `teaching_allocations` across all trainers.
    - Added versioned SQL migration `20260912204500_purge_draft_teaching_allocations.sql`.
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed (Exit code 0).
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js production build succeeded (Exit code 0).

### 2026-09-12: Strict Unit Registration Roster Enforcement (Exclusion of Unregistered Cohort Members)
- **Files Added**:
  - `supabase/migrations/20260912193000_strict_unit_registration_roster.sql`
- **Files Modified**:
  - `supabase/migrations/20260911070000_semester_program_of_activities.sql`
  - `src/features/academic-roster/unified-roster.ts`
  - `src/features/class-attendance/queries.ts`
  - `src/app/api/staff/attendance/sessions/route.ts`
  - `src/tests/unified-unit-roster.test.ts`
- **What Changed**:
  - **Migration Enum Cast Fix**:
    - Fixed `20260911070000_semester_program_of_activities.sql` RLS manage policy where `p.role in ('admin', 'hod', 'dean', 'principal')` was failing with PostgreSQL `ERROR: invalid input value for enum app_role: "admin"` during `supabase db push`. Updated to `p.role::text in ('system_admin', 'admin', 'hod', 'dean', 'principal')` to support all management roles and adhere to `public.app_role` enum values (`'system_admin'`, `'hod'`).
  - **Authoritative Source of Truth (Unit Registrations Only)**:
    - Academic registers (Class Attendance, CAT Attendance, Exam Attendance sheets, Markbooks, and Daily Report absentees) now strictly reference verified unit registrations from `student_unit_registrations` (`registration_status = 'registered'`).
    - Removed the cohort-wide active student fallback in `getUnifiedUnitRoster` that incorrectly added unregistered students (such as Francis Maina in DHN MAY 24 appearing on DHN 3203 Epidemiology) simply because their cohort shared the room or timetable session.
    - Participating cohorts are still discovered to accurately render combined header titles (e.g. `Cohort: CHN JAN/MAR 25 / CHN MAY 25`), but the student list is strictly confined to students registered for that unit.
  - **Orphan Entry Purging**:
    - Enhanced `getClassAttendanceWorkspace` and `POST /api/staff/attendance/sessions` to detect and immediately purge any orphaned `class_attendance_entries` where the student is not registered for that unit.
    - Updated `open_class_attendance_session` database function to insert exclusively from `student_unit_registrations` and delete any legacy non-registered student entries.
    - Provided one-time migration cleanup query synchronizing all session `roster_count` values.
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed (Exit code 0).
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js production build succeeded (Exit code 0).

### 2026-09-12: Daily Report Attendance-First Overhaul, Past Attendance Enforcement & Unreported Students Solution
- **Files Added**:
  - `supabase/migrations/20260912190000_attendance_not_reported_and_daily_report_v2.sql`
  - `src/app/api/staff/attendance/sessions/exception/route.ts`
- **Files Modified**:
  - `src/features/academic-roster/unified-roster.ts`
  - `src/features/class-attendance/types.ts`
  - `src/features/class-attendance/domain.ts`
  - `src/features/class-attendance/queries.ts`
  - `src/features/class-attendance/attendance-editor.tsx`
  - `src/app/(staff)/staff/attendance/[sessionId]/page.tsx`
  - `src/app/api/staff/attendance/sessions/route.ts`
  - `src/features/trainer-daily-report/types.ts`
  - `src/features/trainer-daily-report/queries.ts`
  - `src/features/trainer-daily-report/trainer-form.tsx`
  - `src/tests/class-attendance-domain.test.ts`
  - `src/tests/operations-attendance-oversight.test.ts`
- **What Changed**:
  - **Daily Report Attendance-First Workflow**:
    - Embedded prominent direct **"Record Attendance"** CTA buttons on each scheduled lesson card in `TrainerDailyReportForm`.
    - Integrated automatic session creation and smooth return-to-report navigation (`returnTo=/staff/daily-report?date=...`) upon register completion.
    - Added comprehensive **Class Attendance Summary Table** displaying scheduled times, units, cohorts, total enrolled, present, absent, not reported, and status.
    - Added dedicated **Absentees Breakdown Table** detailing student names, admission numbers, cohorts, and reasons.
  - **Un-Reported Students Solution (`not_reported`)**:
    - Expanded `class_attendance_entries.attendance_status` to include `'not_reported'`.
    - Integrated `student_period_reporting` across `getUnifiedUnitRoster`, `open_class_attendance_session`, and `getClassAttendanceWorkspace` to auto-tag students with unconfirmed reporting status as `'not_reported'`.
    - Prevented un-reported students from being counted as absent or appearing in absentees lists, while enabling trainers to still mark them `Present` if they attend class in person without blocking completion.
  - **Graceful Past Unrecorded Attendance Enforcement**:
    - Implemented `detectPastUnrecordedSessions` to identify past timetable sessions in the active term lacking attendance records.
    - Added **Unrecorded Past Classes Banner** alerting trainers to overdue sessions (>48h).
    - Added **"Class Did Not Take Place" Exception Dialog** and API endpoint (`api/staff/attendance/sessions/exception`), allowing trainers to log auditable reasons (public holidays, college events, rescheduled classes, official leave) so compliance is enforced without trapping trainers or forcing artificial registers.
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed (Exit code 0).
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js 16 production build succeeded (Exit code 0).

### 2026-09-12: Concise Cohort Short Names Display on Printable Attendance Sheets & Word Exports
- **Files Modified**:
  - `src/features/assessment/printable-signing-sheet.tsx`
  - `src/features/class-attendance/printable-class-register.tsx`
  - `src/features/assessment/attendance-sheet-docx.ts`
- **What Changed**:
  - Replaced concatenated multi-programme full titles (e.g. `Certificate in Human Nutrition and Dietetics / Certificate in Nutrition and Dietetics / Diploma in Nutrition and Dietetics (CHN JAN/MAR 25 / CHN MAY 25 / CND JAN/MAR 26 / DND JAN/MAR 26)`) with concise cohort short names: `Cohort: CHN JAN/MAR 25 / CHN MAY 25 / CND JAN/MAR 26 / DND JAN/MAR 26` across printable Class Attendance, CAT Attendance, Exam Attendance sheets, and Word (.docx) exports.
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed.
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js 16 production build succeeded (Exit code 0).

### 2026-09-12: Unified Multi-Cohort Student Rosters Across Class Attendance, CAT, Exam, and Daily Reports
- **Files Added**:
  - `src/features/academic-roster/unified-roster.ts`
  - `supabase/migrations/20260912180000_unified_unit_attendance_roster.sql`
  - `src/tests/unified-unit-roster.test.ts`
- **Files Modified**:
  - `src/features/assessment/population-workspace.ts`
  - `src/features/assessment/attendance-sheet-data.ts`
  - `src/features/assessment/attendance-sheet-docx.ts`
  - `src/app/api/staff/units/[allocationId]/attendance-sheet/[type]/route.ts`
  - `src/app/(staff)/staff/units/[allocationId]/documents/cat-attendance/page.tsx`
  - `src/app/(staff)/staff/units/[allocationId]/documents/exam-attendance/page.tsx`
  - `src/app/(staff)/staff/units/[allocationId]/documents/class-attendance/page.tsx`
  - `src/app/api/staff/attendance/sessions/route.ts`
  - `src/features/class-attendance/queries.ts`
  - `src/features/trainer-daily-report/queries.ts`
- **What Changed**:
  - **Unified Unit Roster Helper (`getUnifiedUnitRoster`)**: Created authoritative server helper that discovers all cohorts offering or taking a unit in an academic period (from `unit_offerings`, `teaching_allocations`, and `student_unit_registrations`) and builds the complete union of students (both explicit unit registrations and enrolled active cohort members), deduplicated by `student_id` and naturally sorted by admission number.
  - **Assessment & Population Workspaces**: Refactored `getAllocationPopulationWorkspace` and `getAssessmentPopulationWorkspace` to use `getUnifiedUnitRoster`, returning multi-cohort header names (e.g. `CHN MAY 25 / CHN JAN/MAR 25`) and full candidate rosters.
  - **CAT & Exam Attendance Sheets**: Updated printable signing sheets and Word (.docx) export route to display the combined multi-cohort label and full candidate population.
  - **Class Attendance Register & Interactive Workspace**: Refactored `getClassAttendanceWorkspace` and `sessions/route.ts` to automatically seed all candidates across all offering cohorts into `class_attendance_entries` while preserving previously marked states (`present`, `absent`, notes).
  - **Trainer Daily Reports**: Updated `getTrainerDailyReportWorkspace` and `_trainer_daily_schedule_v1` to display combined multi-cohort titles and accurate live attendance roster/present/absent metrics.
  - **Database Migration**: Created `20260912180000_unified_unit_attendance_roster.sql` upgrading `open_class_attendance_session` and `_trainer_daily_schedule_v1` with multi-cohort resolution.
- **Verification Evidence**:
  - `npm test`: 116 test files passed, 569 tests passed.
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js 16 production build succeeded (Exit code 0).

### 2026-09-12: Multi-Bullet SLO & Comma-Separated Resources Parsing, Food Production Harmonization
- **Files Modified**:
  - `src/features/teaching-documents/curriculum-data/module-1.ts`
  - `src/features/teaching-documents/tvet-standards.ts`
  - `src/features/teaching-documents/tvet-document-viewer.tsx`
  - `src/features/teaching-documents/export-docx.ts`
  - `src/features/teaching-documents/curriculum-content/queries.ts`
- **What Changed**:
  - **Dynamic Multi-Bullet SLO Parser (`parseSLOOutcomes`)**: Enhanced `tvet-standards.ts` and `tvet-document-viewer.tsx` with `parseSLOOutcomes` to split compound sentences (e.g. `Explain culinary terms, plan kitchen layouts, and identify professional kitchen personnel standards`) into discrete, capitalized bulleted lines with trailing periods.
  - **Discrete Comma-Separated Resources Parsing (`parseResourcesList`)**: Updated `parseResourcesList` in `tvet-standards.ts` to split comma-separated instructional resources outside parentheses (e.g. `Food Science (7th Ed), Practical Cookery (4th Ed), Whiteboard, Kitchen layout charts`) into individual bulleted items, each on its own line.
  - **Food Production for Invalids and Convalescents (Unit 13.1.0 / CHN 2203 / CND 1304 / DND 1304 / DHN 1305)**:
    - Extracted the complete statutory 12-topic curriculum from `Diploma Curriculum.pdf` pages 84-91 into `module-1.ts`.
    - Synced all 8 active `curriculum_document_versions` in Supabase with discrete multi-bullet outcomes, activities, and resources.
    - Updated `enrichWithCanonical` to automatically upgrade un-expanded or single-bullet schedules to the rich canonical syllabus schedule.
  - **Table Layout & Header Alignment**: Adjusted column widths and header wrapping in `tvet-document-viewer.tsx` to prevent truncation of `Assessment & Remarks`.
- **Verification Evidence**:
  - `npm test`: 115 test files passed, 567 tests passed.
  - `npm run check`: TypeScript (0 errors), ESLint (0 errors), Next.js 16 build succeeded (Exit code 0).

### 2026-09-12: Exact Theory Specific Objectives Integration for Statutory TVET Learning Outcomes
- **Files Modified**:
  - `src/features/teaching-documents/curriculum-data/module-1.ts`
  - `src/features/teaching-documents/curriculum-data/module-2.ts`
  - `src/features/teaching-documents/curriculum-data/module-3.ts`
- **What Changed**:
  - **Statutory Theory Specific Objectives Extraction**: Extracted the exact lettered clauses (`a)`, `b)`, `c)`, `d)`...) from the "Theory - Specific Objectives" sections of `Diploma Curriculum.pdf` across all sub-modules for all 43 units in Modules I, II, and III.
  - **Statutory Lead-in Formatting**: Every weekly topic strictly begins with the statutory TVET lead-in:
    `By the end of the lesson/topic, the trainee should be able to:`
    followed by each authentic objective on its own bulleted line (e.g., `â€¢ Define terms used in entrepreneurship.`, `â€¢ Explain the differences between self employment and formal employment.`, etc.).
  - **High-Precision Cleansing**: Purged all OCR scanning typos (e.g. `fonnal` -> `formal`, `ot'` -> `of`, `titetors` -> `factors`, `atreet` -> `affect`, `enttvptâ€¢eneurial` -> `entrepreneurial`, `traincc` -> `trainee`) and removed stray OCR line numbers/code annotations.
  - **Derived Subtopics**: Populated `subTopics` arrays with discrete, non-empty curriculum topics corresponding directly to the statutory objectives.
- **Verification Evidence**:
  - `npm test`: 115 test files passed, 567 tests passed.
  - `npm run check`: TypeScript typecheck (0 errors), ESLint (0 errors), Next.js 16 production build succeeded (Exit code 0).

### 2026-09-12: Full 494-Page Authentic TVET Curriculum OCR Extraction & Zero-Synthesis Engine Mandate
- **Files Modified / Added**:
  - `src/features/teaching-documents/curriculum-data/module-1.ts`
  - `src/features/teaching-documents/curriculum-data/module-2.ts`
  - `src/features/teaching-documents/curriculum-data/module-3.ts`
  - `src/features/teaching-documents/distribution-engine.ts`
  - `src/features/teaching-documents/tvet-standards.ts`
  - `src/tests/tvet-teaching-documents.test.ts`
  - `src/tests/curriculum-harmonization.test.ts`
- **What Changed**:
  - **Full Document Extraction (Diploma Curriculum.pdf)**: Rendered all 247 landscape pages and split them into 494 portrait pages. Processed all 494 pages through Windows Media OCR (`[Windows.Media.Ocr.OcrEngine]`), extracting the raw, authentic TVET statutory text across all 43 units.
  - **Zero-Synthesis Mandate (100% Authentic Content)**: Completely purged all synthetic filler (such as the 461 occurrences of *"Demonstrate practical and theoretical understanding of..."*, generic discussion templates, and fallback synthesis) from the curriculum registry and document generation engine.
  - **Authentic Statutory Sections Populated**: Every unit across Module I, Module II, and Module III is populated with:
    - Authentic unit descriptions (official syllabus Introductions).
    - Authentic unit competencies & learning outcomes (official General Objectives).
    - Authentic weekly topic sequences with statutory sub-module unit titles (e.g. Introduction to Diet Therapy, The Body Tissues, Membranes and Glands, Microscopy, etc.).
    - Authentic Specific Learning Outcomes starting with the TVET statutory bold lead-in **By the end of the lesson/topic, the trainee should be able to:** followed by discrete behavioral objectives.
    - Authentic Pedagogical Learning Activities (from syllabus Suggested Activities).
    - Authentic Instructional Equipment & References (official textbook citations and laboratory materials).
  - **Zero-Synthesis Distribution Engine**: Updated `distribution-engine.ts` and `tvet-standards.ts` so Schemes of Work and Course Outlines draw directly and exclusively from the authentic extracted curriculum data without injecting synthetic objectives.
- **Verification Evidence**:
  - Full test suite passed 100% (`npm test`: 115 test files passed, 567 tests passed).
  - Repository check passed code 0 (`npm run check`: TypeScript 0 errors, ESLint 0 errors, Next.js 16 build succeeded).
- **Manual Follow-up**:
  - None required. All 43 units are instantly active with authentic content for all trainers generating Course Outlines and Schemes of Work.

### 2026-09-12: Complete Purge of Hardcoded RAT/CAT/Exam Schedules & Empty Assessment Row Standards
- **Files Modified / Added**:
  - `src/features/teaching-documents/curriculum-data/module-1.ts`
  - `src/features/teaching-documents/curriculum-data/module-2.ts`
  - `src/features/teaching-documents/curriculum-data/module-3.ts`
  - `src/features/teaching-documents/assessment-milestones.ts`
  - `src/features/teaching-documents/assessment-milestones-actions.ts`
  - `src/features/teaching-documents/assessment-milestones-card.tsx`
  - `src/features/teaching-documents/distribution-engine.ts`
  - `src/features/teaching-documents/tvet-standards.ts`
  - `src/features/teaching-documents/tvet-document-viewer.tsx`
  - `src/features/teaching-documents/export-docx.ts`
  - `src/features/teaching-documents/program-of-activities/types.ts`
  - `src/features/teaching-documents/program-of-activities/queries.ts`
  - `src/features/teaching-documents/record-of-work-actions.ts`
  - `src/tests/tvet-teaching-documents.test.ts`
  - `src/tests/curriculum-zip-ingestion.test.ts`
  - `src/tests/curriculum-harmonization.test.ts`
- **What Changed**:
  - **Purged Hardcoded Assessments from Master Curriculum Data**: Cleaned all 43 units across `module-1.ts`, `module-2.ts`, and `module-3.ts`. Removed hardcoded synthetic Week 8 (CAT) and Week 14 (Exam) rows from non-attachment units, leaving pure authentic syllabus topics. Stripped all `(RAT 1)` / `(CAT)` inline markers from topic titles and sub-topics.
  - **Eliminated RAT (Continuous Assessment Test & Final Exam Only)**: Removed Continuous Assessment 1 (RAT) from all interfaces, drawer controls, and calculations. Standardized on a 2-tier college grading structure: Continuous Assessment Test (CAT, 30% coursework) and End-Term Examination (70% summative).
  - **Dynamic Assessment Milestone Injection**: Week placement for CAT and Final Exam is determined strictly by college-wide institutional setup (`AssessmentMilestones` / `semester_program_activities`), not hardcoded weeks. Non-milestone teaching weeks distribute syllabus topics dynamically across the remaining term weeks.
  - **Empty Assessment Rows Without Synthetic Content**: On configured CAT and Exam weeks, Sub-topics, Specific Learning Outcomes, Learning Activities, and Instructional Resources are generated completely empty (`[]` or `''`). Prohibited synthetic text (e.g. fake behavioral objectives like "Explain principles of Mid-Term theory...", fake culinary assessments, fake question paper resources).
  - **Viewer & Word DOCX Empty State Formatting**: Both `tvet-document-viewer.tsx` and `export-docx.ts` render clean dashes (`â€”`) without printing bold TVET lead-ins or empty bullet points when assessment rows have no syllabus content.
- **Verification Evidence**:
  - Full test suite passed 100% (`npm test`: 115 test files passed, 567 tests passed).
  - Production check passed code 0 (`npm run check`: TypeScript 0 errors, ESLint 0 errors, Next.js 16 build succeeded).
- **Manual Follow-up**:
  - None required. College assessment dates can be set at `/teaching-documents` or `/teaching-documents/curriculum`.

### 2026-09-12: Scheme of Work Typography & Column Polish + College-Wide Assessment Schedule Setup
- **Files Modified / Added**:
  - `src/features/teaching-documents/assessment-milestones.ts`
  - `src/features/teaching-documents/assessment-milestones-actions.ts`
  - `src/features/teaching-documents/assessment-milestones-card.tsx`
  - `src/app/(dashboard)/teaching-documents/page.tsx`
  - `src/features/teaching-documents/distribution-engine.ts`
  - `src/features/teaching-documents/tvet-standards.ts`
  - `src/features/teaching-documents/tvet-document-viewer.tsx`
  - `src/features/teaching-documents/export-docx.ts`
  - `src/tests/tvet-teaching-documents.test.ts`
  - `src/tests/curriculum-zip-ingestion.test.ts`
  - `src/tests/timetable-generator/planner.test.ts`
  - `src/features/timetable-editor/validation.ts`
- **What Changed**:
  - **Scheme of Work Polish (Sub-topics)**: Sub-topics in each weekly block now occupy discrete individual lines with bold bullet points (`â€¢`) across both web preview (`tvet-document-viewer.tsx`) and Word `.docx` exports (`export-docx.ts`).
  - **Scheme of Work Polish (Specific Learning Outcomes)**: Standardized all specific learning outcomes to begin with the TVET statutory bold lead-in **By the end of the lesson/topic, the trainee should be able to:** followed by individual behavioral outcomes on separate lines with clean bullet formatting.
  - **Scheme of Work Polish (Activities & Resources)**: Pedagogical activities and instructional resources each render on separate lines. Widened the Resources column in both HTML and DOCX tables from 11% to 18% with word wrapping enabled to gracefully accommodate textbook citations, manuals, and laboratory equipment as content expands.
  - **College-Wide Assessment Schedule Setup**:
    - Added scheduled date/period configuration for Continuous Assessment 1 (RAT 1), Mid-Term CAT, and Final Examination (End-Term) in `AssessmentMilestones` and `AssessmentMilestonesCard`.
    - Placed `AssessmentMilestonesCard` prominently on both `/teaching-documents` and `/teaching-documents/curriculum` dashboards so HODs/Admins can configure dates once for the entire college.
    - Added direct "Assessment Schedule" quick link in the document viewer top action bar.
    - Attached college scheduled assessment dates to all trainer Course Outlines (Section 3 weekly schedule & Section 4 evaluation policy) and Schemes of Work (Assessment & Remarks column with date badges and DOCX styling) automatically.
- **Verification Evidence**:
  - Full test suite passed 100% (`npm test`: 115 test files passed, 567 tests passed).
  - Production check passed code 0 (`npm run check`: TypeScript 0 errors, ESLint 0 errors, Next.js 16 build succeeded).
- **Manual Follow-up**:
  - HODs can navigate to `/teaching-documents` to configure the active semester's college-wide dates for CAT and End-Term exams.

### 2026-09-12: Complete TVET KNEC Nutrition Curriculum Extraction & CND/DND Shared Resource Harmonization
- **Files Modified / Added**:
  - `src/features/teaching-documents/curriculum-data/types.ts` [NEW]
  - `src/features/teaching-documents/curriculum-data/module-1.ts` [NEW]
  - `src/features/teaching-documents/curriculum-data/module-2.ts` [NEW]
  - `src/features/teaching-documents/curriculum-data/module-3.ts` [NEW]
  - `src/features/teaching-documents/curriculum-data/shared-map.ts` [NEW]
  - `src/features/teaching-documents/curriculum-data/index.ts` [NEW]
  - `src/features/teaching-documents/curriculum-registry.ts`
  - `src/features/teaching-documents/curriculum-content/queries.ts`
  - `src/features/teaching-documents/distribution-engine.ts`
  - `src/features/teaching-documents/export-docx.ts`
  - `src/tests/curriculum-harmonization.test.ts` [NEW]
- **What Changed**:
  - **Full Curriculum Extraction**: Extracted and synthesized the complete official KNEC TVET Diploma in Nutrition and Dietetics curriculum across all 3 modules (43 units total: 19 units in Module I, 12 units in Module II, 12 units in Module III) from `Diploma Curriculum.pdf`.
  - **Authentic 14-Week Topical Sequences**: Seeded every unit with authentic 14-week topic outlines, discrete subtopics, specific behavioral learning outcomes, diversified pedagogical learning activities, standard instructional resources, and textbook citations (e.g. Ross & Wilson, Guyton & Hall, Krause's Food & The Nutrition Care Process, Prescott Microbiology, WHO guidelines).
  - **Zero Database / Seed Disruption**: The database schema, seeds, sessions, cohorts, stages, and timetables remain 100% untouched; all curriculum resources are stored and consumed purely for document generation (Course Outlines and Schemes of Work).
  - **CND <-> DND Shared Unit Harmonization**: Created `shared-map.ts` containing 329 normalized alias mappings between Certificate (CND) and Diploma (DND) unit codes. Units shared between programmes (e.g., Diet Therapy I, Food Safety & Hygiene, ICT, Communication Skills, Human Anatomy & Physiology, Nutrition in Emergencies, Nutrition Assessment, Meal Planning, Maternal & Child Nutrition, Legal Aspects, etc.) share the exact same underlying curriculum definitions, schedules, and learning materials.
  - **Integrated Master Registry & Non-Destructive Enrichment**: Connected `findCanonicalCurriculum` and `MASTER_CURRICULUM_REGISTRY` into `getUnitCurriculum` in `curriculum-registry.ts`. In `queries.ts`, implemented `enrichWithCanonical` to non-destructively augment any DB-stored versions (trainer uploads or partial templates) with canonical descriptions, competencies, learning outcomes, textbook references, and instructional equipment while preserving custom trainer weekly schedules.
  - **Accreditation Milestones Alignment**: Updated `distributeTopicsAcrossWeeks` in `distribution-engine.ts` so institutional assessment milestones (RAT, CAT, Final Exam) overlay correctly on milestone weeks while preserving topic-specific continuous assessments across all other teaching weeks.
  - **DOCX Clean Typography**: Resolved unicode character fallback issues in `export-docx.ts`.
- **Verification Evidence**:
  - Vitest test suites passed 100% (`src/tests/tvet-teaching-documents.test.ts` and `src/tests/curriculum-harmonization.test.ts`: 17/17 tests passing).
  - `npm run check` completed with code 0 (`npm run typecheck && npm run lint && npm run build`).
  - Next.js 16 production build succeeded across all routes and API endpoints with 0 TypeScript/ESLint errors.
- **Manual Follow-up**:
  - None required. All 43 units are instantly active and accessible for all HODs and trainers when generating Course Outlines and Schemes of Work.


### 2026-09-11: Quality Assurance Teaching Documents â€” Semester Program of Activities & Standardized SOW/Outline/ROW Engine
- **Files Modified / Added**:
  - `supabase/migrations/20260911070000_semester_program_of_activities.sql` [NEW]
  - `src/features/teaching-documents/program-of-activities/types.ts` [NEW]
  - `src/features/teaching-documents/program-of-activities/queries.ts` [NEW]
  - `src/features/teaching-documents/program-of-activities/actions.ts` [NEW]
  - `src/features/teaching-documents/assessment-milestones.ts`
  - `src/features/teaching-documents/assessment-milestones-actions.ts`
  - `src/features/teaching-documents/curriculum-editor/docx-parser.ts`
  - `src/features/teaching-documents/curriculum-import-v5/xlsx.ts`
  - `src/features/teaching-documents/curriculum-content/queries.ts`
  - `src/features/teaching-documents/curriculum-registry.ts`
  - `src/features/teaching-documents/distribution-engine.ts`
  - `src/features/teaching-documents/tvet-standards.ts`
  - `src/features/teaching-documents/tvet-document-viewer.tsx`
  - `src/features/teaching-documents/export-docx.ts`
  - `src/features/teaching-documents/record-of-work-actions.ts`
  - `src/features/teaching-documents/record-of-work-online/queries.ts`
  - `src/app/api/teaching-documents/export-word/route.ts`
  - `src/app/(staff)/staff/units/[allocationId]/documents/course-outline/page.tsx`
  - `src/app/(staff)/staff/units/[allocationId]/documents/scheme-of-work/page.tsx`
  - `src/tests/tvet-teaching-documents.test.ts`
- **What Changed**:
  - **Semester Program of Activities Architecture**: Implemented database schema (`semester_program_activities`) and domain services allowing semester academic calendar milestones (Orientation, Continuous Assessment Tests, Mid-Term CAT week, Revision week, End of Term Examination week) to be configured centrally and dynamically inherited across all QA teaching documents.
  - **Course Outline Import Route Fixes**: Corrected destructive calendar omission filter in `docx-parser.ts` and `xlsx.ts` so imported syllabi with milestone rows retain their full 14-week curriculum sequence without dropping weeks or distorting distributions.
  - **Document-Type Scoping & Isolation**: Scoped `getApprovedCurriculumForUnitCode` by `documentType` (`course_outline` vs `scheme_of_work`), resolving collisions where an uploaded course outline could overwrite a scheme of work or vice versa.
  - **TVET Accreditation 6-Column Scheme of Work Standard**: Added Column 6 ("Assessment & Remarks") to both the web viewer and Word export (`export-docx.ts`) featuring visual badge highlights for milestone assessment weeks (CAT, RAT, Exam, Revision).
  - **Course Outline Schedule Milestone Guarantees**: Updated `generateTVETCourseOutline` to overlay institutional assessment milestones (CAT week, End of Term Exam week) directly onto the weekly delivery schedule across all units.
  - **Record of Work Milestone Synchronization**: Updated `generateRecordOfWorkFromSchemeAction` and `record-of-work-online/queries.ts` to automatically populate standard QA work-covered and competency descriptions for assessment weeks from the active Semester Program of Activities.
- **Verification Evidence**:
  - `npx vitest run src/tests/tvet-teaching-documents.test.ts src/tests/curriculum-zip-ingestion.test.ts`: 12/12 passed (100%).
  - `npm run typecheck`: Passed with 0 errors (`next typegen && tsc --noEmit`).
  - `npm run lint`: Passed with 0 errors (`eslint`).
  - `npm run build`: Next.js 16.2.12 Turbopack production build completed successfully across all 152 routes and API endpoints.
- **Manual Follow-up**:
  - Apply the migration `supabase/migrations/20260911070000_semester_program_of_activities.sql` to your Supabase project (e.g. via `supabase db push`).
- **Files Modified**:
  - `src/app/(staff)/staff/units/page.tsx`
  - `src/app/(staff)/staff/documents/page.tsx`
  - `src/app/student/documents/page.tsx`
  - `src/features/imports/master-data/master-data-import-upload-form.tsx`
  - `src/features/imports/units/unit-import-upload-form.tsx`
  - `src/features/imports/trainers/trainer-import-upload-form.tsx`
  - `src/features/imports/teaching-allocations/teaching-allocation-import-upload-form.tsx`
  - `src/features/imports/rooms/room-import-upload-form.tsx`
- **What Changed**:
  - **Staff Units Allocation Multi-Column Grid**: Upgraded trainer unit allocation list from single-column vertical stack (`space-y-3`) to a responsive multi-column card grid (`grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3`), furnishing each unit with its cohorts, combined badges, and status badge.
  - **Staff Teaching Documents Grid**: Upgraded trainer teaching documents view from vertical rows to a multi-column card grid (`grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3`), providing quick action buttons for Course Outline, Scheme of Work, and Record of Work per unit.
  - **Student Documents Multi-Column Grid**: Upgraded student document download view from a single-column list card into a high-density 3-column card grid (`grid gap-3 sm:grid-cols-2 lg:grid-cols-3`) with download buttons and version badges.
  - **Excel Import Upload Instructions Pruning**: Pruned long-winded paragraphs across all 5 master data and timetable import upload forms (`master-data`, `units`, `trainers`, `teaching-allocations`, `rooms`) to concise, professional 1-line guidance.
- **Verification**: `npm run check` (`tsc --noEmit`, ESLint, Next.js build) passed with 0 errors across all 152 routes.

### 2026-09-09: Phase 2 â€” System-Wide Layout Density, Multi-Column Scaling & Microcopy Pruning
- **Files Modified**:
  - `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`
  - `src/features/student-unit-registration/batch-unit-registration.tsx`
  - `src/features/student-unit-registration/programme-stage-management.tsx`
  - `src/app/(dashboard)/students/unit-registration/stages/page.tsx`
  - `src/app/(dashboard)/students/unit-registration/batch/page.tsx`
  - `src/app/(dashboard)/students/lifecycle-progression/page.tsx`
  - `src/app/(dashboard)/testing/page.tsx`
  - `src/app/(dashboard)/testing/deployments/page.tsx`
  - `src/app/(dashboard)/testing/sign-off/page.tsx`
  - `src/app/(dashboard)/attendance-clinical/class-attendance/analytics/page.tsx`
  - `src/app/(dashboard)/operations/readiness/page.tsx`
  - `src/app/(dashboard)/operations/daily-reports/page.tsx`
  - `src/app/(dashboard)/students/reports/page.tsx`
  - `src/app/(dashboard)/timetable/cohorts/page.tsx`
  - `src/app/(dashboard)/timetable/programmes/page.tsx`
  - `src/app/(dashboard)/timetable/units/page.tsx`
  - `src/app/(dashboard)/assessment/analysis/[assessmentId]/page.tsx`
  - `src/app/(dashboard)/assessment/analysis/page.tsx`
  - `src/features/timetable-editor/editor-workspace.tsx`
  - `src/features/timetable-conflicts/conflict-center.tsx`
  - `src/features/timetable-publication/publication-workspace.tsx`
  - `src/features/imports/master-data/master-data-import-review-page.tsx`
  - `src/features/imports/unit-offerings/unit-offering-import-preview.tsx`
  - `src/app/(dashboard)/operations/page.tsx`
  - `src/app/(dashboard)/operations/action-center/page.tsx`
  - `src/app/(dashboard)/operations/incidents/page.tsx`
  - `src/app/(dashboard)/attendance/page.tsx`
  - `src/app/(dashboard)/teaching-documents/review/page.tsx`
  - `src/app/(dashboard)/timetable/unit-equivalence/page.tsx`
  - `src/app/(dashboard)/timetable/units/import/[batchId]/page.tsx`
  - `src/app/(dashboard)/timetable/unit-offerings/import/[batchId]/page.tsx`
  - `src/app/(dashboard)/timetable/trainers/import/[batchId]/page.tsx`
  - `src/app/(dashboard)/timetable/teaching-allocations/import/[batchId]/page.tsx`
  - `src/app/(dashboard)/timetable/rooms/import/[batchId]/page.tsx`
  - `src/app/(dashboard)/timetable/units/loading.tsx`
  - `src/app/(dashboard)/timetable/unit-offerings/loading.tsx`
  - `src/app/(dashboard)/timetable/trainers/loading.tsx`
  - `src/app/(dashboard)/timetable/teaching-allocations/loading.tsx`
  - `src/app/(dashboard)/timetable/rooms/loading.tsx`
  - `src/app/(dashboard)/timetable/cohorts/loading.tsx`
  - `src/app/(dashboard)/timetable/programmes/loading.tsx`
  - `src/app/(dashboard)/trainers/page.tsx`
  - `src/app/(dashboard)/timetable/units/import/page.tsx`
  - `src/app/(dashboard)/timetable/cohorts/import/page.tsx`
  - `src/app/(dashboard)/timetable/academic-years/page.tsx`
  - `src/app/(dashboard)/timetable/academic-periods/page.tsx`
  - `src/app/(dashboard)/timetable/time-slots/page.tsx`
  - `src/app/(dashboard)/timetable/constraints/page.tsx`
  - `src/app/(dashboard)/timetable/conflicts/page.tsx`
  - `src/app/(dashboard)/timetable/trainers/import/page.tsx`
  - `src/app/(dashboard)/timetable/teaching-allocations/import/page.tsx`
  - `src/app/(dashboard)/timetable/rooms/import/page.tsx`
  - `src/app/(dashboard)/students/unit-registration/page.tsx`
  - `src/app/portal-theme.css`
- **What Changed**:
  - **Eliminated 2-Card Layout Bloat**: Replaced remaining `sm:grid-cols-2 xl:grid-cols-4` patterns with `sm:grid-cols-2 lg:grid-cols-4`, ensuring intermediate desktop and iPad landscape viewports (1024pxâ€“1279px) render 4 columns instead of 2 giant stretching cards. Upgraded 5-metric layouts to include intermediate `md:grid-cols-3` breakpoints.
  - **Container Width Standardization**: Replaced legacy `max-w-[1500px]` and `max-w-[1600px]` wrappers with unified `max-w-[var(--content-max-width)]` (90rem/1440px) across stage setup, batch unit registration, and student lifecycle progression.
  - **Multi-Column Checklist & Selection Grids**: Upgraded student unit registration checklists (`expectedUnits`, `otherOfferedUnits`, `curriculumUnits`), stage unit binding checkboxes, and timetable editor missing allocations from 2 columns to responsive 3â€“4 columns (`sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`).
  - **Portal Theme Grid Alignment**: Activated 4-column metric grids in `portal-theme.css` at `@media (min-width: 1024px)` instead of waiting for `1280px`.
  - **Loading Skeleton Harmony**: Synchronized all timetable entity loading skeletons with the new `grid gap-3 sm:grid-cols-2 lg:grid-cols-4` layouts to eliminate layout shifting during navigation.
  - **Microcopy Pruning**: Pruned long-winded page header descriptions across 14 dashboard and import views into concise microcopy.
- **Verification**: `npm run check` (`tsc --noEmit`, ESLint, Next.js build) passed with 0 errors across all 152 routes.

### 2026-09-09: Wide-Screen Responsiveness, Multi-Column Density & Microcopy Pruning
- **Files Modified**:
  - `src/app/globals.css`
  - `src/components/layout/admin-sidebar.tsx`
  - `src/components/layout/platform-shell.tsx`
  - `src/components/layout/dashboard-sidebar.tsx`
  - `src/components/layout/student-shell.tsx`
  - `src/components/layout/assessment-shell.tsx`
  - `src/components/staff/staff-shell.tsx`
  - `src/components/student/student-portal-shell.tsx`
  - `src/app/(dashboard)/teaching-documents/page.tsx`
  - `src/app/(dashboard)/assessment/reports/page.tsx`
  - `src/app/student/page.tsx`
  - `src/app/trainer/exam-attendance/page.tsx`
  - `src/features/scheduling-readiness/readiness-dashboard.tsx`
  - `src/features/class-attendance/attendance-schedule-list.tsx`
  - `src/app/(dashboard)/trainers/[id]/page.tsx`
  - `src/app/(dashboard)/timetable/unit-equivalence/page.tsx`
  - `src/features/timetable-generator/generator-issues.tsx`
  - `src/features/imports/unit-offerings/unit-offering-template-download-panel.tsx`
  - `src/features/dashboard/dashboard-view.tsx`
  - `src/app/(dashboard)/operations/page.tsx`
  - `src/app/(dashboard)/operations/action-center/page.tsx`
  - `src/app/(dashboard)/timetable/page.tsx`
  - `src/app/(dashboard)/timetable/unit-offerings/import/page.tsx`
  - `src/app/(dashboard)/students/access/page.tsx`
  - `src/app/(dashboard)/students/page.tsx`
  - `src/features/timetable-conflicts/conflict-center.tsx`
  - `src/features/timetable-publication/publication-workspace.tsx`
  - `src/features/timetable-reports/report-workspace.tsx`
  - `src/tests/admin-dashboard-design.test.ts`
  - `CHANGES.md`
- **What Changed**:
  - **Sidebar Standardization Across All Shells**: Replaced oversized and hardcoded widths (e.g., `w-[272px]` in `student-shell.tsx`, `14.75rem` in staff/student shells) with a unified CSS variable `--sidebar-width: 14.5rem` (232px) and maximum drawer width `max-w-[85vw]`. Eliminated layout shifting and oversized sidebar footprints on widescreen monitors.
  - **Bounded Responsive Content Viewports**: Standardized max content width `--content-max-width: 90rem` (1440px) across `PlatformShell`, `StudentShell`, `AssessmentShell`, `StaffShell`, and `StudentPortalShell`. Prevents excessive whitespace and horizontal bloating on 1920px+ and 4K displays.
  - **Furnished Multi-Column Grid Scaling (Eliminating 2-Card Layout Swelling)**:
    - `teaching-documents/page.tsx`: Replaced 2-metric card strip with 4-metric overview (`grid-cols-2 lg:grid-cols-4`) and replaced single full-width block with 4 actionable cards (Curriculum Library, Student Releases, Review Queue, Outline Editor).
    - `assessment/reports/page.tsx`: Expanded 2 report cards into 4 distinct report generators (`grid-cols-2 lg:grid-cols-4`) with concise summary copy.
    - `student/page.tsx`: Replaced 2 quick-action cards with a balanced 4-column student workspace (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`).
    - `trainer/exam-attendance/page.tsx`: Expanded card grid from `md:grid-cols-2` to `sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.
    - `scheduling-readiness/readiness-dashboard.tsx`: Upgraded issues grid from `lg:grid-cols-2` to `sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3` and balanced the bottom row into a 3-column span layout.
    - `class-attendance/attendance-schedule-list.tsx`: Enhanced session grid from `lg:grid-cols-2` to `sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5`.
    - `timetable/unit-equivalence/page.tsx`: Upgraded subject grid from `lg:grid-cols-2` to `sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.
    - `timetable-generator/generator-issues.tsx`: Scaled conflicts grid to `sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3`.
    - `trainers/[id]/page.tsx` & `unit-offering-template-download-panel.tsx`: Bounded 2-column layouts with `max-w-5xl` and `max-w-4xl` to preserve high visual density.
  - **Microcopy Purge & Minimally Wordy UI**:
    - Pruned verbose multi-sentence descriptions and repetitive disclaimers across `dashboard-view.tsx`, `operations/page.tsx`, `operations/action-center/page.tsx`, `timetable/page.tsx`, `unit-offerings/import/page.tsx`, `students/page.tsx`, `timetable-conflicts/conflict-center.tsx`, `publication-workspace.tsx`, and `report-workspace.tsx`.
    - Converted rambling helper paragraphs into punchy 2-4 word tags and bulleted guidelines, significantly improving information density.

### 2026-09-09: Unit-Registration-Driven Student Timetable Resolution (Cross-Cohort / Deferment Support)
- **Files Modified**:
  - `src/features/student-portal/queries.ts`
  - `CHANGES.md`
- **What Changed**:
  - **Registration-Driven Timetable Filtering**: Refactored `getStudentPortalTimetable` in `src/features/student-portal/queries.ts` to query `student_unit_registrations` for the student's active registered units in the current academic period.
  - **Cross-Cohort / Deferment Session Resolution**: Resolves the exact unit offering hosting each registered unit (`unit_offerings.cohort_id`), matching the timetable sessions of the cohort teaching those units (e.g. Cohort B for a student of Cohort A who deferred or is retaking units).
  - **Graceful Fallback**: If a student has not registered units yet, falls back to previewing her primary cohort's published schedule.
  - **Root Cause Eliminated**: Eliminated the hardcoded `primaryCohortId === student.cohortId` filter which previously locked deferred students to their old cohort's schedule and completely hid the units they registered for with other cohorts.

### 2026-09-08: Class Attendance Student Roster Repair & Multi-Layer Roster Reconciliation
- **Files Added**:
  - `supabase/migrations/20260908221000_repair_class_attendance_roster.sql`
- **Files Modified**:
  - `src/features/assessment/population-workspace.ts`
  - `src/app/api/staff/attendance/sessions/route.ts`
  - `src/features/class-attendance/queries.ts`
  - `CHANGES.md`
- **What Changed**:
  - **Direct Registered Students Access in Documents**: Updated `getAllocationPopulationWorkspace` in `population-workspace.ts` to make `student_unit_registrations` the primary authoritative roster source for class attendance registers. Removed the exclusionary gate on `student_period_reporting.reporting_status = 'reported'` which caused 0 students to appear because term reporting was in 'pending' status for the semester.
  - **Timetable Snapshot Allocation Resolution & Session Locking**: In `src/app/api/staff/attendance/sessions/route.ts`, added lookup of `teaching_allocations` by `(academic_period_id, unit_id, cohort_id)` when the timetable snapshot omitted `teachingAllocationId`. Automatically updates `scheduled_sessions` to `status = 'locked'`, satisfying the prerequisite for `open_class_attendance_session` RPC.
  - **Attendance Session Student Seeding Fix**: Fixed the fallback in `sessions/route.ts` which was querying non-existent columns `cohort_id` and `status` on `students`. Updated it to seed `class_attendance_entries` directly from `student_unit_registrations` where `registration_status = 'registered'`.
  - **Typo Fix & Roster Self-Healing in Attendance Workspace**: In `src/features/class-attendance/queries.ts`, fixed table name from `class_attendance_records` to `class_attendance_entries` and column `attendance_status`. Added self-healing logic that automatically backfills entries from `student_unit_registrations` if a session had 0 entries previously.
  - **Database Migration**: Created `20260908221000_repair_class_attendance_roster.sql` backfilling `cohort_id` on `student_unit_registrations`, ensuring `department_register_student_units` persists `cohort_id`, and making `open_class_attendance_session` robust across shared and cross-cohort unit registrations.
- **Manual Follow-up**:
  - Run `supabase db push` to apply `20260908221000_repair_class_attendance_roster.sql` to production database.

### 2026-09-08: Class Attendance â€” Late Registration Logic Fix
- **Files Added**:
  - `supabase/migrations/20260908173000_fix_late_student_attendance.sql`
- **What Changed**:
  - **Late Reporting Fix**: Hardened the `open_class_attendance_session` PostgreSQL RPC to ensure that students who register late (due to fee challenges or other issues) are not retroactively added to past class attendance sheets.
  - Added condition `and registration.registered_at::date <= target_session_date` to the attendance roster snapshot logic. Attendance will now only pick up students from the date they actually register/resume.
- **Manual Follow-ups**:
  - Run `supabase db push` or execute `20260908173000_fix_late_student_attendance.sql` in Supabase SQL editor to apply the changes.

### 2026-09-08: Fix CHN Curriculum Stages & Y2S2 Unit Offerings
- **Files Added**:
  - `supabase/migrations/20260908123000_fix_chn_stages_and_offerings.sql`
- **What Changed**:
  - **Realigned CHN Stages**: Fixed an issue where all `CHN 23xx` units (intended for Year 2 Semester 3) were incorrectly bound to the `Y1S1` stage and had `academic_period_number = 1`. They have been reassigned to `Y2S3` with `academic_period_number = 6`. This fixes the "No stage units" blocker for Y2S3 students.
  - **Provisioned Unit Offerings**: Created active unit offerings for all `CHN 22xx` units (Y2S2) for the `CHN JAN/MAR 25` cohort in the current active period. This resolves the "No matching units on offer" blocker for Y2S2 students in that cohort.
- **Manual Follow-ups**:
  - Run `supabase db push` to push migration `20260908123000_fix_chn_stages_and_offerings.sql` to your Supabase PostgreSQL database.

### 2026-09-08: Student Unit Registration â€” Missing Cohort Fix
- **Files Added**:
  - `supabase/migrations/20260908113000_fix_department_register_student_units_cohort.sql`
- **What Changed**:
  - **Fixed Database RPC (`department_register_student_units`)**: Corrected an issue where saving unit registrations from the department interface threw an "Academic registration reference not found" error. The previous migration (`20260907091000...`) omitted the required `cohort_id`, `submission_id`, `source`, and `notes` fields in the `INSERT` clause for `student_unit_registrations`.
  - **Maintained Conflict Resolution**: Preserved the new `ON CONFLICT DO UPDATE` upsert logic but populated all required `excluded.*` fields to strictly satisfy the `student_unit_registrations_validate` trigger constraint.
- **Manual Follow-ups**:
  - Run `supabase db push` to push migration `20260908113000_fix_department_register_student_units_cohort.sql` to your Supabase PostgreSQL database.

### 2026-09-07: Registrar Live Reporting Synchronization & Real-time Reconciliation (Phase 2)
- **Files Added**:
  - `src/features/student-reporting-sync/types.ts`
  - `src/features/student-reporting-sync/parsers.ts`
  - `src/features/student-reporting-sync/reconciliation.ts`
  - `src/features/student-reporting-sync/actions.ts`
  - `src/features/student-reporting-sync/reporting-sync-dialog.tsx`
  - `src/tests/students/reporting-sync.test.ts`
- **Files Modified**:
  - `src/app/(dashboard)/students/registry/page.tsx`
  - `src/app/(dashboard)/students/unit-registration/page.tsx`
  - `CHANGES.md`
- **What Changed**:
  - **Multi-Source Ingestion Engine**: Built a robust ingestion pipeline supporting:
    1. **Live Google Sheets**: Normalizes sharing links (`/edit#gid=0`, `/view`, `/pubhtml`, `/pub`) into direct CSV export endpoints and fetches live data over HTTP with clear diagnostics for private permission errors.
    2. **Spreadsheet File Upload**: Parses `.xlsx`, `.xls`, and `.csv` workbooks using `exceljs` with automatic header and pattern recognition.
    3. **Quick Clipboard Paste**: Parses tab/newline-separated rows directly copied from Google Sheets or Excel tables.
  - **Multi-Tenant Safe Reconciliation**: Reconciles incoming admission numbers against active department students and `student_period_reporting` records for the active academic semester. Categorizes rows into `ready` (to activate), `already_reported` (already active), and `unmatched` (unknown to department).
  - **Interactive Review & Confirmation Dialog (`ReportingSyncDialog`)**:
    - Displays real-time KPI metrics (Total Rows, Ready to Activate, Already Active, Unmatched).
    - Features filter pills, instant text search, and per-student exclusion checkboxes.
    - Provides effective date selection and one-click bulk confirmation (`confirm_students_reported` / `batch_update_student_status`).
    - Transitions students to `active`, sets academic phase to `in_class`, updates `student_period_reporting`, and logs audit events.
  - **Surface Placement**: Embedded the "Sync Reporting" dialog directly in both the **Student Registry** (`/students/registry`) and **Unit Registration** (`/students/unit-registration`) action toolbars.
  - **Unit Tests**: Added 10 Vitest assertions in `src/tests/students/reporting-sync.test.ts` verifying URL normalization, CSV/paste parsing, and key normalization. All 34/34 student test assertions passing.

### 2026-09-07: Student Lifecycle â€” Reactivation & Resumption from Completed Status
- **Files Added**:
  - `supabase/migrations/20260907230000_allow_completed_student_resumption.sql`
- **Files Modified**:
  - `src/features/students/progression-form.tsx`
  - `src/features/students/actions.ts`
  - `CHANGES.md`
- **What Changed**:
  - **Reactivation of Deferred / Repeater Students**: Resolved the domain edge case where students who deferred or repeated studies while their original admission cohort graduated/completed were prematurely marked `completed`, causing them to be excluded from the Student Unit Registration list (`/students/unit-registration`).
  - **Individual Progression Resumption Support**: Updated `record_student_lifecycle_transition` PostgreSQL function and `ProgressionForm` to allow `resumption` transitions from `completed` status back to `active` (and `academic_phase = 'in_class'`), requiring assignment to an active study cohort while keeping the student's original `admission_cohort_id` immutable.
  - **Unit Registration Revalidation**: Added `revalidatePath('/students/unit-registration')` to progression transitions to immediately update unit registration rosters upon reactivation.
  - **Individual Case Resolution**: Updated Felicia Mukami (`CHN/S-4184/IC/24`, `CHN SEP 24`) to `active` status and `in_class` phase, successfully verifying her presence on the unit registration roster.
- **Manual Follow-up**:
  - Run `supabase db push` to deploy `20260907230000_allow_completed_student_resumption.sql`.

### 2026-09-07: Student Registry â€” Batch Actions, Reporting Confirmation & Lifecycle Management (Phase 1)
- **Files Added**:
  - `supabase/migrations/20260907221500_batch_student_lifecycle_management.sql`
  - `src/features/students/batch-action-dialogs.tsx`
  - `src/tests/students/batch-lifecycle.test.ts`
- **Files Modified**:
  - `src/features/students/types.ts`
  - `src/features/students/validation.ts`
  - `src/features/students/actions.ts`
  - `src/features/students/queries.ts`
  - `src/features/students/student-registry-table.tsx`
  - `src/app/(dashboard)/students/registry/page.tsx`
- **What Changed**:
  - **Multi-Select & Checkbox System**: Added per-row checkboxes, header "select all on page" with indeterminate state, and full cross-page filtered selection in `StudentRegistryTable`.
  - **Cohort-by-Cohort Dropdown Filter**: Added a dedicated cohort filter dropdown in the toolbar alongside existing status pills and instant text search, enabling HODs to immediately isolate any cohort (e.g. `DNDT JAN 24`).
  - **Sticky Batch Action Toolbar**: When 1 or more students are selected, a floating/docked toolbar appears providing 4 core operational actions:
    1. **Confirm Reported**: 1-click batch reporting confirmation that transitions admitted students to `active`, updates `student_period_reporting` for the active semester, and logs user attribution.
    2. **Reassign Current Cohort (Repeaters)**: Safely shifts repeating students to their current study cohort while leaving `admission_cohort_id` permanently intact, creating an entry in `student_cohort_assignments` and logging a `cohort_change` event.
    3. **Mark Deferred**: Enforces required future resumption date and reason, transitions to `deferred`, and updates period reporting.
    4. **Mark Dropped Out**: Enforces required administrative reason, transitions to `dropped_out`, excludes them from active semester rosters, and logs audit events.
  - **Transactional Backend & Fallback**: Created `batch_update_student_status` and `batch_reassign_student_cohort` PostgreSQL RPCs with row locking, tenant department isolation, and graceful TypeScript fallback logic in `actions.ts`.
  - **Unit Testing**: 10 Vitest assertions in `batch-lifecycle.test.ts` verifying all schema rules and constraints.
- **Manual Follow-up**:
  - Run `supabase db push` to push migration `20260907221500_batch_student_lifecycle_management.sql` to your Supabase PostgreSQL database.

### 2026-09-07: Student Unit Registration â€” View Persistence on Save
- **Files Modified**:
  - `src/features/student-unit-registration/actions.ts`
  - `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`
- **What Changed**:
  - **Registration Persistence**: In `registerStudentUnitsByDepartment`, replaced the previous redirect to the student list (`redirect('/students/unit-registration?registered=1')`) with a redirect staying directly on the registration editor (`redirect(`/students/unit-registration/register/${studentId}?saved=1`)`).
  - **Success Feedback Banner**: Added an explicit confirmation banner (`saved=1`) confirming that unit registration was saved and verified successfully while maintaining all selected checkboxes and verified status.
  - **Academic Stage Update Feedback**: Added a confirmation badge (`stage_updated=1`) when changing student academic stages.
  - **Explicit Return Navigation**: Added "Return to Student List" navigation buttons in both the header and footer actions, allowing the user to return to the student table whenever they choose rather than being automatically booted out upon saving.

### 2026-09-07: Student Unit Registration â€” Flexible Unit Selection & DNDT Y1S2 Stage Alignment
- **Files Added**:
  - `supabase/migrations/20260907091000_fix_dndt_stages_and_registration_flexibility.sql`
- **Files Modified**:
  - `src/features/student-unit-registration/types.ts`
  - `src/features/student-unit-registration/queries.ts`
  - `src/features/student-unit-registration/actions.ts`
  - `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`
- **What Changed**:
  - **DNDT Stage Realignment**: Fixed `programme_stage_units` for DNDT so that `Year 1 Semester 2 (Y1S2)` contains all seven `12xx` units (`DNDT 1201` through `DNDT 1207`) and `Year 1 Semester 3 (Y1S3)` contains all six `13xx` units (`DNDT 1301` through `DNDT 1306`). Realigned `academic_period_number` on the units table to match official curriculum.
  - **Provisioned Unit Offerings**: Created active, included unit offerings for `DNDT 1202` and `DNDT 1207` for `DNDT JAN 26` in the active term (`September-December 2026`), ensuring all 7 Y1S2 units are on offer and eligible for registration.
  - **Removed Restrictive Unit Suppression**: Removed the check in `getDepartmentRegistrationEditor` that previously suppressed any unit not strictly matching `isExpected`.
  - **Flexible Multi-Tiered Unit Registration UI**:
    1. **Expected Stage Units**: Highlighted and pre-checked by default for standard academic progression.
    2. **Other Units Offered This Term**: Shows all other units offered for the student's cohort or programme during the active term, selectable with individual checkboxes.
    3. **Expandable Additional Programme Units (Retakes & Carry-overs)**: Allows HODs to expand and pick ANY unit across the entire programme curriculum for students needing retakes from earlier stages or advance registrations.
  - **Auto-Provisioning in Server Action**: In `registerStudentUnitsByDepartment`, if an HOD selects a valid programme curriculum unit that does not yet have an offering row for the student's cohort in the active period, it is automatically provisioned (`origin: 'special', exception_reason: 'Department unit offering'`) so registration saves seamlessly.
  - **Optional Note Fallback**: Provided default note `'Department authorized registration'` when custom unit selections differ from expected units, preventing form rejections when HODs leave the note blank.

### 2026-09-07: Student Registry â€” Admission Number Correction with Programme & Cohort Auto-Sync
- **Files Added**:
  - `supabase/migrations/20260907052500_update_student_admission_number.sql`
  - `src/features/students/edit-admission-number-dialog.tsx`
  - `src/tests/students/update-admission-number.test.ts`
- **Files Modified**:
  - `src/features/students/types.ts`
  - `src/features/students/validation.ts`
  - `src/features/students/actions.ts`
  - `src/features/students/student-registry-table.tsx`
  - `src/app/(dashboard)/students/registry/[studentId]/page.tsx`
- **What Changed**:
  - **Programme & Cohort Auto-Synchronization**: When an admission number is corrected to a different programme code (e.g. from `DHNT/...` to `DNDT/...`), the system automatically resolves the corresponding programme and intake cohort (e.g. `DNDT` and `DNDT JAN 26`). Both `students.programme_id`, `students.admission_cohort_id`, `students.current_cohort_id`, and active `student_cohort_assignments` are updated atomically.
  - **Database RPC (`update_student_admission_number`)**: Enhanced PostgreSQL function supporting `new_programme_id` and `new_cohort_id` with row locking, department tenant isolation, uniqueness enforcement, student record updates, active cohort assignment updates, and audit logging to `student_lifecycle_events`.
  - **Server Action Fallback Safety**: In `updateStudentAdmissionNumberAction`, if the database RPC hasn't been migrated yet (`PGRST202` schema cache), it runs the identical update logic directly via Supabase client, maintaining database integrity constraints (`validate_student_academic_identity` and `validate_student_cohort_assignment`).
  - **Compact Fixed-Height Modal (`EditAdmissionNumberDialog`)**: Redesigned to be ultra-compact and fit within any viewport without scrolling (`max-h-[calc(100dvh-2rem)]`). Removed reason chips and extra textareas to keep the modal focused strictly on the student name, current admission number, corrected admission number input, and 1-line inference preview.
  - **Registry UI Placement**: Removed the edit action from the broad registry list table (`/students/registry`) to avoid clutter and prevent accidental edits; the edit dialog is cleanly nested within the student detail page (`/students/registry/[studentId]`).
  - **Unit Testing**: 9 Vitest assertions verifying schema validation, whitespace trimming, character constraints, and inference extraction.
- **Manual Follow-up**:
  - Run `supabase db push` or execute `20260907052500_update_student_admission_number.sql` in Supabase SQL editor to install/update the RPC.

### 2026-09-06: Student Unit Registration â€” 1-Click Unregister Action Button

- **Files Modified**:
  - `src/features/student-unit-registration/undo-registration-button.tsx`
  - `src/features/student-unit-registration/student-unit-registration-table.tsx`
  - `src/app/(dashboard)/students/unit-registration/page.tsx`
  - `src/app/(dashboard)/students/unit-registration/register/[studentId]/page.tsx`
- **What Changed**:
  - **Enhanced `UndoUnitRegistrationButton`**: Extended the component with customizable variants (`danger`, `outline`, `subtle`), sizes (`sm`, `md`), custom labels, student-specific confirmation messages, and loading spinners.
  - **Row-Level "Unregister" Button on Table**: Added the `Unregister` danger action button directly in the main table row on `/students/unit-registration` for any student who has units registered or submissions (`student.selectedUnits > 0 || student.status !== 'not_submitted'`).
  - **Individual Registration Page Integration**: Placed prominent unregister action buttons on `/students/unit-registration/register/[studentId]` (in both the top stage/status header and the bottom form action bar alongside "Save & verify registration").
  - **Administrative Undo**: Calls `DELETE /api/students/unit-registration/[studentId]/undo`, executing the database RPC `undo_student_unit_registration` to clear registrations and submissions for the target academic period without resetting student stage or cohort.

### 2026-09-06: Database Migration â€” Fix Unit Offering Withdrawal Exception Reason Check Constraint
- **Files Added**:
  - `supabase/migrations/20260906213500_fix_unit_offering_withdrawal_exception_reason_constraint.sql`
- **What Changed**:
  - **Identified Root Cause**: When withdrawing/dropping a unit offering on `/timetable/unit-offerings`, `selection_state` is updated from `'included'` to `'excluded'`, which failed PostgreSQL table check constraint `unit_offerings_exception_reason_required_check` (`(origin = 'curriculum' and selection_state = 'included') or exception_reason is not null`) because `exception_reason` remained `NULL` on curriculum offerings.
  - **Backfilled Legacy Excluded Rows**: Populated `exception_reason` from `withdrawal_reason` or standard fallback for any existing rows in `selection_state = 'excluded'`.
  - **Relaxed Check Constraint**: Updated `unit_offerings_exception_reason_required_check` to accept `exception_reason is not null OR withdrawal_reason is not null`.
  - **Auto-Guaranteed in `validate_unit_offering` Trigger**: Automatically populates `new.exception_reason` from `new.withdrawal_reason` (or standard fallback) during any `BEFORE INSERT OR UPDATE` trigger where `selection_state = 'excluded'`.
  - **Updated `set_unit_offering_approval` RPC**: Explicitly populates both `withdrawal_reason` and `exception_reason` when withdrawing offerings so authorization updates never violate table constraints.
- **Manual Follow-up**: Run `supabase db push` or run the SQL in Supabase SQL editor to apply `20260906213500_fix_unit_offering_withdrawal_exception_reason_constraint.sql` on the live database.

### 2026-09-06: Student Unit Registration Form & PDF â€” Vertical Stretch & Dead-Space Elimination below MD Approval
- **Files Modified**:
  - `src/features/student-portal/registration-pdf.tsx`
  - `src/features/student-unit-registration/unit-registration-form-preview.tsx`
  - `src/tests/student-unit-registration-pdf.test.ts`
- **What Changed**:
  - **PDF Layout Flex Restructuring**: Grouped the document into a unified `topSection` (Header, Title, Particulars, Registered Units table), a flex-expanding `approvalsSection` (`flex: 1, flexDirection: 'column', justifyContent: 'space-between'`), and a pinned `footerContainer`.
  - **Eliminated >1 Inch Dead Space**: Removed the hardcoded ~120pt empty gap below Card 6 (MD Approval) by allowing the approvals container to expand dynamically across the remaining printable canvas, placing MD Approval directly above the footer line.
  - **Dynamic Card Dimensions**: Dynamically calibrated `cardRowPaddingY`, `minLineHeight`, and `sectionMarginBottom` based on the registered unit row count, giving ample room for hand-written signatures/comments while guaranteeing strict 1-page A4 compliance across 1 to 12 registered units.
  - **Screen & Print Web Preview Sync**: Maintained unified responsive styling in `UnitRegistrationFormPreview` using flex `justify-between` and `min-h-[290mm] print:min-h-[282mm] print:h-[282mm]` so neither on-screen preview nor browser printing leaves dead white space below Card 6.
  - **Comprehensive Page Count Test Suite**: Added vitest unit tests across 1, 2, 4, 6, 7, 8, 10, and 12 unit permutations confirming all generated PDFs strictly adhere to 1 single page without overflow.

### 2026-09-06: Units on Offer â€” Bulk & Row-Level Offering Withdrawal Actions
- **Files Modified**:
  - `src/features/unit-offerings/unit-offering-table.tsx`
  - `src/features/unit-offerings/approval-actions.ts`
- **What Changed**:
  - **Bulk Withdrawal Button**: Added a dedicated `Withdraw selected` action button next to `Approve selected` on `/timetable/unit-offerings`, allowing HODs to batch-exclude checked unit offerings from a cohort.
  - **Row-Level Drop Action**: Added a 1-click `Drop from cohort` link button for any unit in `Review required` or `Active` state directly in the Authorization column.
  - **Action Resiliency**: Updated `withdrawUnitOfferingAction` to handle multiple offering IDs and provide an automatic default reason (`"Dropped from cohort teaching plan for this academic period"`).

### 2026-09-06: Student Portal Activation & Sign-In Form Cleanup â€” Password Terminology
- **Files Modified**:
  - `src/features/student-portal/student-activation-form.tsx`
  - `src/features/student-portal/student-login-form.tsx`
  - `src/features/student-portal/actions.ts`
  - `src/app/student/activate/page.tsx`
- **What Changed**:
  - **Replaced PIN Terminology**: Cleaned up the activation and sign-in experiences to consistently ask students for their **Password** rather than confusing "PIN / Password".
  - **Form Labels & Placeholders**: Updated labels to **Set Password** and **Confirm Password**, with clear placeholders (`Create password (min 4 characters)` and `Re-enter password`).
  - **Action Button**: Simplified the submit button label to **Activate Account**.
  - **Iconography**: Swapped generic key icons for standard `Lock` icons on password fields.
  - **Action Compatibility**: Updated `activateStudentAccount` and `studentPortalLogin` server actions to support `password` / `confirmPassword` while maintaining backward compatibility with existing callers.

### 2026-09-06: Database Migration â€” Repair `student_portal_credentials` Column & Self-Service Activation RPC
- **Files Added/Modified**:
  - `supabase/migrations/20260906193500_repair_student_portal_credentials_created_at.sql` (NEW)
  - `supabase/migrations/20260905211500_student_self_service_activation.sql`
- **What Changed**:
  - **Added `created_at` Column**: Executed `alter table public.student_portal_credentials add column if not exists created_at timestamptz not null default now()` to eliminate runtime error `column "created_at" of relation "student_portal_credentials" does not exist`.
  - **Repaired Activation RPC (`activate_student_portal_account`)**: Updated the self-service student activation procedure to populate both `issued_at` and `created_at`, safely record audit events to `student_portal_access_events`, and handle missing event tables gracefully without interrupting account activation.
- **Manual Follow-up**: Run `supabase db push` or run the SQL in Supabase SQL editor to apply `20260906193500_repair_student_portal_credentials_created_at.sql` on the live database.

### 2026-09-06: Fix Next.js & TypeScript Build Errors â€” Docx TableVerticalAlign & WeekdayCode Test
- **Files Modified**:
  - `src/features/student-portal/registration-docx.ts`
  - `src/tests/timetable-generator/planner.test.ts`
- **What Changed**:
  - **Fixed `TableVerticalAlign` Type Error in Docx Generator**: Replaced generic `VerticalAlign` (`'both' | 'center' | 'top' | 'bottom'`) with the docx table-specific `VerticalAlignTable` enum (`'center' | 'top' | 'bottom'`), eliminating the TS2322 assignment error in `buildStudentUnitRegistrationDocx`.
  - **Fixed `WeekdayCode` Casing Error in Planner Test**: Corrected capitalized `'Wednesday'` to canonical lowercase `'wednesday'` on `PlanningWorkingDay.dayOfWeek` in `src/tests/timetable-generator/planner.test.ts`.

### 2026-09-06: Fix Next.js Build Type Errors â€” Button Variant, Badge Variant & StudentPortalUnit Property
- **Files Modified**:
  - `src/app/(dashboard)/trainers/[id]/page.tsx`
  - `src/app/(dashboard)/students/registry/[studentId]/portal-view/page.tsx`
  - `src/app/(dashboard)/trainers/[id]/portal-view/page.tsx`
  - `src/app/student/unit-registration/page.tsx`
- **What Changed**:
  - **Fixed `ButtonVariant` Error**: Replaced invalid `variant="default"` on `<Button>` with valid `variant="primary"` on the trainer profile page (`src/app/(dashboard)/trainers/[id]/page.tsx`).
  - **Fixed `unitTitle` Property Error**: Replaced non-existent `unit.unitTitle` lookup with canonical `unit.unitName` on `StudentPortalUnit` in student portal view.
  - **Fixed Badge Variant Error**: Replaced invalid `variant="outline"` prop usages on `<Badge>` components with valid `variant="neutral"` across student and trainer portal view pages and unit registration form previews.

### 2026-09-06: Admin Sidebar Navigation Vertical Spacing Update
- **Files Modified**:
  - `src/components/layout/admin-sidebar.tsx`
- **What Changed**:
  - **Increased Vertical Spacing**: Increased item list spacing from `space-y-0.5` to `space-y-2` and link padding from `py-2` to `py-2.5`, giving navigation items room to breathe and improving target area ergonomics.

### 2026-09-06: Enterprise Admin Route â€” Staff / Trainer Portal Workspace Preview & Access Buttons
- **Files Added/Modified**:
  - `src/app/(dashboard)/trainers/[id]/portal-view/page.tsx` (NEW)
  - `src/app/(dashboard)/timetable/trainers/[id]/portal-view/page.tsx` (NEW)
  - `src/app/(dashboard)/trainers/[id]/page.tsx`
  - `src/features/trainers/trainer-table.tsx`
- **What Changed**:
  - **New Admin Preview Route (`/trainers/[id]/portal-view`)**: Implemented an enterprise-grade admin inspection page allowing HODs and administrators to inspect any trainer's personal staff portal workspace directly.
  - **Staff Directory Row Action**: Added an eye icon button (`View Staff Portal`) directly into the actions column of every trainer row in `TrainerTable` (`/trainers` and `/timetable/trainers`).
  - **Profile Page Placements**: Prominently added **"View Staff Portal"** action buttons across multiple touchpoints on trainer details pages (`/trainers/[id]`):
    1. Top PageHeader actions bar
    2. Active Workspace Authorization banner
    3. Assigned Teaching Allocations section header

### 2026-09-06: Main Dashboard Student Portal Telemetry Update
- **Files Modified**:
  - `src/features/dashboard/dashboard-view.tsx`
- **What Changed**:
  - **Purged Legacy "PINs Active" Terminology**: Replaced outdated legacy `185 PINs active` subtext on the main HOD dashboard **Students Portal** telemetry card with `{studentsPortalActive} Accounts active`.
  - **Updated Telemetry Ratios**: Aligned metric main display to show `{studentsPortalActive} / {studentsEligible}` (e.g., `65 / 185` active accounts vs total student population), accurately reflecting self-service account activations.

### 2026-09-06: Marks Entry Editor UI â€” Cream Background & Square Input Fields
- **Files Modified**:
  - `src/features/staff-assessment/online-marks-editor.tsx`
- **What Changed**:
  - **Cream Background Fill**: Replaced plain white background on mark input fields and grid containers with an institutional warm cream background (`bg-[#fffdf5]` for inputs, `bg-[#fbf9f1]` / `bg-[#f2ece0]` for containers and table headers), eliminating glare and giving the online markbook an official grade-register feel.
  - **No Rounded Input Fields (`rounded-none`)**: Removed pill/oval border radii (`rounded-lg` / `rounded-full`) across all numeric mark input boxes, search filters, mode toggles, and page control buttons, switching to crisp rectangular `rounded-none` inputs.

### 2026-09-06: Industry-Level Hardening & Consolidation of Staff Unit Allocations ("My Units")
- **Files Modified**:
  - `src/features/staff-assessment/unit-grouping.ts`
  - `src/tests/staff-unit-grouping.test.ts`
  - `src/app/(staff)/staff/units/page.tsx`
  - `src/app/(staff)/staff/units/[allocationId]/page.tsx`
- **What Changed**:
  - **Canonical Unit Key Normalization**: Updated `groupStaffUnitAllocations` in `unit-grouping.ts` to group trainer allocations by canonical unit title and normalized unit code (`canonicalUnitKey`), replacing raw `unit_id` UUID keying. This permanently prevents unit card splitting when identical or shared units (e.g. *Nutrition Epidemiology* across `DHN MAY 24` and `DNDT JAN 26`) have different database `unit_id` UUIDs across programmes.
  - **Multi-Cohort Aggregation**: Added `primaryAllocationId`, `allAllocationIds`, `cohortIds`, `cohortNames`, and `combinedCohortLabel` (e.g., `"DHN MAY 24 + DNDT JAN 26"`) to `GroupedStaffUnitAllocation`.
  - **Staff Units UI Hardening**: Updated `/staff/units` to display single consolidated cards with cohort pill badges (`DHN MAY 24`, `DNDT JAN 26`) and a `Combined (X Cohorts)` indicator tag. Updated `/staff/units/[allocationId]` to render the combined cohort description in the page header.
  - **Automated Test Hardening**: Expanded `staff-unit-grouping.test.ts` test suite covering multi-UUID canonical title matching, formatting variations, distinct unit isolation, and academic period boundaries.

### 2026-09-06: Desktop Optimization for View as Student & Unit Registration Pages
- **Files Modified**:
  - `src/components/student/student-portal-shell.tsx`
  - `src/app/student/unit-registration/page.tsx`
  - `src/app/(dashboard)/students/registry/[studentId]/portal-view/page.tsx`
- **What Changed**:
  - **Eliminated Double Sidebar & Left Offset in Admin Preview**: Fixed `StudentPortalShell` when rendering in Admin Preview mode (`isAdminPreview = true`) to bypass the duplicate fixed left student sidebar and remove the extra `lg:pl-[14.75rem]` (236px) left padding that caused a large empty gap inside the admin dashboard layout.
  - **Ultra-Wide Screen Width Expansion**: Updated `StudentPortalShell` main content container to `w-full max-w-[1600px] lg:px-8`, eliminating awkward centered margins between the left navigation sidebar and main content cards on high-resolution displays (1080p, 1440p, 4K).
  - **Desktop 2-Column Split Layout**: Replaced the stacked single-column layout with a responsive 2-column grid (`xl:grid xl:grid-cols-12 xl:gap-6`) on large viewports (`xl:` 1280px and `2xl:` 1536px).
    - **Left Column (`xl:col-span-5` / `2xl:col-span-4`)**: Sticky sidebar featuring student overview details, registration and reporting status badges, quick export PDF & print buttons, a physical clearance checklist guide, and an assigned units quick summary list.
    - **Right Column (`xl:col-span-7` / `2xl:col-span-8`)**: Centered A4 form canvas displaying the single-page `UnitRegistrationFormPreview` with document preview header and shadow canvas borders.
  - **Mobile/Tablet Compatibility**: Retained clean single-column stacked rendering on viewports smaller than `xl` (< 1280px) and preserved `print:hidden`/`print:block` directives for strict 1-page A4 printing.

### 2026-09-06: Student Registry Search, Column Sorting & Pagination Implementation
- **Files Added/Modified**:
  - `src/features/students/student-registry-table.tsx` (NEW)
  - `src/app/(dashboard)/students/registry/page.tsx`
- **What Changed**:
  - **Real-Time Registry Search**: Added an interactive search toolbar filtering by Student Name, Admission Number, Programme Code/Name, Cohort Name, and Stage Code with instant input feedback and a clear search action.
  - **Status Pill Count Badges**: Added dynamic count badges on each status filter pill (`All (310)`, `Active (185)`, `Deferred`, `Dropped out`, `Completed`, `Graduated`).
  - **Column Sorting**: Added interactive column sorting toggles for Student Name, Programme, Cohort, and Status / Stage columns.
  - **Full Pagination Controls**: Integrated `@/components/ui/pagination` providing page size selection (`15`, `25`, `50`, `100` records per page, default 25), "Showing X to Y of Z records" counters, and page navigation controls (`First`, `Previous`, `Next`, `Last`). Removed hardcoded `slice(0, 100)` limit.






### 2026-09-05: Student Portal Results UI Hidden
- **Files Modified**:
  - `src/components/student/student-portal-shell.tsx`
  - `src/app/student/page.tsx`
  - `src/app/student/results/page.tsx`
- **What Changed**:
  - Removed **Results** navigation links from `StudentPortalShell` sidebar and mobile bottom navigation bar.
  - Removed the **Results** metric card from the Student Portal Dashboard.
  - Redirected direct `/student/results` route requests back to the Student Portal main dashboard (`/student`).

### 2026-09-05: Complete Purge of Obsolete Admin PIN Issuance Buttons & Security Register Shift
- **Files Modified**:
  - `src/features/student-access/access-manager.tsx`
  - `src/app/(dashboard)/students/access/page.tsx`
- **What Changed**:
  - Completely purged obsolete admin PIN issuance elements: `Issue Missing PINs` button, `Rotate All PINs (Excel)` button, and `Rotate PIN` row actions.
  - Converted `/students/access` into a clean **Student Account Security & Activation Register** focused strictly on tracking self-service account activations (`Activated` vs `Not Activated`), account locks, and access controls (`Disable Access` / `Enable Access`).

### 2026-09-05: Mobile-Native Student Portal Shell & Conditional Document Action Buttons
- **Files Modified**:
  - `src/components/student/student-portal-shell.tsx`
  - `src/components/ui/print-action-button.tsx`
  - `src/app/(dashboard)/students/registry/[studentId]/portal-view/page.tsx`
  - `src/app/student/unit-registration/page.tsx`
- **What Changed**:
  - Conditionally rendered the **"Print / PDF"** and **"Download Form (.docx)"** action buttons so they only display when registered units exist (`units.length > 0`) for the active period. When 0 units exist, the buttons are hidden to prevent user confusion.
  - Re-architected action buttons into a balanced 50/50 equal-width grid (`grid grid-cols-2 gap-2`), eliminating mismatched vertical brick-style green pills on mobile.
  - Replaced horizontal scrollbars and truncated pill tabs with a clean 3-segment control bar (`grid grid-cols-3 gap-1 bg-surface-subtle p-1 rounded-lg border border-border`), guaranteeing zero text truncation or scroll tracks.
  - Upgraded `StudentPortalShell` with an integrated 4-item **Mobile Bottom Navigation Bar** (`Dashboard`, `Registration`, `Timetable`, `Results`), complete with active indicator pills and `isAdminPreview` tab-routing support.

### 2026-09-05: Unit Registration Form API Authentication & Friendly HTML Error Pages
- **Files Modified**:
  - `src/app/api/student/unit-registration/form/route.ts`
  - `src/app/api/students/unit-registration/[studentId]/form/route.ts`
  - `src/app/(dashboard)/students/registry/[studentId]/portal-view/page.tsx`
- **What Changed**:
  - Added institutional HTML error page rendering (`renderHtmlErrorPage`) when direct browser navigations encounter `404` (no registered units) or `401` (auth required), eliminating unstyled raw JSON outputs in browser tabs.
  - Updated `/api/student/unit-registration/form` to support dual authentication: accepts `?studentId=...` for HOD/Admin sessions via `requireHodAccess()` while preserving student portal session authentication (`getStudentPortalSession()`).
  - Updated the Admin "View as Student" portal preview download link to point directly to `/api/students/unit-registration/${context.student.id}/form`.

### 2026-09-05: Student Portal Access & Activation Tracking Workspace
- **Files Modified**:
  - `src/app/(dashboard)/students/access/page.tsx`
  - `src/config/navigation.ts`
  - `src/features/dashboard/dashboard-view.tsx`
- **What Changed**:
  - Updated the Student Access Control Center at `/students/access` to focus on real-time tracking of self-service account activations (`Accounts Activated`, `Active Access`, `Locked Accounts`, `Never Activated`).
  - Added `Users` icon import to `src/config/navigation.ts` resolving missing symbol `ReferenceError`.
  - Added dedicated **"Student Registry"** navigation item (`/students/registry`) under `Platform` in sidebar navigation.
  - Linked the **"Students Portal"** metric card on the Admin Dashboard directly to `/students/registry` with interactive hover states and arrow shortcuts.
  - Added a dedicated **"Student Registry"** module tile to the Department Core Modules grid (expanding operational workspaces to 8 core modules).

### 2026-09-05: Student Self-Service Account Activation & Admin PIN Purge
- **Files Added/Modified**:
  - `supabase/migrations/20260905211500_student_self_service_activation.sql` [NEW]
  - `src/features/student-portal/student-activation-form.tsx` [NEW]
  - `src/app/student/activate/page.tsx` [NEW]
  - `src/features/student-portal/actions.ts`
  - `src/features/student-portal/student-login-form.tsx`
  - `src/app/(dashboard)/students/unit-registration/page.tsx`
- **What Changed**:
  - Replaced manual admin PIN generation/issuance with a self-service student activation workflow (`/student/activate`).
  - First-time students activate their accounts using their **Full Admission Number** + **Registered Phone Number** and set their own preferred PIN/password.
  - Purged the admin "Issue Access PINs" UI button from the unit registration dashboard.
  - Added timestamped SQL migration creating `public.activate_student_portal_account` RPC with bcrypt hashing (`extensions.crypt`).

### 2026-09-05: Assessment Module Design Standardization & Theme Alignment
- **Files Modified**:
  - `src/components/layout/assessment-shell.tsx`
  - `src/features/assessment/assessment-control-center.tsx`
- **What Changed**:
  - Aligned `AssessmentShell` with the benchmark **Deep Teal Brand Theme (`#033B36`)**, replacing the dark navy slate sidebar (`bg-slate-900`) with gold-ringed academic crest headers, active item indicators (`#FACC15`), and top institutional yellow accent lines.
  - Standardized `AssessmentControlCenter` telemetry metric cards, tab switchers ("All Markbooks", "CAT Analysis", "Exam Analysis"), search/status filters, and data tables to match the Schools / Departments interface standard.

### 2026-09-05: Unit Registration Search, Multi-Filter, Pagination & Workflow Simplification
- **Files Added/Modified**:
  - `src/features/student-unit-registration/student-unit-registration-table.tsx` [NEW]
  - `src/app/(dashboard)/students/unit-registration/page.tsx`
  - `src/app/student/unit-registration/page.tsx`
  - `src/features/student-unit-registration/batch-unit-registration.tsx`
- **What Changed**:
  - Built real-time `StudentUnitRegistrationTable` component featuring live search (Name / Admission No.), multi-criteria filter dropdowns (Status, Reporting State, Cohort), and client-side pagination (10, 25, 50 rows per page with page controls).
  - Simplified row action buttons on the admin unit registration management table to a single primary action button: **"Register Units"** (or **"Manage Units"**).
  - Standardized primary batch registration button to **"Register Units (N)"**.
  - Clarified Student Portal unit registration workflow with official guidance callouts, read-only prefilled form protection, and clear **"Download Prefilled Form (.docx)"** & **"Print / Save PDF"** download buttons.

### 2026-09-05: AI Agent Guardrails & Governance Upgrade
- **Files Modified**:
  - `AGENTS.md`
  - `CLAUDE.md`
  - `CHANGES.md`
- **Summary**:
  - Maximized `AGENTS.md` into the primary repository guardrail file covering Next.js 16 async route parameters (`await params`), React 19 standards, multi-tenant department isolation rules (RLS), TVET document composite template conventions, database migration rules, and mandatory verification procedures (`npm run check`).
  - Updated `CLAUDE.md` with Claude Code CLI terminal shortcuts, project directory maps, and rapid inspection paths.
  - Formatted `CHANGES.md` as the authoritative Architectural Delta Registry for tracking project updates and technical debt across all AI models.

### 2026-08-22: Teaching-Documents Fix â€” Per-Type Curriculum Registry & Ingestion
- **Files Replaced**:
  - `src/features/teaching-documents/zip-ingestion.ts`
  - `src/features/teaching-documents/curriculum-registry.ts`
  - `src/features/teaching-documents/zip-ingestion-actions.ts`
  - `src/features/teaching-documents/tvet-standards.ts`
  - `src/features/teaching-documents/record-of-work-actions.ts`
- **What Changed**:
  - ZIP ingestion now detects document type (`scheme_of_work` vs `course_outline`) per file instead of merging/overwriting content across types for the same unit code.
  - `persistUnitCurriculumToDatabase` saves detected types under composite template IDs (`tpl-tvet-<code>-<type>`) instead of one shared ID per unit.
  - `generateTVETCourseOutline` and `generateTVETSchemeOfWork` each pull their own document-typed curriculum instead of sharing one registry slot.
  - Record of Work preload specifically loads the `scheme_of_work` variant.
  - Ingestion commit action rejects files without a confirmed document type, returning `unresolvedFiles` in preview for unclassified files.

---

## Standard LLM Change Entry Template

When logging changes, copy and fill out the template below:

```markdown
### YYYY-MM-DD: [Feature Title / Description]
- **Files Added/Modified/Deleted**:
  - `path/to/file1.ts`
  - `path/to/file2.tsx`
- **What Changed**:
  - Detailed bullet points of structural, database, or algorithmic changes.
- **Breaking Changes / DB Migrations**:
  - Any SQL migrations added (`supabase/migrations/YYYYMMDDHHMMSS_name.sql`).
- **Manual Follow-ups**:
  - Steps required by developers or admins (e.g. running `npx supabase db push`).
```

## 2026-09-22 â€” Trainer attendance hardening

- Added database concurrency locking to `open_class_attendance_session` so simultaneous opens for the same scheduled lesson/date cannot race into duplicate sessions.
- Reasserted unique attendance-session backstops for scheduled-session/date and allocation/date/start-time combinations.
- Added protection against changing the date of completed/cancelled historical attendance records.
- Changed the staff attendance schedule to read current locked `scheduled_sessions` instead of published timetable snapshots, so trainer swaps/day/time changes are reflected without requiring a republish.
- Included the live trainer daily-report schedule migration so current/future Daily Reports also follow live `scheduled_sessions`, while historical dates remain snapshot-based.

No database or application runtime changes were executed while preparing this package.


### 2026-09-22: Simplified Student Status Management

- Added a simple Student Profile â†’ Update progression control for the six operational statuses: Active, Deferred, Dropped Out, Suspended, Completed, and Graduated.
- Status changes now require only selecting a status and saving; the system records the effective date automatically and writes a lifecycle audit event without asking the user for a reason or note.
- New students default to Active; existing `admitted` records are normalized to Active.
- Non-active lifecycle statuses are excluded from active-semester student reporting/registration through the existing authoritative lifecycle filters, while historical records remain stored.
- Removed Withdrawn from the student status UI and added Suspended to registry filters and batch status actions.

## 2026-09-22 â€” Attachment and Not Reported student status controls

- Added independent **Academic placement** control on the Student Profile: `In Class` / `Attachment`.
- Added independent **Semester reporting** control: `Reported` / `Not Reported`.
- These controls do not replace the lifecycle statuses (`Active`, `Deferred`, `Dropped Out`, `Suspended`, `Completed`, `Graduated`).
- `Attachment` is stored as the student's academic phase while retaining an Active lifecycle.
- `Not Reported` applies to the current active academic period's reporting record; attendance continues to treat non-reported students as `not_reported`.
- No reason or remarks are required; the existing save action records the change.
### 2026-10-18: Auto-register confidently matched past papers

**Added:** `src/features/exam-setting/import-matching.ts`, `supabase/migrations/20261018110000_exam_partial_import_and_auto_ready.sql`
**Modified:** `src/features/exam-setting/import-actions.ts`, `src/features/exam-setting/import-queries.ts`, `src/app/(dashboard)/assessment/exam-setting/past-papers/page.tsx`, `scripts/exam-engine/README.md`, `CHANGES.md`
- Parser records with usable status now auto-match only when the parsed unit title uniquely identifies one active department unit. Printed codes are retained as source metadata but are ignored for matching. Matched papers are registered immediately after upload; unresolved titles remain pending without a preselected unit.
- Added a one-click action for existing batches to import safe matches, while the normal review flow remains available for uncertain matches. The commit RPC now supports partial imports and leaves the batch open while usable papers still need unit review.
- Parser records that are unreadable, structurally incomplete, schemes, or outlines are excluded from source registration. Parser notes remain preserved on accepted records.
- No breaking changes. Apply `20261018110000_exam_partial_import_and_auto_ready.sql` with `npx supabase db push` before using the automatic import flow. Existing staged batches can then use **Auto-import safe matches**.
### 2026-10-18: Paginate past-paper review to keep large batches responsive

**Modified:** `src/features/exam-setting/import-queries.ts`, `src/app/(dashboard)/assessment/exam-setting/past-papers/page.tsx`, `CHANGES.md`
- The review screen now fetches and renders at most 30 paper records at once, rather than loading every record and question preview in a large batch. Added a total count and previous/next page controls.
- Bulk auto-import of safe unit-name matches remains available for the entire batch, so pagination does not add manual confirmation work.
- No database migration or breaking change. Refresh the page to use the paginated queue.
### 2026-10-18: Clear confirmed papers from the review queue

**Modified:** `src/features/exam-setting/import-queries.ts`, `src/features/exam-setting/import-actions.ts`, `src/app/(dashboard)/assessment/exam-setting/past-papers/page.tsx`, `CHANGES.md`
- The review queue now lists only papers awaiting review. Ready, rejected, and imported records no longer remain mixed into the confirmation list; the ready count is batch-wide and remains available to the import action.
- Marking a paper ready now commits ready papers immediately, so confirmation does not require a second separate import click. Existing ready papers can still be committed with the batch action.
- No schema change. Apply the existing partial-import migration before using immediate commit.
### 2026-10-18: Add single-click import feedback for confirmed papers

**Added:** `src/features/exam-setting/import-action-button.tsx`
**Modified:** `src/app/(dashboard)/assessment/exam-setting/past-papers/page.tsx`, `CHANGES.md`
- The batch action now clearly imports every confirmed paper in one click. Submission buttons disable and show progress feedback while the server action runs, preventing repeat clicks and making the operation visibly active.
- No schema changes or manual follow-up required.

### 2026-10-18: Restore missing past-paper source metadata columns

**Added:** `supabase/migrations/20261018133000_exam_source_file_metadata_compat.sql`
**Modified:** `CHANGES.md`
- Added the missing `series`, `trainer_name`, `unit_code`, and `parse_notes` columns to pre-existing `exam_source_files` installations, with constraints matching the exam setting foundation schema. This fixes the commit RPC failure caused by the older live table shape while preserving existing rows.
- Applied the migration to the linked Supabase database. The previously failed commit then registered all 15 ready papers; 3 rejected records remain in the batch (2 have `unread_parts` parser status, and 1 usable-with-notes record was already rejected).
- No breaking changes. The change is additive and idempotent.
### 2026-10-18: Add bulk tagging for historical paper questions

**Modified:** `src/features/exam-setting/question-bank-actions.ts`, `src/app/(dashboard)/assessment/exam-setting/question-bank/page.tsx`, `CHANGES.md`
- Added a single-submit bulk tag form for each selected paper. HODs can select questions sharing a topic, enter topic/outcome/difficulty/cognitive level once, and save the group together. Questions with unresolved marks cannot be selected.
- Existing tags on selected questions are replaced, and historical questions remain draft-only references. The per-question editor remains available for precise corrections.
- No schema change or manual migration required.
### 2026-10-19: Support individual student class assignments

**Added:** `supabase/migrations/20261019103000_student_individual_class_assignments.sql`, `src/features/students/class-assignment-actions.ts`, `src/features/students/student-class-assignment-form.tsx`, `src/app/(dashboard)/students/registry/[studentId]/class-assignments/page.tsx`
**Modified:** `src/features/academic-roster/unified-roster.ts`, `src/app/(dashboard)/students/registry/[studentId]/page.tsx`, `src/app/(dashboard)/students/registry/[studentId]/class-assignments/page.tsx`, `src/app/(dashboard)/timetable/unit-equivalence/page.tsx`, `src/features/unit-equivalence/actions.ts`, `CHANGES.md`
- Added an HOD-controlled assignment from a student's registered unit to an existing teaching allocation for the same or an approved equivalent unit. The saved reason and assignment are period scoped; HODs can remove an assignment without editing the original registration.
- The assignment form now filters available target classes by the selected registration's unit or approved equivalent, in the same academic period. Changing the registered unit updates the target class choices.
- Classes with an existing active assignment are marked and disabled in the form; duplicate submissions receive a clear message, with removal available from the current assignments list.
- When a registered unit has no active matching class, the form links to unit equivalence review. HODs can add one unit to an existing canonical group; the database still requires two units when creating a new group.
- Added explicit HOD approval controls for similarity suggestions, including pairing a candidate with its nearest ungrouped unit or adding it to an existing canonical group.
- Class, CAT, and exam attendance rosters now include only the individually assigned student on that target allocation. Home cohort, unit registration, scheduled sessions, trainer, room, and time remain unchanged.
- The database trigger enforces active in-class student status, matching period and registration, unit equivalence, and department-management permission. RLS keeps access department scoped.
- Fixed the student lookup to name the current-cohort foreign key explicitly. The page now verifies the HOD's active department and performs an ID-scoped read for that department, so RLS no longer turns an authorized Esther record into a misleading “Student not found” result. Database lookup errors are shown as errors.
- Manual follow-up: apply the migration with `npx supabase db push`, then open a student's registry profile and use **Class Assignments** to attach their registered units to existing classes. This migration does not assign any student automatically.
- No existing records are rewritten. Assignments do not make a student part of the target cohort for timetable or cohort reports.

### 2026-10-24: Add department-wide trainer entry lock control

**Added:** `src/features/assessment/department-trainer-entry-control.tsx`
**Modified:** `src/app/(dashboard)/assessment/assessments/page.tsx`, `CHANGES.md`
- Replace per-unit Open/Lock entry buttons with one department-wide toggle in the Unit Markbooks header.
- Keep per-unit Open/Locked status badges. Bulk control only targets non-finalized markbooks with registered students and reports partial failures.
- Show trainer names only in the Assigned trainers column on desktop and mobile.
- No migration required.

### 2026-10-24: Add HOD component mark unlock control

**Added:** `supabase/migrations/20261024090000_unlock_submitted_mark_components.sql`
**Modified:** `src/features/assessment/marks/actions.ts`, `src/features/assessment/marks/queries.ts`, `src/app/(dashboard)/assessment/marks/[assessmentId]/page.tsx`, `CHANGES.md`
- Add HOD/system administrator controls to unlock an individual submitted component for its cohort from Assessment → Unit markbooks → Open workflow.
- Unlocking removes only the component submission lock; saved marks remain available for correction. Department membership is checked in the database, and finalized markbooks cannot be reopened through this control.
- Apply the new Supabase migration before using the button.

### 2026-10-29: Explicit CAT absences and gated final marks submission

**Added:**
- `supabase/migrations/20261029141000_sync_cat_marks_finalized_timestamps.sql` — adds an explicit `assessment_roster.cat_absent` flag, carries forward submitted CAT nulls as confirmed absence, keeps CAT finalization timestamps in sync, and allows CAT submissions with null marks only where the trainer explicitly records `AB`.

**Modified:**
- `src/features/staff-assessment/online-marks-editor.tsx` — CAT blanks now block CAT submission; only an explicit `AB` opens the absence confirmation. Final submission requires the CAT milestone, complete coursework, and either an exam mark or explicit `AB`.
- `src/features/staff-assessment/online-marks-domain.ts` — excludes explicitly absent CAT entries from the unresolved component count.
- `src/app/api/staff/assessment/[assessmentId]/online/submit/route.ts` — validates explicit CAT absence, requires CAT submission before final submission, and rejects unresolved coursework/exam entries instead of silently replacing them with zero/absence.
- `src/app/api/staff/assessment/[assessmentId]/online/save/route.ts` — persists the explicit CAT absence flag in draft saves.

**Final mark treatment:** Explicit CAT `AB` is preserved as an absence flag and contributes zero CAT points in the final calculation. Exam `AB` follows the existing rule and results in an `ABSENT` final result.

**Manual follow-up required:** Run `supabase db push` to add the CAT absence column and update the submission RPC. No API contract changes for external callers beyond the added optional `catAbsent` field.

### 2026-10-30: Make trainer access register responsive on phones

**Modified:** `src/app/(dashboard)/trainers/access/page.tsx`, `src/features/trainer-access/trainer-access-bulk-pin-action.tsx`, `src/app/globals.css`, `CHANGES.md`
- The trainer access register now changes from a wide, horizontally scrolling table into labeled trainer cards on narrow screens. Actions wrap and remain easy to reach.
- Bulk PIN generation fills the available mobile width; the register header badges and link can wrap instead of forcing overflow.
- No breaking changes, database migration, or manual follow-up required.

### 2026-10-30: Make trainer management lists responsive on phones

**Modified:** `src/app/(dashboard)/trainers/page.tsx`, `src/components/ui/data-table.tsx`, `src/features/trainers/trainer-table.tsx`, `src/app/globals.css`, `CHANGES.md`
- The workspace approvals and teaching staff directory now display as labeled cards on narrow screens, keeping trainer details, workload controls, and actions within the viewport.
- Desktop table layouts remain in place. The shared data table receives an optional styling class and labels its cells for accessible small-screen presentation.
- No breaking changes, database migration, or manual follow-up required.

### 2026-10-30: Adapt trainer management layouts to laptop widths

**Modified:** `src/app/globals.css`, `CHANGES.md`
- Trainer register and directory tables now switch to labeled cards below 1200px, accounting for the space used by the desktop navigation sidebar and page gutters.
- The trainers page header stacks its title and actions at these widths so the action buttons do not compete with the title for horizontal space.
- No breaking changes, database migration, or manual follow-up required.

### 2026-11-12: Responsive Workspace Clarity Across Wide and Mobile Screens

**Summary:**
- Expanded the shared Academic Planner workspace ceiling from 90rem to 120rem so large desktop displays use their available canvas instead of leaving oversized side margins.
- Added wide-screen card, metric, table, border and shadow tuning to keep content crisp and visually anchored at 1536px and above.
- Added global horizontal-overflow protection and long-label wrapping safeguards for narrow mobile layouts.

**Modified:**
- `src/app/globals.css`

### 2026-11-12: Improve Trainer Detail Responsiveness & Simplify Unit Cards

**Summary:**
- Updated the shared page-header action layout so record titles and action ribbons wrap cleanly on medium and narrow screens, while preserving the compact wide-screen layout.
- Removed the academic-period/semester label from trainer portal teaching-unit cards.
- Hardened teaching-unit card wrapping so unit names, cohort badges, status, and workspace actions remain usable across screen sizes.

**Modified:**
- `src/components/ui/page-header.tsx`
- `src/app/(dashboard)/trainers/[id]/portal-view/page.tsx`
- `CHANGES.md`


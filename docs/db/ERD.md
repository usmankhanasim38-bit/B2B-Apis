# DSD Entity Relationship Diagram

## Visual Schema Overview

> **Note:** `main_activities`, `sub_activities`, and `cumulative_adjustment_logs` tables are out of scope for this phase — they will be implemented by a separate team member. `subActivityId` is retained as a plain FK string on `DSD`. See the **Deferred Tables — Expected Schema** section in `DATABASE_DESIGN.md` for the full spec.
>
> There is **one DSD table** that stores all primary work data. There is no separate tasks table.
> Only **one DSD per sub-activity per day** is allowed (`UNIQUE [subActivityId, date]`).
> `projectId` is denormalized on `DSD` for direct project-level queries (avoids 3-level joins).

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          DSD (Daily Site Diary)                              │
│─────────────────────────────────────────────────────────────────────────────│
│ PK  id: String (cuid)                                                        │
│ UK  dsdCode: String                     "DSD-2026-02-25-001"                │
│     date: DateTime                                                           │
│ FK  projectId → Project.id              Denormalized for project queries     │
│     subActivityId: String               FK → sub_activities.id (deferred)   │
│ FK  submittedById → User.id                                                  │
│     status: DSDStatus (enum)            DRAFT/SUBMITTED/PENDING/APPROVED    │
│                                                                               │
│     -- TASK START (foreman opens DSD on mobile) --                          │
│     location: String?                   "Zone A" (from sub-activity)         │
│     startTime: DateTime?                Auto-captured at task start           │
│     plannedQuantity: Float?             Copied from sub-activity budget      │
│     unit: String?                       Copied from sub-activity unit        │
│     weatherConditions: String?          Optional                             │
│     -- TASK COMPLETION (foreman fills at shift end) --                       │
│     actualQuantity: Float?              Completed quantity entered by foreman│
│     endTime: DateTime?                  Auto-captured at task complete       │
│     duration: Int?                      Minutes between start and end        │
│     notes: Text?                        Foreman notes                        │
│                                                                               │
│     -- Compliance & QS --                                                    │
│     complianceScore: Float?             0-100                                │
│     qsValidated: Boolean                                                     │
│ FK  qsValidatedById → User.id                                               │
│     qsValidatedAt: DateTime?                                                 │
│     qsNotes: Text?                                                           │
│     qsAdjustedQty: Float?               QS-verified quantity                │
│     qsAdjustmentNote: Text?                                                  │
│     qsHasEvidence: Boolean                                                   │
│                                                                               │
│     -- Workflow --                                                            │
│     submittedAt: DateTime?                                                   │
│ FK  approvedById → User.id                                                   │
│     approvedAt: DateTime?                                                    │
│ FK  rejectedById → User.id                                                   │
│     rejectedAt: DateTime?                                                    │
│     rejectionReason: Text?                                                   │
│     notes: Text?                        Foreman notes                        │
│     createdAt: DateTime                                                      │
│     updatedAt: DateTime                                                      │
│                                                                               │
│ UK  [subActivityId, date]               One DSD per sub-activity per day    │
└─────────────────────────────────────────────────────────────────────────────┘
         │                           │                           │
         │ 1:N                       │ 1:N                       │ 1:N
         ↓                           ↓                           ↓
┌──────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│   DSD Photo Asset    │   │    DSD Employee      │   │      DSD Asset       │
│──────────────────────│   │──────────────────────│   │──────────────────────│
│ PK  id               │   │ PK  id               │   │ PK  id               │
│ FK  dsdId → DSD.id   │   │ FK  dsdId → DSD.id   │   │ FK  dsdId → DSD.id   │
│     photoType (enum) │   │     employeeId*      │   │ FK  assetId → Asset  │
│     - BEFORE         │   │     * plain string   │   │     assetName        │
│     - AFTER          │   │       NOT FK to users│   │     assetCode        │
│     - QS_EVIDENCE    │   │     employeeIdCard?  │   │     assetType        │
│     - PROGRESS       │   │       e.g. "EMP-001" │   │     hoursUsed?       │
│     photoUrl         │   │     employeeName     │   │     NULL at start;   │
│     thumbnailUrl?    │   │     role             │   │     set at shift end │
│     caption?         │   │     hoursWorked?     │   │     scanMethod?      │
│     takenAt          │   │     NULL at start;   │   │     - QR_SCAN        │
│ FK  takenById → User │   │     set at shift end │   │     - MANUAL         │
│     location? (JSON) │   │     scanMethod?      │   │     assignedAt       │
│     metadata? (JSON) │   │     - FACE_SCAN      │   │     createdAt        │
│     createdAt        │   │     - QR_SCAN        │   └──────────────────────┘
│                      │   │     - MANUAL         │                │ N:1
│                      │   │     assignedAt       │                ↓
│                      │   │     createdAt        │
└──────────────────────┘                                 ┌──────────────────┐
           │ N:1                                         │      Asset       │
           ↓                                             │──────────────────│
  ┌──────────────────┐                                   │ PK  id           │
  │      User        │                                   │ UK  assetCode    │
  │──────────────────│                                   │     name         │
  │ PK  id           │                                   │     type         │
  │     email        │                                   │     description  │
  │     firstName    │                                   │     isActive     │
  │     lastName     │                                   │ UK  qrCode?      │
  │     roleId       │                                   │     createdAt    │
  │     ...          │                                   │     updatedAt    │
  │ (existing model) │                                   └──────────────────┘
  └──────────────────┘
           ↑
           ├── DSDPhotoAsset.takenBy (N:1)
           ├── DSD.submittedBy      (N:1, one user → many DSDs)
           ├── DSD.qsValidatedBy    (N:1, one user → many DSDs)
           ├── DSD.approvedBy       (N:1, one user → many DSDs)
           └── DSD.rejectedBy       (N:1, one user → many DSDs)
```

---

## Relationship Summary

> **Deferred relationships** (main_activities / sub_activities / cumulative_adjustment_logs — separate team):
> - Project → MainActivity (1:N)
> - MainActivity → SubActivity (1:N)
> - SubActivity → DSD via `subActivityId` (FK column exists, Prisma relation added when tables are delivered)
> - MainActivity → CumulativeAdjustmentLog (1:N)

### One-to-Many Relationships

0. **Project → DSD (via projectId)**
   - `projectId` is denormalized on DSD for direct project-level queries
   - Allows filtering/listing DSDs by project without 3-level joins
   - Cascade behavior: Restrict (project cannot be deleted with active DSDs)

1. **DSD → DSDPhotoAsset**
   - One DSD has multiple photos (before, after, QS evidence, progress)
   - Cascade delete: If DSD deleted, all photos deleted

2. **DSD → DSDEmployee**
   - One DSD can have multiple employees assigned
   - Cascade delete: If DSD deleted, all assignments deleted

3. **DSD → DSDAsset**
   - One DSD can have multiple assets assigned
   - Cascade delete: If DSD deleted, all assignments deleted

### Many-to-One Relationships

4. **User → DSD (submittedBy)**
   - One user (foreman) can submit many DSDs
   - Restrict delete: Cannot delete user with submitted DSDs

5. **User → DSD (qsValidatedBy)**
   - One user (QS) can validate many DSDs
   - Set null on delete: If QS user deleted, field becomes null

6. **User → DSD (approvedBy/rejectedBy)**
   - One user (PM) can approve/reject many DSDs
   - Set null on delete: If PM user deleted, field becomes null

7. **Asset → DSDAsset**
   - One asset can be used in many DSDs
   - Restrict delete: Cannot delete asset with active usage

9. **User → DSDPhotoAsset (takenBy)**
   - One user can take many photos
   - Set null on delete: If user deleted, field becomes null

> **Note on DSDEmployee:** `employeeId` is a plain string — DSD employees are site workers who may not have system accounts. No FK relation to the `users` table is enforced.

---

## Data Flow Diagram

### Mobile App → Backend Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         MOBILE APP WORKFLOW                               │
└──────────────────────────────────────────────────────────────────────────┘

1. FOREMAN SELECTS PROJECT & DATE
   │
   ├─→ Check if DSD exists for this sub-activity today
   │   ├─ YES: Load existing DRAFT DSD
   │   └─ NO:  Create new DSD with status=DRAFT
   │
2. FOREMAN STARTS WORK
   │
   ├─→ Select Sub-Activity / Area (subActivityId + location)
   ├─→ Scan/Select Employees (create DSDEmployee records)
   ├─→ Scan/Select Assets (create DSDAsset records)
   ├─→ Capture START photo (create DSDPhotoAsset with type=BEFORE)
   ├─→ Set DSD startTime
   │
3. WORK IN PROGRESS
   │
   ├─→ Can add/remove employees/assets
   ├─→ Can take additional PROGRESS photos
   │
4. FOREMAN COMPLETES DSD
   │
   ├─→ Enter actualQuantity and unit
   ├─→ Enter hours for each employee (update DSDEmployee.hoursWorked)
   ├─→ Enter hours for each asset (update DSDAsset.hoursUsed)
   ├─→ Capture END photo (create DSDPhotoAsset with type=AFTER)
   ├─→ Set DSD endTime, duration
   │
5. FOREMAN SUBMITS DSD
   │
   ├─→ Validate: has photos, has quantity data
   ├─→ Calculate complianceScore
   ├─→ Update DSD: status=SUBMITTED, submittedAt=now()
   │
└─→ DSD NOW IN SYSTEM, AWAITING QS REVIEW
```

### Approval Workflow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         APPROVAL WORKFLOW                                 │
└──────────────────────────────────────────────────────────────────────────┘

DSD [status=SUBMITTED]
   │
   ├─→ QS REVIEWS DSD (Web App)
   │   │
   │   ├─→ Review photos (before/after)
   │   ├─→ Check actualQuantity vs plannedQuantity
   │   ├─→ If adjustment needed:
   │   │   ├─ Set qsAdjustedQty
   │   │   ├─ Write qsAdjustmentNote
   │   │   └─ Optionally upload QS_EVIDENCE photo
   │   │
   │   └─→ QS VALIDATES DSD:
   │       ├─ Set qsValidated=true
   │       ├─ Set qsValidatedById=QS user id
   │       ├─ Set qsValidatedAt=now()
   │       ├─ Write qsNotes (optional)
   │       └─ Update status=PENDING
   │
   ├─→ PM REVIEWS DSD (Web App)
   │   │
   │   ├─→ OPTION A: APPROVE
   │   │   ├─ Set status=APPROVED
   │   │   ├─ Set approvedById=PM user id
   │   │   └─ Set approvedAt=now()
   │   │
   │   └─→ OPTION B: REJECT
   │       ├─ Set status=REJECTED
   │       ├─ Set rejectedById=PM user id
   │       ├─ Set rejectedAt=now()
   │       └─ Write rejectionReason
   │
   └─→ END: DSD status is final (APPROVED or REJECTED)
```

---

## Enums Visualization

### DSDStatus
```
┌────────────────────────────────────────────────────────┐
│  DSD STATUS ENUM                                       │
├────────────────────────────────────────────────────────┤
│  DRAFT        Created but not submitted                │
│  SUBMITTED    Submitted by foreman, awaiting QS        │
│  QS_REVIEW    QS is actively reviewing (optional)      │
│  PENDING      QS validated, awaiting PM approval       │
│  APPROVED     Approved by PM (final)                   │
│  REJECTED     Rejected by PM (final)                   │
└────────────────────────────────────────────────────────┘
```

### PhotoType
```
┌────────────────────────────────────────────────────────┐
│  PHOTO TYPE ENUM                                       │
├────────────────────────────────────────────────────────┤
│  BEFORE       Photo taken at DSD start                 │
│  AFTER        Photo taken at DSD completion            │
│  QS_EVIDENCE  Photo uploaded by QS for validation      │
│  PROGRESS     Additional progress photo (optional)      │
└────────────────────────────────────────────────────────┘
```

### ScanMethod
```
┌────────────────────────────────────────────────────────┐
│  SCAN METHOD ENUM                                      │
├────────────────────────────────────────────────────────┤
│  FACE_SCAN    Employee assigned via face recognition   │
│  QR_SCAN      Asset/Employee assigned via QR code      │
│  MANUAL       Manually selected from list              │
└────────────────────────────────────────────────────────┘
```

---

## Index Strategy Visualization

### High-Traffic Query Paths

```
📊 DSD LIST QUERY — BY PROJECT (Web App Approvals Page)
   Query: Get all DSDs for a project, filtered by status
   ├─→ WHERE projectId = ? AND status = ?
   └─→ INDEX: (projectId, status) ✅

📊 DSD LIST QUERY — BY SUB-ACTIVITY
   Query: Get all DSDs for a sub-activity
   ├─→ WHERE subActivityId = ?
   └─→ INDEX: (subActivityId) ✅

📊 DSD DETAIL QUERY
   Query: Get DSD with all photos, employees, assets
   ├─→ WHERE dsd.id = ?
   ├─→ JOIN dsd_photo_assets ON dsdId = dsd.id
   │   └─→ INDEX: dsd_photo_assets(dsdId) ✅
   ├─→ JOIN dsd_employees ON dsdId = dsd.id
   │   └─→ INDEX: dsd_employees(dsdId) ✅
   └─→ JOIN dsd_assets ON dsdId = dsd.id
       └─→ INDEX: dsd_assets(dsdId) ✅

📊 FOREMAN DAILY QUERY
   Query: Get today's DSD for a foreman
   ├─→ WHERE submittedById = ? AND date = ?
   └─→ INDEX: (submittedById) + (date) ✅

📊 UNIQUENESS CHECK
   Query: Does a DSD exist for this sub-activity today?
   ├─→ WHERE subActivityId = ? AND date = ?
   └─→ UNIQUE INDEX: [subActivityId, date] ✅

📊 EMPLOYEE UTILIZATION REPORT
   Query: Total hours worked by employee in date range
   ├─→ WHERE employeeId = ? AND dsd.date BETWEEN ? AND ?
   └─→ INDEX: dsd_employees(employeeId) + dsds(date) ✅

📊 ASSET UTILIZATION REPORT
   Query: Total hours used by asset in date range
   ├─→ WHERE assetId = ? AND dsd.date BETWEEN ? AND ?
   └─→ INDEX: dsd_assets(assetId) + dsds(date) ✅
```

---

## Cardinality Estimates

Based on 100 projects, 50 foremen, typical workload:

```
┌─────────────────────────────────────────────────────────────┐
│  TABLE              RECORDS/DAY   RECORDS/MONTH  RECORDS/YEAR│
├─────────────────────────────────────────────────────────────┤
│  DSD                    50            1,500         18,000  │
│  DSDPhotoAsset         150            4,500         54,000  │
│  DSDEmployee           100            3,000         36,000  │
│  DSDAsset               50            1,500         18,000  │
│  Asset (Master)          -                -            500  │
└─────────────────────────────────────────────────────────────┘
Note: main_activities and sub_activities tables are deferred (separate team).

Relationships:
  • 1 DSD : 3 Photos (before, after, optional progress)
  • 1 DSD : 2 Employees (average)
  • 1 DSD : 1 Asset (average)
  • 1 Sub-Activity : Many DSDs (one per day worked)
```

---

## Cascade Delete Behavior

```
DELETE DSD
   ├─→ CASCADE DELETE all DSDPhotoAssets (URLs deleted from storage)
   ├─→ CASCADE DELETE all DSDEmployees
   └─→ CASCADE DELETE all DSDAssets
   (DSD deletion should be soft delete for approved records)

DELETE User (Foreman/QS/PM)
   ├─→ RESTRICT if user has submitted DSDs (submittedById)
   └─→ Must reassign DSDs before deletion

DELETE User (QS/PM)
   ├─→ SET NULL on qsValidatedById/approvedById/rejectedById
   └─→ Historical record preserved

DELETE Asset
   ├─→ RESTRICT if asset used in DSDs
   └─→ Must mark as inactive instead

NOTE: Cascade behavior for Project → main_activities → sub_activities → DSD
will be defined when those tables are implemented by the assigned team member.
```

---

## Storage Distribution

```
┌─────────────────────────────────────────────────────────────┐
│              STORAGE BREAKDOWN (Yearly)                      │
├─────────────────────────────────────────────────────────────┤
│  Database Tables                                  ~0.5 GB   │
│  ├─ DSD records                    18,000        ~50 MB    │
│  ├─ DSDPhotoAsset metadata         54,000        ~30 MB    │
│  ├─ DSDEmployee records            36,000        ~20 MB    │
│  ├─ DSDAsset records               18,000        ~10 MB    │
│  └─ Indexes                                     ~100 MB    │
│                                                              │
│  Object Storage (Photos)                          ~10 GB    │
│  ├─ Original photos (2MB avg)      54,000       ~108 GB    │
│  └─ Thumbnails (100KB avg)         54,000         ~5 GB    │
│                                                              │
│  TOTAL                                           ~113 GB    │
│                                                              │
│  NOTE: main_activities/sub_activities storage (~110 MB)     │
│  will be accounted for when those tables are delivered.     │
└─────────────────────────────────────────────────────────────┘

Growth Rate: ~9-10 GB/month
Retention:   Keep 3 years active, archive older
```

---

## Summary

This ERD provides a comprehensive view of:
- ✅ 5 in-scope tables with full field definitions
- ✅ Primary keys, foreign keys, unique constraints
- ✅ 9 relationship types (1:N and N:1)
- ✅ Single DSD table — no separate tasks table
- ✅ `@@unique([subActivityId, date])` enforces one DSD per sub-activity per day
- ✅ `subActivityId` FK preserved on DSD for deferred relation
- ✅ Cascade delete behavior
- ✅ Data flow from mobile app to approval
- ✅ Workflow state transitions
- ✅ Indexing strategy for common queries
- ✅ Cardinality and storage estimates
- ✅ Enum visualizations
- ⏳ `main_activities` / `sub_activities` tables — deferred to separate team member

The schema is designed for:
- **Performance**: Strategic indexing for common queries
- **Integrity**: Proper foreign keys and constraints
- **Scalability**: Handles 100+ projects, 50+ foremen
- **Flexibility**: JSON fields for extensibility
- **Auditability**: Comprehensive timestamp and user tracking

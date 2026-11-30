# GrievanceIQ AI — Firestore Database Schema

## Collections

### 1. `grievances`
Document ID: Firestore auto-generated ID (e.g. `db.collection('grievances').doc()`).

| Field | Type | Description |
| :--- | :--- | :--- |
| `title` | `string` | Short complaint headline (5-160 chars) |
| `description` | `string` | Full grievance text (10-2000 chars) |
| `department` | `string` | Responsible department (e.g. `Billing & Refunds`) |
| `category` | `string` | Sub-category (e.g. `Refund Delay`) |
| `location` | `string` | City/Hub/Channel (defaults to `Unspecified`) |
| `reporter` | `object` | `{ displayName: string, channel: string }` (no raw PII returned) |
| `severity` | `string` | `'High' \| 'Medium' \| 'Low'` |
| `status` | `string` | `'New' \| 'Repeated Pattern' \| 'Under Review' \| 'Action Assigned' \| 'Resolved'` |
| `clusterId` | `string \| null` | Linked document ID in `clusters` (`null` until clustered) |
| `createdAt` | `Timestamp` | Server timestamp (`FieldValue.serverTimestamp()`) |
| `updatedAt` | `Timestamp` | Server timestamp (`FieldValue.serverTimestamp()`) |

---

### 2. `clusters`
Document ID: Cluster ID (e.g. `CLU-101` or Firestore auto-ID).

| Field | Type | Description |
| :--- | :--- | :--- |
| `title` | `string` | Repeated pattern summary |
| `description` | `string` | Pattern overview |
| `department` | `string` | Primary department |
| `severity` | `string` | `'High' \| 'Medium' \| 'Low'` |
| `trend` | `string \| null` | Weekly trend text |
| `occurrenceCount` | `number` | Number of grouped complaints |
| `rootCause` | `string` | Identified or suspected root cause |
| `confidence` | `number` | Pattern confidence percentage (`0-100`) |
| `grievanceIds` | `string[]` | Linked grievance document IDs |
| `actionIds` | `string[]` | Indexed IDs of embedded preventive actions for `PATCH /api/actions/:id` |
| `preventiveActions` | `object[]` | Array of `{ id, title, owner, status, previousStatus, updatedAt }` |
| `createdAt` | `Timestamp` | Server timestamp |
| `updatedAt` | `Timestamp` | Server timestamp |

---

### 3. `action_logs`
Document ID: Firestore auto-generated ID.

| Field | Type | Description |
| :--- | :--- | :--- |
| `actionId` | `string` | ID of the preventive action updated |
| `clusterId` | `string` | Parent cluster document ID |
| `actionTitle` | `string` | Action title snapshot |
| `previousStatus` | `string` | Status before the transition |
| `newStatus` | `string` | Status after the transition |
| `updatedAt` | `Timestamp` | Server timestamp |

## Composite Indexes
Defined in `firestore.indexes.json` for filtered paginated queries (`department + createdAt DESC`, `status + createdAt DESC`, `severity + createdAt DESC` on `grievances`; `department + occurrenceCount DESC`, `severity + occurrenceCount DESC` on `clusters`).

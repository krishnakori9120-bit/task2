# GrievanceIQ AI — Hackathon Demonstration Guide

## Live Cloud Features vs. Preview Mode

| Capability | Preview Mode (No `.env` keys) | Live Mode (`.env` + Auth enabled) |
| :--- | :--- | :--- |
| Landing Page, Citizen/Admin Portals, Filters, Sort, Modal | Working (Sample Data) | Working (Live Firestore) |
| Citizen Registration & Login | Blocked until Email/Password enabled | Live Firebase Auth |
| Submit Grievance + Image Upload (`POST /api/grievances`) | Shows honest `401`/`503` notice | Saves to Cloud Firestore + notifies user |
| Gemini Classification, Duplicates, Root Cause & Insights | Unavailable (`AI_NOT_CONFIGURED`) | Live Gemini 2.5 Flash JSON analysis |
| Admin Triage, Cluster Approval & `action_logs` | Local state toggle in Demo | Persistent Firestore transactions |

---

## 10-Step Live Hackathon Walkthrough

1. **Landing Page (`http://localhost:5173/`):** Show the clean government-tech portal, role-based login tabs, and security posture.
2. **Citizen Registration:** Click **Register**, create a citizen account (e.g., `citizen.demo@example.com`), and enter the **Citizen Grievance Portal**.
3. **Submit Grievance + Image:** Click **Submit Grievance**, enter:
   - **Title:** `Duplicate debit after checkout timeout on order #90421`
   - **Description:** `Payment gateway timed out at checkout, charged twice, and automated refund has not arrived after 4 days.`
   - **Department:** `Billing & Refunds` | **Category:** `Refund Delay` | **Severity:** `High` | **Location:** `Mumbai`
   - Optionally attach a small PNG/JPEG screenshot (`<= 350 KB`).
   - Confirm automatic complaint code (`GRV-2026-...`) and receipt notification.
4. **Admin Login:** Sign out and log in using the admin email configured in `ADMIN_EMAILS`.
5. **Gemini AI Classification & Root Cause:** Open the newly submitted grievance in **All Grievances**, click **Analyze with Gemini AI**, and inspect:
   - Suggested Department & Severity
   - Duplicate Complaint Candidates & Similarity Scores
   - Suspected Root Cause + Confidence % + Explicit Uncertainty Note
   - Recommended Immediate & Permanent Preventive Actions
6. **Human-in-the-Loop Approval:** Click **Approve & Create/Link Cluster** to convert the AI recommendation into a tracked cluster + audit log entry.
7. **Admin Assignment & Status Update:** Assign an officer (e.g., `R. Sharma`), change status to `Action Assigned`, add a remark, and click **Save Administrative Update**.
8. **Preventive Action Completion:** Switch to **Preventive Actions** and mark the action `Completed` (persists to `clusters` and writes an entry to `action_logs`).
9. **Analytics & AI Insights:** Open **Analytics & AI** to show live Firestore counts, department distribution bars, action completion rate, and ask Gemini: *"Which department currently has the most pending high-severity complaints?"*
10. **Citizen Verification:** Log back in as the citizen to confirm the updated status timeline and in-app notification.

# PowerPlant360 — Complete User Guide
*Every screen, module and workflow — for plant staff, managers and administrators*
*Version 1.0  ·  12 December 2026*

- Web console: https://powerplantmanagementsystem.vercel.app/
- REST API: https://power-plant-management-system.vercel.app/

---

## Contents

- 1. About This Guide
- 2. Getting Started
- 3. Using the Interface
- 4. Roles, Permissions and Plant Access
- 5. Common Task Walkthroughs
- 6. Module Reference
- 7. Data Rules and Validation
- 8. Notifications, Search and History
- 9. Troubleshooting
- 10. Security Best Practices
- 11. Frequently Asked Questions
- Appendix A — Status Reference
- Appendix B — Glossary
- Appendix C — Quick Reference

---

# 1. About This Guide

This guide explains how to use every part of the PowerPlant360 web application: signing in, understanding the navigation, creating and updating records, moving records through their lifecycle, and finding information. It is written for plant staff, supervisors, managers and administrators who use the system, not only for developers.

| Item | Detail |
| --- | --- |
| Application | PowerPlant360 — Integrated Power Plant Management System |
| Web console | https://powerplantmanagementsystem.vercel.app/ |
| REST API | https://power-plant-management-system.vercel.app/ |
| Audience | Operators, plant and department managers, maintenance, inventory, procurement, safety, HR and administrators |
| Supported browsers | Current versions of Chrome, Edge, Firefox or Safari (desktop recommended; mobile supported) |
| This guide covers | All menu sections, record lifecycles, forms, filters, search, notifications and account settings |

> **Note:** Screens and buttons are permission-aware. If a menu item or action is not visible, your role or plant scope does not include it. The server enforces the same rule even if a request is made manually.

# 2. Getting Started

## 2.1 What you need

- A supported browser and an internet connection.
- A pre-provisioned PowerPlant360 account. Accounts are created by an administrator; the application does not allow self-registration.
- At least one plant assigned to your account, unless you are a Super Administrator.
- The temporary password provided by your administrator, if this is your first sign-in.

## 2.2 Sign in

1. Open https://powerplantmanagementsystem.vercel.app/ in your browser.
2. You are redirected to the Sign in page.
3. Enter your work email and password. Use the eye icon to show or hide the password if needed.
4. Select Sign in.
5. On success you land on the Dashboard. On failure, an error message appears above the button.

| Message | What it means | What to do |
| --- | --- | --- |
| Invalid email or password | The credentials do not match an active account. | Re-check the email and password; use the demo buttons on the login page for a demo account. |
| Account is not active | The account is suspended, locked or deactivated. | Contact an administrator. |
| Cannot reach the API | The browser cannot reach the backend service. | Check your connection and try again; report it if it persists. |

> **Note:** The login page shows quick-fill buttons for the seeded demo accounts (when the demo seed has been applied). The demo password is PowerPlant360!Demo unless the deployment changed it.

## 2.3 Demo accounts

A seeded environment contains one account per role. Plant scope controls which plant data each account can see.

| Email | Role | Plant access |
| --- | --- | --- |
| admin@powerplant360.local | Super Administrator | All plants |
| plant.manager@powerplant360.local | Plant Manager | GTPP |
| ops.manager@powerplant360.local | Operations Manager | GTPP, KHPS |
| shift.supervisor@powerplant360.local | Shift Supervisor | GTPP |
| operator@powerplant360.local | Operator | GTPP |
| maintenance.manager@powerplant360.local | Maintenance Manager | GTPP, KHPS |
| maintenance.engineer@powerplant360.local | Maintenance Engineer | GTPP |
| technician@powerplant360.local | Technician | GTPP |
| inventory.manager@powerplant360.local | Inventory Manager | GTPP, KHPS |
| procurement.officer@powerplant360.local | Procurement Officer | GTPP, KHPS |
| safety.officer@powerplant360.local | Safety Officer | GTPP, KHPS |
| hr.officer@powerplant360.local | HR Officer | GTPP, KHPS |
| auditor@powerplant360.local | Auditor | GTPP, KHPS |

> **Note:** The seed refuses to run in production unless SEED_ALLOW_PRODUCTION=true. Demo accounts and the shared demo password must be removed or rotated before a real deployment.

## 2.4 Password policy

- At least 12 characters.
- At least one uppercase letter and one lowercase letter.
- At least one number and one special character.
- The password can be changed from Profile → Change password.
- Changing the password signs you out of all sessions, so sign in again with the new password.

If you are locked out, contact an administrator. The public login screen does not provide a self-service password reset.

## 2.5 First-time checklist

1. Sign in and confirm your name and role in the bottom of the sidebar.
2. Open the plant switcher and confirm the plant you are working in.
3. Open Profile and review your active sessions.
4. Change the temporary password if you were asked to.
5. Open Dashboard and Reports to confirm your role can load data.
6. If a menu section you need is missing, ask an administrator to review your roles and plant access.

## 2.6 Sign out

- Select your name/avatar in the top-right corner and choose Sign out.
- Use Profile → Sign out all sessions if you used a shared or lost device.
- Always sign out on shared control-room or office computers.

# 3. Using the Interface

## 3.1 Sidebar

The left sidebar contains every section your role can access. On desktop it stays fixed while the page content scrolls; on mobile it opens as a drawer from the menu button.

| Section | What it contains |
| --- | --- |
| Overview | Dashboard, Reports |
| Assets | Plants, Units, Equipment, Equipment Categories, Departments |
| Operations | Shift definitions, Shift assignments, Shift logs, Generation, Outages, Operational events, Unit status |
| Maintenance | Work orders, Maintenance plans, Equipment failures, Inspections |
| Inventory | Warehouses, Items, Stock, Transactions, Reservations, Goods receipts, Goods issues |
| Procurement | Suppliers, Requisitions, Purchase orders |
| Safety | Incidents, Hazards, Risk assessments, Inspections, Corrective actions, Permits to work |
| Workforce | Employees, Attendance, Leave requests, Training, Certifications, Skills |
| Documents | Documents, Categories |
| Administration | Users, Roles & permissions, Settings, Workflows, Audit log |

> **Note:** The sidebar only lists what you may read. A hidden section is not necessarily empty — it means your account is not allowed to read it.

## 3.2 Top bar

| Control | Purpose |
| --- | --- |
| Search everything (or Ctrl/Cmd + K) | Open the permission-aware global search. |
| Plant switcher | Change the active plant. Super Administrators can also choose All plants. |
| Theme toggle | Switch between light and dark mode. |
| Notification bell | Unread count, recent notifications, mark all read, and a link to the full notification page. |
| User menu | Your name, role, Profile and Sign out. |

## 3.3 Active plant scope

Most records belong to a plant. The plant switcher decides which plant the screens display and which plant is preselected in forms.

- Super Administrator: can choose All plants (portfolio view) or one plant.
- Every other user: sees only the plants assigned to their account; the switcher lists those plants.
- The selection is remembered in a cookie, so it survives page reloads.
- If you have no plant assigned, plant-scoped screens show no data. Ask an administrator to add plant access.
- Some global records (for example users, suppliers and the item master) are not plant-scoped and remain visible to permitted roles.

## 3.4 Global search

1. Press Ctrl + K (Windows) or Cmd + K (macOS), or select the search box in the top bar.
2. Type at least two characters.
3. Results are grouped by type (assets, work orders, documents, people, suppliers).
4. Select a result to open its page.

Search is limited to record types and plants your role can access. If you cannot find a record that exists, check your role and active plant.

## 3.5 Notifications

- The bell shows the number of unread in-app notifications.
- Open the bell to see recent notifications; select one to open the related record.
- Use Mark all read to clear the unread badge.
- Use View all notifications for the complete list.
- Notifications are also raised by scheduled compliance checks for overdue work orders and expiring certifications or documents.

## 3.6 List pages

Most modules open on a table with the same controls.

- Search box: server-side search across the main text fields of that record type.
- Filters: status, plant, type or other module-specific filters. Changing a filter resets to page 1.
- Refresh: reload the current page without losing filters.
- Record count: total matching records.
- Pagination: choose a page size and move between pages. The previous page stays visible while the next one loads.
- Row menu (three dots): lifecycle actions for that row, such as approve, assign or verify.
- Row title: select it to open the detail page.
- New button: create a record, if your role has create permission.

> **Note:** Empty tables can mean no records, a filter that matches nothing, or a plant with no data. Use Clear to remove filters before assuming data is missing.

## 3.7 Create and edit forms

- Fields marked with * are required.
- Help text under a field explains formats and allowed values.
- Dropdowns (lookup fields) load their options from the database; wait for Loading… to finish if necessary.
- Add/remove row editors are used for lists: tasks, checklists, findings, inventory lines and procurement lines. Select Add… to add a row and the bin icon to remove it.
- Role and plant access use checkbox lists instead of typing identifiers.
- Validation runs when you submit. Errors appear under the affected field or row; correct them and submit again.
- Cancel closes the dialog without saving. A record is only created after a successful submit.

## 3.8 Detail pages and actions

Selecting a table row opens its detail page. Detail pages show the record, related information and the actions your role allows.

- Edit (pencil) opens an edit form for the editable fields.
- Action buttons (for example Approve, Start work, Verify, Close) run a guarded workflow step.
- Actions may ask for a comment, note or date, or ask for confirmation before they run.
- A successful action refreshes the record and its list automatically.
- Some actions are only available in the correct state; for example, Verify & close appears only when work is pending verification.

## 3.9 Dates, numbers and statuses

- Dates are displayed in your browser locale; date/time fields accept the browser's date and time picker.
- Quantities and money are displayed with fixed decimals; enter a plain number without currency symbols.
- Status badges use colour to indicate state. Hover or read the label rather than relying on colour alone.
- Codes such as GTPP, WO-0001 and EMP-1042 are generated or entered by your team; they must be unique where the form requires it.

## 3.10 Keyboard and mobile

- Ctrl/Cmd + K opens global search from anywhere in the console.
- Tab moves between form fields; Enter submits most dialogs; Escape closes a dialog.
- On small screens, use the menu button to open the sidebar and scroll tables horizontally.
- Printing is not a built-in feature; export reports to CSV where available or use the browser print dialog.

# 4. Roles, Permissions and Plant Access

PowerPlant360 uses role-based access control. Roles bundle permissions such as work_order:create or inventory:issue, and a user can hold more than one role. A Super Administrator always has every permission.

| Role | Typical responsibilities |
| --- | --- |
| Super Administrator | Platform owner; manages plants, users, roles, settings, workflows and all operational data. |
| Plant Manager | Plant-wide operations, maintenance, inventory, procurement, safety and workforce oversight for assigned plants. |
| Operations Manager | Shifts, generation records, outages, operational events and unit status. |
| Shift Supervisor | Shift assignments, shift logs, generation entry and operational events. |
| Operator | Daily shift logs, generation entry, unit status updates and operational events. |
| Maintenance Manager | Work orders, maintenance plans, failures and inspections; assigns and approves work. |
| Maintenance Engineer | Work order execution, findings, inspections and maintenance plans. |
| Technician | Executes assigned work orders, completes tasks and records findings. |
| Inventory Manager | Warehouses, item master, stock movements, reservations, goods receipts and issues. |
| Procurement Officer | Suppliers, requisitions and purchase orders. |
| Safety Officer | Incidents, hazards, risk assessments, inspections, corrective actions and permits. |
| HR Officer | Employees, attendance, leave, training, certifications and skills. |
| Auditor | Read-only review of operational, safety, inventory and audit records. |

## 4.1 How access is enforced

- Authentication confirms who you are using a short-lived access cookie and a rotating refresh token.
- Authorization checks the exact permission required by the screen or action.
- Plant scope limits every plant-owned record to the plants in your account.
- Actions are hidden when you lack permission, but the server independently rejects unauthorised requests.
- Security-relevant changes are written to the append-only audit log.

## 4.2 Seeing your own access

Open the user menu → Profile. The page shows your identity, active sessions and password controls. The sidebar and action buttons reflect the permissions returned by the server for your account.

> **Note:** If you believe you need a permission or another plant, request it from an administrator rather than sharing another person's account.

# 5. Common Task Walkthroughs

These short walkthroughs connect the modules. Exact buttons appear only when your role allows them.

## 5.1 Create and close a work order

1. Open Maintenance → Work orders and select New Work order.
2. Choose the plant (preselected from the active plant), equipment/unit, type, priority and title.
3. Describe the work, add safety notes, task rows, and safety checklist items.
4. Select Create. The work order starts in DRAFT (unless created with Submit for approval).
5. Open the row menu → Submit for approval, then an approver uses Decision → Approve.
6. Assign the work order to a technician or engineer.
7. The assignee opens the detail page and selects Start work when work begins; use Put on hold if interrupted.
8. Select Complete work and enter completion details. A verifier then uses Verify & close.

## 5.2 Receive and issue stock

1. Open Inventory → Stock and find the item and warehouse row.
2. Row menu → Receive stock, enter the quantity and reason, then confirm.
3. The on-hand quantity increases and a RECEIPT row appears in Inventory → Transactions.
4. To consume stock, use Row menu → Issue stock with the quantity and reason.
5. Use Adjust balance for a stock-count correction and Transfer stock to move quantity between warehouses.

> **Note:** Every stock movement writes an immutable ledger row with the resulting balance. Use the ledger, not only the stock figure, when investigating a discrepancy.

## 5.3 Raise a requisition and create a purchase order

1. Open Procurement → Requisitions and select New Purchase requisition.
2. Choose the plant, department and needed-by date; add a justification.
3. Add each line with description, quantity, unit and estimated unit cost.
4. Create the requisition, then use Submit.
5. An approver uses Decision → Approve or Reject.
6. Open Procurement → Purchase orders → New Purchase order and select the approved requisition as the source.
7. Choose the supplier, dates, currency and order lines, then create and submit the order.
8. Use Decision to approve, Send to supplier when issued, and record deliveries through Goods receipts.

## 5.4 Report and close a safety incident

1. Open Safety → Incidents and select New Safety incident.
2. Record the plant/unit, incident type, severity, date/time, title and description.
3. Add immediate actions and any people involved, then create the incident.
4. Investigate and update the status to INVESTIGATING if your role allows edits.
5. Use Close incident and provide the closing findings when the investigation is complete.
6. Create linked corrective actions where follow-up work is required, then verify them when done.

## 5.5 Request, approve and close a permit to work

1. Open Safety → Permits to work and select New Permit.
2. Choose the permit type, unit, validity window, work description and safety conditions.
3. Create the permit, then submit it for approval.
4. An approver records Decision → Approve or Reject with a comment.
5. Before work starts, use Activate permit.
6. At completion, use Close permit and enter the close-out note, or Cancel permit if the work will not proceed.

## 5.6 Apply for and approve leave

1. Open Workforce → Leave requests and select New Leave request.
2. Choose the employee, leave type, start and end dates, and reason.
3. Create the request; it starts as PENDING.
4. A manager uses Decision → Approve or Reject with a comment.
5. Attendance and employment status can then be updated as needed.

## 5.7 Upload and approve a controlled document

1. Open Documents and select Upload document.
2. Enter a title, optional description, category and expiry date, and choose the file.
3. Confirm the upload. The file becomes version 1 and appears in the list.
4. Open the document to download the current file, upload a new version, link it to an entity, or review its version history.
5. If submitted for approval, an approver uses Approve or Reject on the detail page.
6. Use Archive when the document must no longer be used; archived documents cannot be edited.

> **Note:** The upload limit is 25 MB per request. Allowed file names are sanitised, and SHA-256 checksums are stored for integrity.

## 5.8 Onboard a new user

1. Open Administration → Users and select New User.
2. Enter the work email, a temporary password, first and last name, optional phone/employee number and department.
3. Choose one or more Roles from the checkbox list.
4. Choose Plant access. Super administrators can access all plants; other users need at least one plant to work with plant data.
5. Select Create. The user appears in the list and can sign in with the temporary password.
6. The user changes the password from Profile. Use Replace roles or Replace plant scope on the user detail page when access changes.
7. Use Deactivate user when the account must no longer be used.

# 6. Module Reference

The following sections describe every menu section, what it is for, how to create records and which lifecycle actions to expect.

## 6.1 Dashboard

The Dashboard is the default landing page after sign-in. It summarises the selected plant scope.

- KPI cards for plants, units, equipment, open and overdue work orders, and generation.
- Charts for equipment status and unit status.
- Recent work orders, outages and safety items depending on your permissions.
- Data refreshes when you change the active plant.

> **Note:** Dashboard numbers are scoped: All plants shows the portfolio, a single plant shows only that plant. A card you cannot see is usually protected by a permission.

## 6.2 Reports

Reports provide read-only summaries with date ranges and CSV export.

| Tab | Contents |
| --- | --- |
| Generation | Gross and net MWh by unit and period; optional unit filter. |
| Outages | Outage counts and duration grouped by type. |
| Maintenance | Work order counts and status distribution. |
| Inventory | Stock on hand with a low-stock limit filter. |
| Safety | Incident, hazard and corrective-action summaries. |
| Attendance | Attendance status counts for the period. |

1. Open Overview → Reports.
2. Choose a tab.
3. Select From and To dates (Inventory uses a low-stock limit instead).
4. Select Export CSV to download the visible data.

> **Note:** Reports require report:read. Exporting may require report:export depending on your role.

## 6.3 Assets

Assets describe what the plant owns: plants, generating units, equipment, categories and departments.

### Plants

- List of plants with code, name, type, status, capacity and location.
- Create a plant with code, name, type, status, installed capacity, location, timezone and commissioning date.
- Open a plant to edit details or archive it. Archiving hides it from normal use without deleting history.
- Super Administrators manage plants; other roles may only read them.

### Units

- Generating units inside a plant, with code, name, capacity and status.
- Create a unit from Assets → Units; the plant comes from the active plant scope.
- Unit status can also be changed through Operations → Unit status, which keeps a timeline.
- Delete a unit only when it has no operational history that must be preserved.

### Equipment

- Equipment register with code, name, category, unit/system, criticality, status and condition.
- Create equipment from Assets → Equipment and link it to a unit or plant system.
- Open a record to update condition or status, or archive equipment that is retired.
- Equipment is used by work orders, failures, inspections, permits and stock reservations.

### Equipment categories

- A shared classification tree for equipment (for example turbine, generator, pump).
- Categories keep reports and the equipment list consistent.

### Departments

- Departments group users and employees, optionally within a plant.
- Create departments with code, name, description and plant; use them when creating users and employees.

## 6.4 Operations

Operations covers the daily running of the plant: shifts, generation, outages, events and unit condition.

### Shift definitions

- Define recurring shifts with a code (for example A), name (Morning), start time, end time and active flag.
- Shift definitions are plant-scoped and used by shift assignments, shift logs and attendance.

### Shift assignments

- Assign a user to a shift definition on a date, with optional notes.
- Statuses: ASSIGNED, CONFIRMED, ABSENT, COMPLETED.
- Use the row menu → Delete assignment to remove a mistaken assignment.

### Shift logs

- Record the shift date, unit, operator, summary, handover notes and unresolved issues.
- Shift logs are the handover record between teams and can be linked to generation entries.

### Generation

- Create a generation record with unit, interval start/end, source, gross MWh, net MWh and notes.
- A unit cannot have two records for the same interval start; this prevents double entry.
- Use Row menu → Verify record to confirm a manual or imported reading. Verified records show who verified them and when.
- Generation records supply dashboard totals and the Generation report.

### Outages

- Record planned, forced or emergency outages with unit, planned/actual times and reason.
- Update status through the row menu as the outage progresses (OPEN → ONGOING → RESOLVED, or CANCELLED).
- Outages are counted in the Operations report and the dashboard.

### Operational events

- Log trips, alarms, abnormal readings and other events with severity, time, title and description.
- Use Resolve event and enter the resolved time when the event is cleared.

### Unit status

- Record a unit status change (RUNNING, STANDBY, SHUTDOWN, MAINTENANCE, FORCED_OUTAGE, PLANNED_OUTAGE) with an effective time and reason.
- The history forms a timeline used by the dashboard and reports.

## 6.5 Maintenance

Maintenance manages the full work-order lifecycle, preventive plans, equipment failures and scheduled inspections.

### Work orders

A work order is the main maintenance record. The guarded lifecycle prevents skipping approval or verification steps.

| State | Meaning / available next step |
| --- | --- |
| DRAFT | Being prepared. Submit for approval when ready. |
| PENDING_APPROVAL | Waiting for an approver. Decision → Approve or Reject. |
| APPROVED | Approved for execution. Assign to a technician or engineer. |
| REJECTED | Returned by the approver with a reason; edit and resubmit. |
| IN_PROGRESS | Work has started. Put on hold or Complete work. |
| ON_HOLD | Paused; resume work when possible. |
| PENDING_VERIFICATION | Work reported complete; waiting for Verify & close. |
| CLOSED | Verified and closed. Historical record. |
| CANCELLED | Cancelled with a reason. |
| REOPENED | A closed work order returned to active work. |

- Create fields: plant, unit/equipment, maintenance plan, type, priority, dates, estimated cost, title, description, safety notes.
- Tasks are added as rows (description + estimated hours); safety checklist items are added as a list.
- The detail page shows tasks, checklist, comments, status history and parts. Click a task to mark it complete if you have work_order:execute.
- Use Assign to choose an assignee, Start work to begin, Complete work to report completion and Verify & close to finalise.

### Maintenance plans

- Define a preventive plan for equipment with code, name, type, frequency in days, last performed and next due dates.
- Add plan tasks with descriptions and estimated hours.
- Active plans can be used as the source for new work orders; inactive plans are kept for history.

### Equipment failures

- Record a failure with equipment, linked work order, occurrence time, severity and description.
- Add the root cause and corrective action after investigation.
- Use failures to identify repeat problems and justify maintenance plans.

### Inspections

- Schedule an equipment inspection with type, date, linked work order and notes.
- Add findings as rows with description, severity and optional action required.
- Update the inspection status and notes as it progresses.

## 6.6 Inventory

Inventory tracks what the plant owns, where it is stored and every movement. Stock is versioned and every change is written to an immutable ledger.

### Warehouses

- Create warehouses inside a plant with code, name and location.
- Warehouses hold stock balances and reservations.

### Items

- The item master is global: code, name, category, unit, minimum stock, reorder level, unit cost and critical flag.
- Reorder level drives the low-stock warning on stock screens and the dashboard.

### Stock

- Each row is one item in one warehouse, with on-hand quantity, reserved quantity and last update time.
- Use the Low stock filter to show items below their reorder level.
- Row actions: Receive stock, Issue stock, Adjust balance and Transfer stock. Each action asks for quantity and reason and writes a transaction.
- Use transfers when material moves between warehouses; do not adjust one side manually.

### Transactions

- Read-only ledger of every receipt, issue, transfer, adjustment and return.
- Each row records the resulting balance and who performed the movement.
- Reconcile discrepancies by inspecting the ledger, not by editing stock directly.

### Reservations

- Reservations hold stock for a work order or a future need.
- Statuses: ACTIVE, RELEASED, CONSUMED, EXPIRED.
- Use Release reservation when the material is no longer required.

### Goods receipts

- Record an incoming delivery with warehouse, optional purchase order, notes and one or more item lines.
- Each line selects an inventory item, quantity and unit cost.
- Posting a receipt increases on-hand stock and creates RECEIPT ledger entries; linked purchase orders move toward PARTIALLY_RECEIVED or RECEIVED.

### Goods issues

- Record material issued from a warehouse with optional user, work order and notes.
- Each line selects an item and quantity.
- Posting an issue reduces on-hand stock and creates ISSUE ledger entries.

## 6.7 Procurement

Procurement covers suppliers, purchase requisitions and purchase orders through to delivery.

### Suppliers

- Maintain supplier code, name, contact details, address and status.
- Use the row menu to add contacts and ratings, which build a supplier history.
- Suppliers are referenced by purchase orders.

### Purchase requisitions

- Create a requisition with plant, department, needed-by date, justification and line items.
- Lines include description, quantity, unit and estimated unit cost.
- Submit the requisition, then an approver records Decision → Approve or Reject; use Cancel to withdraw a draft.
- Approved requisitions can be selected as the source when creating a purchase order and then show status CONVERTED.

### Purchase orders

- Create an order with supplier, plant, optional source requisition, order date, expected date, currency and lines.
- Lines include description, quantity and unit price.
- Workflow: DRAFT → submit → PENDING_APPROVAL → Decision → APPROVED → Send to supplier → deliveries update the status to PARTIALLY_RECEIVED/RECEIVED → CLOSED.
- Use Cancel to stop an order that will not proceed.

## 6.8 Safety

Safety manages incidents, hazards, risk assessments, inspections, corrective actions and permits to work.

### Incidents

- Record plant/unit, incident type, severity, occurrence time, title, description, immediate action and people involved.
- Statuses: OPEN, INVESTIGATING, CLOSED.
- Use Close incident and provide the closing findings. Link corrective actions for follow-up.

### Hazards

- Record a hazard with location, description, risk level and controls.
- Use Close hazard when the hazard is eliminated or controlled.

### Risk assessments

- Assess an activity or hazard with likelihood and severity (1–5), controls and a review date.
- The combination drives the risk level and review priority.

### Inspections

- Schedule an area inspection with plant, area, date and an inspection checklist.
- Checklist rows contain the check and a mandatory flag.
- Use Complete inspection to record findings and the checklist items verified.

### Corrective actions

- Create an action for an incident or hazard with description, owner, due date and status.
- Use Verify action when the action is complete and has been checked.

### Permits to work

- Create a permit with type (electrical, confined space, hot work, work at height, etc.), unit, validity window, description and safety conditions.
- An approver records Decision → Approve or Reject.
- Use Activate permit before work starts, Close permit with a close-out note when work ends, or Cancel permit if it will not be used.

## 6.9 Workforce

Workforce stores employee records and the training, skills, attendance and leave needed to run shifts safely.

### Employees

- Create an employee with employee number, optional linked user account, plant, department, name, designation, contact details, status, joining date and shift team.
- Use Add skill to record a skill and proficiency level (1–5).
- Use Archive employee when the person leaves; history remains available.

### Skills

- Maintain the skill catalogue (code, name, description) used by employee skills.

### Attendance

- Record attendance per employee and date with status (PRESENT, ABSENT, LATE, HALF_DAY, LEAVE, HOLIDAY), shift, check-in/out and notes.
- Attendance feeds the Attendance report.

### Leave requests

- Create a leave request with employee, type, start/end dates and reason.
- A manager records Decision → Approve or Reject with a comment.

### Training

- Record training with employee, title, provider, status, completion and expiry dates.
- Use expiry dates to plan refresher training.

### Certifications

- Record certifications with employee, name, issue/expiry dates and status.
- Expiring and expired certifications appear in compliance notifications.

## 6.10 Documents

Documents is the controlled document library: procedures, drawings, manuals and certificates with versions and approvals.

### Categories

- Build a category tree with code, name and optional parent category.
- Use categories to filter the document list and to organise controlled records.

### Uploading a document

1. Open Documents → Upload document.
2. Enter the title, optional description, category and expiry date.
3. Choose the file and select Upload. Keep files below 4.5 MB on the hosted deployment; self-hosted installations support up to 25 MB.
4. The application creates the document metadata and stores the file as version 1.
5. If submitted for approval, an approver opens the document and uses Approve or Reject.

### Document detail

- Download the current file, upload a new version, and view the full version history with file name, size and date.
- Link the document to another entity by entering the entity type and ID.
- Approve or reject a pending document; archive a document that must no longer be used.
- The document shows its code, category, status, version, MIME type, size, expiry and approval date.

## 6.11 Administration

Administration is for Super Administrators and authorised administrators. Every change here is security-sensitive and audited.

### Users

- Create users with email, temporary password, names, phone, employee number, department, status, roles and plant access.
- Roles and plant access are checkbox lists; choose at least one role.
- Use Replace roles and Replace plant scope on the detail page to change access without recreating the account.
- Use Deactivate user to prevent sign-in while keeping history.

### Roles & permissions

- Roles bundle permissions. Select a role to open its permission matrix, search permissions and tick or untick them.
- Save updates the role for every user who holds it.
- Super Administrator always keeps every permission, regardless of the matrix.

### Settings

- System settings store configuration values as JSON.
- This screen is intended for administrators who understand the setting being changed; invalid JSON is rejected.
- Changes take effect according to the setting (some are read at request time, others on the next deployment).

### Workflows

- Instances: approval workflows for work orders, documents, requisitions and permits. Open an instance to record a Decision or cancel it.
- Definitions: create a reusable approval definition with a code, name, entity type, active flag and ordered steps.
- Each step has a name, optional required permission and a final-step flag. The final step closes the workflow.

### Audit log

- Read-only history of security-relevant actions with actor, action, entity, before/after values, IP, user agent, request ID and timestamp.
- Filter by entity, action or date to investigate a change.
- Audit rows are append-only and cannot be edited or deleted, even by an administrator.

## 6.12 Profile

Open the user menu → Profile to manage your own account.

- Identity: name, email, roles and plant access.
- Active sessions: device/browser, last used time and an action to revoke a session.
- Change password: current password, new password and confirmation. The policy checklist updates as you type.
- Sign out all sessions when you want to end every session immediately.

# 7. Data Rules and Validation

The application validates input before saving. The rules below explain the most common messages.

| Data | Rule |
| --- | --- |
| Email | Must be a valid email address; stored in lowercase. |
| Password | At least 12 characters with uppercase, lowercase, number and symbol. |
| Required fields | Marked with *. The record cannot be saved until they are filled. |
| Codes | Unique where the module requires it (plant, unit, item, employee number, etc.). |
| Dates and times | Use the picker; end dates should not precede start dates where the module enforces it. |
| Quantities and money | Enter numbers only; decimals are accepted for quantities, costs and MWh. |
| Status | Use the provided status dropdown; lifecycle actions move a record between allowed states. |
| Drop-down lookups | The referenced record must exist and be visible in your plant scope. |
| List rows | Add at least one row where the form requires it (for example goods receipt lines or requisition lines). |
| Files | Documents require a title and a file. The hosted deployment accepts up to 4.5 MB per request; self-hosted installations support 25 MB. |

> **Note:** If a save fails, read the message under the field. Messages are specific: they tell you whether a value is missing, invalid, duplicated or not allowed for your plant.

# 8. Notifications, Search and History

## 8.1 What generates notifications

- Workflow and approval events (work orders, requisitions, purchase orders, documents, permits).
- Assignments and status changes that concern you.
- Compliance scans for overdue work orders and expiring certifications or documents.
- System messages created by administrators or background jobs.

## 8.2 Finding records

1. Use the module's search box for records of that type.
2. Use filters to narrow by status, plant, severity, type or date.
3. Use Ctrl/Cmd + K for a permission-aware search across modules.
4. Open a record from a notification or a dashboard link when the item is already identified.

## 8.3 History and audit

- Detail pages show the current state and, where relevant, related history tabs.
- Work orders keep task, checklist, comment, status-history and parts tabs.
- The Audit log records security-relevant changes with before/after values.
- Stock transactions form a permanent ledger of every movement.

# 9. Troubleshooting

| Symptom | Likely cause | What to do |
| --- | --- | --- |
| A menu section is missing | Your role lacks the read permission. | Ask an administrator to review your roles. |
| A list is empty | Wrong plant, active filter, or no data. | Switch plant, clear filters, then refresh. |
| An action button is missing | The record is in another state or you lack the action permission. | Check the status and ask for the permission if needed. |
| 403 Forbidden | You are signed in but not allowed to perform the action. | Use an account with the correct role or ask an administrator. |
| 401 / sent back to login | The session expired or was revoked. | Sign in again. If it repeats, check Profile → Active sessions. |
| 429 Too many requests | The login/rate limiter is protecting the API. | Wait for the retry period, then try again. Administrators can adjust development limits. |
| File upload fails | File is too large, storage is not configured, or your role lacks document permission. | Use a file under 4.5 MB on Vercel. If the message says storage is not configured, an administrator must connect a private Blob store. |
| “Document content not found” when downloading | The file was stored on local serverless disk in an earlier deployment and no longer exists. | Configure Vercel Blob storage and upload the document again. |
| Validation error on save | A required or invalid value is present. | Read the message under the highlighted field and correct it. |
| “Equipment does not belong to the specified plant” | The equipment belongs to a different plant than the plant selected in the form. | Select the correct plant first; the equipment list filters to that plant and dependent unit/equipment fields reset when the plant changes. |
| A lookup has no options | No matching records exist, or they are outside your plant scope. | Create the referenced record first or ask for plant access. |
| The screen feels slow | Network latency or a large list. | Refresh once, use filters and a smaller page size; report persistent slowness with the time and screen. |
| A report is empty | Date range, plant scope or permissions. | Widen the date range, switch to All plants if allowed, or check report:read. |
| The backend URL shows “page unavailable” | The API project has no home page; it only serves API routes. | Use /api/v1/health/live or /docs; open the frontend URL for the application. |

## 9.1 If something is still wrong

Report the problem with: the screen name, the record code or ID, the exact message, the time it happened, and your active plant. This lets an administrator find the request in the logs using its request ID.

# 10. Security Best Practices

- Never share your account or password; permissions and audit entries are tied to the account.
- Use a unique password and a password manager where possible.
- Sign out on shared computers; use Profile → Sign out all sessions if you forget.
- Do not send passwords, tokens or database credentials in chat or email.
- Upload only approved documents; controlled documents should go through the approval workflow.
- Keep your plant scope minimal: request access only to the plants you work with.
- Report unexpected permission changes, missing audit records or suspicious sessions to an administrator.

> **Note:** The application stores the access token in an HttpOnly cookie. JavaScript cannot read it, and the UI never stores tokens in local storage.

# 11. Frequently Asked Questions

## Can I create my own account?

No. Accounts are provisioned by an administrator to keep role and plant access controlled. Social sign-in also requires an existing account.

## Why can I see one plant but not another?

Your account has plant access for specific plants. The plant switcher lists only those plants. Super Administrators can see all plants.

## Can I delete a work order or an audit row?

No. Operational records use statuses and cancellation instead of deletion where history matters, and the audit log is append-only at the database level.

## How do I correct a stock count?

Use Stock → Adjust balance with a reason. This writes an ADJUSTMENT ledger row; never edit the quantity directly.

## Why does an approved document still need a new version?

Uploading a new file creates a new version. If the document requires approval again, submit the new version and let an approver review it.

## Where can I download data?

Reports have an Export CSV action. Documents can be downloaded from the list or the document detail page.

## Can I use the application on a phone?

Yes. The layout is responsive and the sidebar becomes a drawer. Complex tables are easier on a desktop or tablet.

## What happens when my session expires?

The console refreshes the session automatically once. If the refresh token is also expired or revoked, you are returned to the login page.

# Appendix A — Status Reference

| Module | Statuses |
| --- | --- |
| Work order | DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, IN_PROGRESS, ON_HOLD, PENDING_VERIFICATION, CLOSED, CANCELLED, REOPENED |
| Requisition | DRAFT, SUBMITTED, APPROVED, REJECTED, CONVERTED, CANCELLED |
| Purchase order | DRAFT, PENDING_APPROVAL, APPROVED, SENT, PARTIALLY_RECEIVED, RECEIVED, CANCELLED, CLOSED |
| Permit to work | DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, ACTIVE, CLOSED, EXPIRED, CANCELLED |
| Document | DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, ARCHIVED, EXPIRED |
| Leave request | PENDING, APPROVED, REJECTED, CANCELLED |
| Attendance | PRESENT, ABSENT, LATE, HALF_DAY, LEAVE, HOLIDAY |
| Training | PLANNED, IN_PROGRESS, COMPLETED, EXPIRED, CANCELLED |
| Certification | VALID, EXPIRING_SOON, EXPIRED, REVOKED |
| Incident | OPEN, INVESTIGATING, CLOSED |
| Corrective action | OPEN, IN_PROGRESS, COMPLETED, VERIFIED, CANCELLED |
| Outage | OPEN, ONGOING, RESOLVED, CANCELLED |
| Reservation | ACTIVE, RELEASED, CONSUMED, EXPIRED |
| Shift assignment | ASSIGNED, CONFIRMED, ABSENT, COMPLETED |
| Workflow instance | PENDING, IN_PROGRESS, APPROVED, REJECTED, CANCELLED, EXPIRED |

# Appendix B — Glossary

| Term | Meaning |
| --- | --- |
| Plant scope | The set of plants an account may read or change. |
| Role | A named bundle of permissions assigned to a user. |
| Permission | A resource:action right such as work_order:create. |
| Active plant | The plant selected in the top bar; it filters most screens. |
| Work order | A maintenance job with approval, execution and verification stages. |
| Task | A checklist item inside a work order or maintenance plan. |
| Ledger | The immutable list of stock transactions with resulting balances. |
| Reservation | Stock held for a future need or work order. |
| Permit to work | A safety authorisation required before certain work starts. |
| Corrective action | Follow-up work created from an incident, hazard or inspection. |
| Controlled document | A document with versions, approval and expiry control. |
| Append-only | Records that can be added but never edited or deleted. |
| CSV | Comma-separated values file, usable in Excel. |
| Session | A signed-in device/browser; it can be revoked from Profile. |

# Appendix C — Quick Reference

## Daily start

1. Sign in and confirm the active plant.
2. Check the Dashboard and notifications.
3. Open your role's main queue: work orders, stock, requisitions, permits, leave or documents.
4. Clear or update anything that is overdue.

## Daily end / shift handover

1. Update shift logs, generation records and unit status.
2. Record outages and operational events.
3. Resolve or hand over open safety items.
4. Leave notes in the shift log for the next team.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl + K / Cmd + K | Open global search |
| Tab / Shift + Tab | Move between fields |
| Enter | Submit a form or confirm a prompt |
| Escape | Close a dialog or the search palette |

> **Note:** For deployment, configuration or administrator setup, see the project README and the deployment runbook.

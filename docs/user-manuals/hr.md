# HR User Guide

**Status:** Draft; verify workflows and add snapshots before wider distribution  
**For:** HR, human-resources, and HR-manager roles  
**Reviewed:** 2026-12-08

## What this guide covers

The HR workspace brings together employee records, leave and roster activity,
recruitment, staff development, benefits, and compliance. The exact menu items
and actions depend on your account's permissions and the organisation's
configuration.

## Find HR

1. Sign in with an HR account.
2. If your account has multiple roles, choose the HR role using the role
   selector in the application header.
3. Open the main menu and select **HR**.
4. Choose a page such as **Dashboard**, **Employees**, **Roster**, **Careers**,
   or **Training**.

While HR is selected, access is limited to the HR role's permissions. Use the
header selector to switch to another assigned role; switching takes effect for
the current session and is remembered for future sessions.

The HR navigation also includes **Downs**, **Recruitment**, **Compensation**,
**Checklists**, **Safety**, **Archived**, **Policies**, **Disciplinary**,
**Benefits**, **Medical**, **Pensions**, and **Settings**. Some roles also see
**Documents**, **Budget Requests**, or **My Requisitions**.

## Common tasks

### Find an employee

1. Select **Employees**.
2. Use the page's available search or filters to locate the employee.
3. Open the matching record to review the details available to your role.

Confirm the employee identity before editing or recording a personnel decision.

### Review leave and roster activity

1. Select **Roster**.
2. Review the leave or roster information shown for the relevant employee and
   dates.
3. Use the available request or review controls for your assigned
   responsibilities.
4. Confirm the resulting status in the page before advising the employee.

Approval labels and options can vary with permissions. Do not treat a submitted
request as approved until the application shows its final status.

### Manage recruitment

1. Select **Careers** to review job postings.
2. Select **Recruitment** to work with applicants and related hiring activity.
3. Open the relevant record and follow the available status or interview
   controls.
4. Confirm the updated status on the record.

### Review training and compliance

1. Select **Training** for staff development records.
2. Select **Policies**, **Safety**, **Checklists**, or **Disciplinary** for the
   relevant compliance work.
3. Check the employee and record before saving an update.

### Manage salary bands and compensation requests

1. Select **Compensation** and review the listed salary bands.
2. Create or edit bands in MWK, entering minimum, midpoint, and maximum values
   in ascending order. The system assigns each new band a unique code.
3. To request a compensation change, select the guard and change type. Choose
   an active MWK band for a band change, or enter an MWK amount for an
   adjustment.
4. Review the effective date and reason before submitting. Requests remain
   pending until an authorised approver decides them. Approval records the
   decision; it does not automatically change the employee's payroll salary.
5. After approval, open **Manage employee salaries**, find the guard, and
   manually set their individual monthly salary to an amount within the
   approved band's range. The change applies to future payroll runs only.

Existing bands and requests recorded in another currency remain visible for
historical reference. They are not converted automatically and foreign-currency
bands cannot be edited or selected for new requests. Use verified converted
amounts when creating a replacement MWK band.

### Manage benefits for Officers & Managers

1. Select **Benefits** and choose **New Benefit** to add a catalog item. The
   system assigns its unique code automatically.
2. Select **Enroll** on an active benefit and choose an active account from
   the **Officer or Manager** list. Enter an optional amount/value in MWK for
   that employee; leave it blank for a non-monetary benefit.
3. Only accounts shown in **Employees → Officers & Managers** are eligible.
   Guard roster employees and field leadership accounts are excluded for now.
   Existing guard benefit enrollments remain in the enrollment history.
4. Review the enrollment register to see the employee, benefit, amount/value,
   dates, and status. Select **Edit amount** to update an active Officer or
   Manager enrollment, or **Cancel** to end it. **Export CSV** includes the
   recorded amount.

Enrollment amounts are HR tracking values only. They are not automatically
added to payroll or used to calculate PAYE.

### Reset salary amounts to current pay-group defaults

1. Select **Compensation**, then **Manage employee salaries**.
2. Open the **Guards** or **Staff** mode whose salary overrides need resetting.
3. Select **Reset salary amounts** and confirm the scope. It clears positive
   individual salary overrides for that mode, including inactive payees, so
   their current pay-group defaults are used.
4. Review the salary list and confirm the pay-group assignments and defaults.

The reset does not change pay-group assignments or previously generated
payroll runs. It requires HR salary-management access.

### Assign people to payroll groups

HR configures weekly off days under **Compensation → Pay groups and position
hierarchy**. An explicit setting overrides the role-based workday default for
newly generated entries, using an annual-average monthly basis (one off day per
week gives 26 workdays/month; two gives 22). Leaving it unset preserves the
existing role rules. Guard workday counts continue to come from attendance.
Existing entries are not recalculated automatically; regenerating a draft run
uses the current setting.

1. On **Manage employee salaries**, choose **Guards** or **Staff**.
2. Use **Filter by payroll group** or search to find the people to move.
3. Change one person using the **Payroll group** selector on their row and
   select **Save**, or select multiple people and use **Move selected payees
   to** followed by **Update group membership**.
4. Assigning a person to a new group removes them from their previous group.
   Existing salary overrides are preserved; payees without profiles use the
   new group default. Existing payroll runs do not change.
5. Clear **Include in payroll** on a row and save to keep that person out of
   future payroll runs. Re-select it and save to include them again. Group
   assignments and payroll inclusion are managed by HR; Finance creates runs
   for the HR-defined group roster.

The individual group selector, payroll inclusion toggle, and bulk membership actions require HR
salary-management access.

## Screenshots to capture

Snapshots are not yet included. Capture and review these screens using synthetic
records before marking this guide reviewed:

| Planned image | Screen/task | Capture role |
|---|---|---|
| `images/hr/dashboard.png` | HR dashboard and navigation | HR |
| `images/hr/employees-list.png` | Employee search/list | HR |
| `images/hr/roster.png` | Leave or roster review | HR |
| `images/hr/recruitment.png` | Recruitment overview | HR |

## If a page or action is missing

Your account may not have the required permission, or the feature may not be
enabled for your organisation. Ask an administrator to review access. Do not
borrow another user's login.

## Important

HR records can contain sensitive personal information. Open only records needed
for your work, verify the employee before making changes, and follow your
organisation's approval and confidentiality procedures.

# Finance User Guide

**Status:** Pilot complete; reviewed against the local app with synthetic data  
**For:** Finance officer, accountant, finance, accounting, and finance-manager
roles  
**Reviewed:** 2026-12-09  
**Example data:** Synthetic local demo data

## What this guide covers

Use the Finance workspace to review the financial position, locate invoices,
track expenses and requisitions, review payroll, and check budgets. Your exact
menu items and actions depend on your assigned role and permissions.

See the [Finance screenshot catalog](finance-screenshots.md) for full-width
screenshots of all 17 Finance navigation pages.

## Open Finance

1. Sign in with your own authorised account.
2. Open the main navigation and select **Dashboard** under the **Finance**
   section.
3. Use the Finance section for **Invoices**, **Expenses**, **Payroll**,
   **Analytics**, **Reports**, **Petty Cash**, and **Settings**.
4. The **Management** section contains **Requisitions**, **Budgets**,
   **Budget Requests**, and **Loyalty**. Finance roles may also see **Attendance**,
   **Guards**, **Client Payments**, and **Reconciliation**.

If a page is missing, ask an administrator to confirm your role, permissions,
and enabled modules. Do not use another person's account.

## Check the Finance dashboard

The dashboard summarises cashflow, paid revenue, approved and pending expenses,
overdue invoices, and unpaid invoices. It also links to supporting reports and
other finance pages.

1. Open **Dashboard** in the Finance section.
2. Use the summary cards to spot an item that needs attention.
3. Open the relevant invoice, expense, or report to verify the underlying
   records before acting.

![Finance dashboard with synthetic demo data](images/finance/01-dashboard.png)

*Figure 1. Finance dashboard. Values are synthetic and for illustration only.*

## Find and review an invoice

1. Select **Invoices**.
2. Choose a status tab, or set **Status**, **Start Date**, and **End Date**
   under **Filters**.
3. Select **Apply Filters**. Use **Clear Filters** to remove the filters.
4. Find the invoice and select **View** to inspect its details and status.
5. To download the rows on the current page, select **Export CSV**. If the list
   has multiple pages, change pages and export each page separately.

Use **+ New invoice** only when you are authorised to create an invoice. Draft
invoices can be edited; other actions depend on the invoice status and your
permissions. The button opens the invoice form in a wide dialog. The Finance
dashboard's **New Invoice** shortcut opens the same dialog from the invoice
list.

New invoices calculate VAT on the server. Each line can be **Standard-rated**,
**Zero-rated**, or **Exempt**; the standard rate is preselected and comes from
**Finance → Settings → Default standard VAT rate** (17.5% unless configured
otherwise). The [MRA public notice](https://www.mra.mw/admin/storage/download_files/1767182853_NEW%20TAX%20MEASURES.pdf)
announces the increase from 16.5% to 17.5%. For each standard-rated line,
select **Price includes VAT** when the entered unit price is VAT-inclusive;
otherwise VAT is added to the entered price. Zero-rated and exempt lines do
not use the inclusive-price option. Discounts are allocated proportionally
across VAT-exclusive line amounts before VAT is calculated. Check each line's
VAT treatment and the calculated invoice total before saving. Older invoices
are not automatically recalculated.

![Invoice list with status and date filters](images/finance/03-invoices.png)

*Figure 2. Full-width invoice list and filters.*

## Review expenses and requisitions

The Finance menu item is labelled **Expenses**, but the page heading is
**Requisitions**. It shows expense and requisition totals, status, and filters.

1. Select **Expenses**.
2. Set any needed **Category**, **Status**, or **Payment Method** filters. To
   filter by date, enter both **Start Date** and **End Date**.
3. Select **Apply Filters**.
4. Select **View** on a row to check its amount, category, date, submitter, and
   status.
5. Use **New requisition** only if you are authorised to submit one.

An item can remain **Pending** while it goes through approval. Approval is
role-controlled and may have multiple stages. Only use an approval action when
it is visible to your account and your role is authorised for that stage.

![Expense and requisition review list](images/finance/04-expenses.png)

*Figure 3. Expenses opens the Requisitions page; review the status before
following up.*

## Review a payroll run

1. Select **Payroll**.
2. Choose **Guards payroll** or **Staff payroll**.
3. Find the run using **Search payroll runs**, **Status**, or **Payable group**,
   then select **Apply**.
4. Select **View run** to review its period, status, totals, and payees.
5. Use **Search payees** or **Payee type** on the run detail page if needed.

When creating a run, the selected payroll group is preselected in the payee
list. Search the list and manually add or remove eligible people before
creating the run; people from other payroll groups can be included when needed.
Staff runs are grouped by department, which HR can set on the staff payroll
salary assignments page. Guard runs remain grouped by zone and client site.
Employee numbers are omitted from payroll registers.

Payroll uses a 26-working-day monthly basis for Guards and the listed officer,
supervisory, control-room, driver, and front-office roles. Other Staff use a
22-working-day basis. Partial staff periods are prorated from the applicable
monthly count. Day pay rounds to cents, rather than thousands, so a complete
monthly salary is not reduced or increased by rounding.

New payroll calculations include Malawi monthly PAYE, shown separately for each
payee and included in deductions and net pay. PAYE is calculated from gross
monthly pay using the current configured-in-code MRA bands. Existing payroll
runs are not recalculated automatically. The MRA calculator does not label the
bands with an effective tax year, so confirm the applicable MRA schedule and
your organisation's monthly payroll period before finalising a run.

For a new payroll run, Finance prepares and checks the entries. Regenerating
replaces entries and removes manual adjustments. When the run is ready, a
Finance Officer signs it and sends it to the **Payroll Approvals** queue.
HR verifies the run and either signs it on to Admin or returns it to Finance
with a reason. An Admin (not a Super Admin) performs the final review. Admin
approval processes and locks the run; returned runs go back to Finance for
correction and a new sign-off cycle. The approval history records each
sign-off, return reason, actor, role, and time.

After final approval, the payroll is marked paid by HR or Finance once the
manual payment has been made. No outbound payroll gateway is currently
configured. Payslips with a valid employee email are queued for email after
Admin approval. Authorised HR, Finance, and Admin users can download an
individual payslip or a combined PDF for printing. Runs created before the
approval workflow retain their existing legacy processing behavior.

HR can enter a salary in **Gross** or **Net after PAYE** mode on the payroll
salary assignments page. Net mode calculates the gross monthly salary needed
to leave the requested amount after PAYE, then saves that gross amount to the
profile. The gross-up includes PAYE only; advances, absence deductions, and
other deductions are applied separately and can reduce final take-home pay
below the requested net amount. This changes future payroll calculations only.

![Payroll runs with synthetic demo data](images/finance/05-payroll.png)

*Figure 4. Payroll runs are separated into Guards and Staff views.*

## Check budgets and budget requests

**Budgets** and **Budget Requests** are separate pages.

1. Select **Budgets** to review approved allocations and spending.
2. Filter by fiscal year or status, then select **Apply**.
3. Select **Budget Requests** to review request status and Finance tracking.
   This is a read-only view for Finance roles; approval is handled by
   administrators.
4. Open a request to check its details before reporting its status.

Finance users do not create or approve budget requests from this view. A budget
request is not the same as an approved budget allocation.

![Budget list with synthetic demo data](images/finance/13-budgets.png)

*Figure 5. Budget totals and status apply to the selected fiscal year.*

![Finance read-only budget requests view](images/finance/14-budget-requests.png)

*Figure 6. Finance can review budget-request status but cannot approve requests.*

## Other Finance pages

- **Analytics** and **Reports** provide summaries and reporting tools.
- **Petty Cash** is for petty-cash records and their review.
- **Requisitions** opens a read-only list of submitted requisitions. This is
  separate from **Expenses**, whose page heading is **Requisitions** but which
  lists expenses and requisition totals.
- **Client Payments** and **Reconciliation** are permission-sensitive payment
  tools. Verify a transaction against its source before changing its status.
- **Settings** contains Finance configuration and should be changed only by
  authorised staff.

## If something does not look right

- **No results:** Clear filters and confirm the date range and status.
- **Missing page or action:** Ask an administrator to confirm your access.
- **Unexpected amount or status:** Open the source record and follow the
  organisation's reconciliation or escalation process.
- **Payroll values need correction:** Follow the approved review process; do not
  regenerate a run until you understand the effect on manual adjustments.

## Important

Verify amounts, recipients, dates, and statuses against the underlying record
before approving, paying, or finalising anything. Dashboard and report figures
are summaries. Do not include real personal, client, payroll, or payment
information in screenshots.

## Snapshot record

The [Finance screenshot catalog](finance-screenshots.md) records all 17
navigation-page screenshots, their routes, and filenames.

Screenshots were captured on 2026-12-09 from the local test application. Amounts,
names, and records are examples only and may change when demo data is reseeded.

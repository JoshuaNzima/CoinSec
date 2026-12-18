# CoinSec User Manuals

Short, task-focused guides for people using CoinSec. They are not a replacement
for role permissions, formal procedures, or in-app guidance.

## Pilot guides

| Area | Guide | Status |
|---|---|---|
| Human Resources | [HR user guide](hr.md) | Draft; snapshots pending |
| Finance | [Finance user guide](finance.md) | Pilot complete; 17 full-width desktop screenshots (1440 px) |
| Control Room | [Control Room user guide](control-room.md) | Draft; snapshots pending |
| Administration | [Admin user guide](admin.md) | Draft; snapshots pending |
| Super Admin roles | [Role and permission administration](super-admin-roles.md) | Draft; representative review pending |
| AI Assistant | [AI Assistant user guide](ai-assistant.md) | Draft |

Use the [manual template](template.md) for additional areas.

## Scope and source of truth

Navigation labels and role visibility follow the current role-based navigation
configuration in `resources/js/config/navigation/`. Available actions and
records can still vary by assigned permissions, enabled modules, and
organisation settings. If a guide and the running application disagree, follow
the application and report the discrepancy so this guide can be updated.

These guides are a pilot, not a complete list of all usable CoinSec
modules. Add guides for other role areas after confirming the screens and
workflows with their intended users.

## Snapshots and version control

Store reviewed screenshots beside the guides in `docs/user-manuals/images/`,
using descriptive names such as `hr/employees-list.png` and
`finance/invoice-list.png`. Keep screenshots in Git with the guide changes so a
review can see which visuals changed together.

Before adding a screenshot:

- Capture only a local or approved test environment using synthetic records.
- Remove or obscure personal, client, payment, location, and other confidential
  information. Never commit production screenshots, credentials, or tokens.
- Capture only the relevant screen at a readable size; do not include unrelated
  browser tabs or personal desktop content.
- Add alt text and a short caption explaining what the user should notice.
- Review the image at normal document size and check that all visible text is
  still legible.
- Update the guide's review date and screenshot list when the interface changes.

Snapshots are visual aids, not proof of permissions or business rules. Recheck
those rules in the running application before publishing a workflow.

## Updating a guide

1. Confirm the change in a non-production environment with a representative
   role and synthetic data.
2. Update the task steps and expected result in the relevant guide.
3. Replace only the snapshots affected by the change and remove obsolete
   images.
4. Record the review date and role used for verification.
5. Ask a representative user to follow the steps and confirm they are clear.

This folder is version-controlled with the application. Review guide and image
changes in the same pull request as a related interface or workflow change
where practical.

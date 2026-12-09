# ControlRoom2 - Security Management System

## User Manuals

Browse the version-controlled [CoinSec user manuals](docs/user-manuals/README.md)
for the HR, Finance, Control Room, and Admin pilot guides.

## Local demo data

After running migrations in a local or testing environment, run:

```bash
php artisan db:seed
```

The demo seeders run only when `APP_ENV` is `local` or `testing`. They provide
fictional Malawi-based clients, site locations, guards, attendance, patrols,
incidents, cameras, equipment, visitors, support tickets, HR records, invoices,
budgets, payroll, gateway reconciliation cases, asset handovers, training,
marketing campaigns and leads, K9 deployments, loyalty activity, vehicles, and
client-portal activity. Names and transactions are synthetic; seeded
client/guard contact emails use reserved `example.com` domains and their phone
numbers are non-routable placeholders.

The seeders are designed to be repeatable and to update their own demo records.
For a completely clean local database, `php artisan migrate:fresh --seed`
recreates the schema and data, but **deletes all existing database records**.

## Permissions System

### Guard Management
- `view-guards`: View list of guards and their details
- `create-guards`: Create new guard profiles
- `edit-guards`: Edit existing guard information
- `delete-guards`: Remove guards from the system
- `assign-supervisor`: Assign or change guard supervisors
- `view-guard-documents`: Access guard documentation
- `manage-guard-documents`: Upload and manage guard documents

### Client Management
- `view-clients`: View client information
- `create-clients`: Add new clients
- `edit-clients`: Modify client details
- `delete-clients`: Remove clients from system
- `view-client-payments`: View client payment history
- `manage-client-payments`: Process and manage client payments
- `view-client-sites`: View client site information
- `manage-client-sites`: Add/edit client site details

### Camera System
- `view-cameras`: View camera feeds and status
- `manage-cameras`: Configure camera settings
- `view-recordings`: Access camera recordings
- `manage-recordings`: Download/delete camera recordings
- `view-alerts`: View camera alerts
- `manage-alerts`: Configure and respond to camera alerts

### Incident Management
- `view-incidents`: View incident reports
- `create-incidents`: Create new incident reports
- `edit-incidents`: Update incident information
- `delete-incidents`: Remove incident reports
- `comment-on-incidents`: Add comments to incidents
- `view-incident-comments`: View incident comments

### Ticket System
- `view-tickets`: View support tickets
- `create-tickets`: Create new support tickets
- `edit-tickets`: Update ticket information
- `delete-tickets`: Remove tickets
- `comment-on-tickets`: Add comments to tickets
- `view-ticket-comments`: View ticket comments

### Zone Management
- `view-zones`: View security zones
- `create-zones`: Create new security zones
- `edit-zones`: Modify zone details
- `delete-zones`: Remove zones
- `assign-zone-commander`: Assign zone commanders

### User Management
- `view-users`: View system users
- `create-users`: Create new user accounts
- `edit-users`: Modify user information
- `delete-users`: Remove user accounts
- `manage-roles`: Assign and manage user roles

### Module Management
- `view-modules`: View system modules
- `manage-modules`: Enable/disable system modules

### Communication
- `view-messages`: View system messages
- `send-messages`: Send messages to users
- `view-conversations`: Access message history
- `emergency-alert`: Send emergency alerts

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

You may also try the [Laravel Bootcamp](https://bootcamp.laravel.com), where you will be guided through building a modern Laravel application from scratch.

If you don't feel like reading, [Laracasts](https://laracasts.com) can help. Laracasts contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

## Laravel Sponsors

We would like to extend our thanks to the following sponsors for funding Laravel development. If you are interested in becoming a sponsor, please visit the [Laravel Partners program](https://partners.laravel.com).

### Premium Partners

- **[Vehikl](https://vehikl.com)**
- **[Tighten Co.](https://tighten.co)**
- **[Kirschbaum Development Group](https://kirschbaumdevelopment.com)**
- **[64 Robots](https://64robots.com)**
- **[Curotec](https://www.curotec.com/services/technologies/laravel)**
- **[DevSquad](https://devsquad.com/hire-laravel-developers)**
- **[Redberry](https://redberry.international/laravel-development)**
- **[Active Logic](https://activelogic.com)**

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).

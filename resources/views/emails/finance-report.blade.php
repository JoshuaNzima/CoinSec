<x-mail::message>
# Finance Report

Period: **{{ $dateFrom }} → {{ $dateTo }}**

## Summary

| | Amount |
| --- | --- |
| **Total Revenue** | MWK {{ number_format($report['summary']['total_revenue'] ?? 0, 2) }} |
| **Total Expenses** | MWK {{ number_format($report['summary']['total_expenses'] ?? 0, 2) }} |
| **Net Result** | MWK {{ number_format($report['summary']['net'] ?? 0, 2) }} |

The full month-by-month breakdown, budget utilisation and invoice aging
tables are attached as a PDF.

<x-mail::button :url="route('finance.reports')">
Open Reports
</x-mail::button>

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>

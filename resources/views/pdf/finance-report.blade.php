<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Finance Report {{ $dateFrom }} to {{ $dateTo }}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'DejaVu Sans', Arial, Helvetica, sans-serif;
      font-size: 10pt;
      color: #111;
      line-height: 1.4;
    }
    .container { padding: 24px 28px; }
    .header { border-bottom: 2px solid #DC2626; padding-bottom: 10px; margin-bottom: 16px; }
    .company-name { color: #DC2626; font-size: 18pt; font-weight: bold; }
    .report-title { font-size: 13pt; font-weight: bold; margin-top: 6px; }
    .period { color: #555; font-size: 10pt; margin-top: 2px; }
    h2 { font-size: 11pt; margin: 18px 0 8px; color: #111; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 6px 8px; font-size: 9.5pt; text-align: left; }
    thead th { background: #F3F4F6; border-bottom: 1px solid #D1D5DB; font-weight: bold; }
    tbody tr td { border-bottom: 1px solid #E5E7EB; }
    .text-right { text-align: right; }
    .summary-table td { border: 1px solid #D1D5DB; }
    .summary-label { background: #F9FAFB; font-weight: bold; width: 60%; }
    .net-positive { color: #047857; font-weight: bold; }
    .net-negative { color: #B91C1C; font-weight: bold; }
    .footer { margin-top: 24px; text-align: center; color: #888; font-size: 8.5pt; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="company-name">{{ $appName ?? 'Coin Security Services' }}</div>
      <div class="report-title">Finance Report</div>
      <div class="period">Period: {{ $dateFrom }} → {{ $dateTo }}</div>
    </div>

    @php
      $summary = $summary ?? [];
      $monthly = $monthlyData ?? [];
      $budgets = $budgetUtilization ?? [];
      $aging = $agingReport ?? [];
      $net = (float) ($summary['net'] ?? 0);
    @endphp

    <h2>Summary</h2>
    <table class="summary-table">
      <tbody>
        <tr>
          <td class="summary-label">Total Revenue</td>
          <td class="text-right">MWK {{ number_format((float) ($summary['total_revenue'] ?? 0), 2) }}</td>
        </tr>
        <tr>
          <td class="summary-label">Total Expenses</td>
          <td class="text-right">MWK {{ number_format((float) ($summary['total_expenses'] ?? 0), 2) }}</td>
        </tr>
        <tr>
          <td class="summary-label">Net Result</td>
          <td class="text-right {{ $net >= 0 ? 'net-positive' : 'net-negative' }}">
            MWK {{ number_format($net, 2) }}
          </td>
        </tr>
      </tbody>
    </table>

    @if(count($monthly) > 0)
      <h2>Monthly Revenue vs Expenses</h2>
      <table>
        <thead>
          <tr>
            <th>Month</th>
            <th class="text-right">Revenue</th>
            <th class="text-right">Expenses</th>
            <th class="text-right">Net</th>
            <th class="text-right">Invoices</th>
          </tr>
        </thead>
        <tbody>
          @foreach($monthly as $row)
            <tr>
              <td>{{ $row['month'] }}</td>
              <td class="text-right">{{ number_format((float) ($row['revenue'] ?? 0), 2) }}</td>
              <td class="text-right">{{ number_format((float) ($row['expenses'] ?? 0), 2) }}</td>
              <td class="text-right">{{ number_format((float) ($row['net'] ?? 0), 2) }}</td>
              <td class="text-right">{{ (int) ($row['invoices_count'] ?? 0) }}</td>
            </tr>
          @endforeach
        </tbody>
      </table>
    @endif

    @if(count($budgets) > 0)
      <h2>Budget Utilisation</h2>
      <table>
        <thead>
          <tr>
            <th>Budget</th>
            <th>Category</th>
            <th class="text-right">Budgeted</th>
            <th class="text-right">Spent</th>
            <th class="text-right">Committed</th>
            <th class="text-right">Remaining</th>
            <th class="text-right">% Used</th>
          </tr>
        </thead>
        <tbody>
          @foreach($budgets as $budget)
            <tr>
              <td>{{ $budget['budget_name'] ?? '' }}</td>
              <td>{{ $budget['category'] ?? '' }}</td>
              <td class="text-right">{{ number_format((float) ($budget['budgeted'] ?? 0), 2) }}</td>
              <td class="text-right">{{ number_format((float) ($budget['spent'] ?? 0), 2) }}</td>
              <td class="text-right">{{ number_format((float) ($budget['committed'] ?? 0), 2) }}</td>
              <td class="text-right">{{ number_format((float) ($budget['remaining'] ?? 0), 2) }}</td>
              <td class="text-right">{{ number_format((float) ($budget['percentage'] ?? 0), 1) }}%</td>
            </tr>
          @endforeach
        </tbody>
      </table>
    @endif

    @if(count($aging) > 0)
      <h2>Invoice Aging</h2>
      <table>
        <thead>
          <tr>
            <th>Bucket</th>
            <th class="text-right">Amount</th>
            <th class="text-right">Invoices</th>
          </tr>
        </thead>
        <tbody>
          @foreach($aging as $bucket)
            <tr>
              <td>{{ $bucket['bucket'] ?? '' }}</td>
              <td class="text-right">{{ number_format((float) ($bucket['amount'] ?? 0), 2) }}</td>
              <td class="text-right">{{ (int) ($bucket['invoices_count'] ?? 0) }}</td>
            </tr>
          @endforeach
        </tbody>
      </table>
    @endif

    <div class="footer">
      Generated {{ now()->format('F d, Y H:i') }} — {{ $appName ?? 'Coin Security Services' }}
    </div>
  </div>
</body>
</html>

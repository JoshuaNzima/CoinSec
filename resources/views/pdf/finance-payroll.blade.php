<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Payroll {{ $run->period_start->format('F Y') }}</title>
    <style>
        @page { margin: 24px; }
        body { color: #1f2937; font-family: DejaVu Sans, sans-serif; font-size: 9px; }
        h1 { font-size: 20px; margin: 0 0 5px; }
        .meta { color: #4b5563; margin-bottom: 16px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #d1d5db; padding: 6px; }
        th { background: #f3f4f6; text-align: left; }
        .number { text-align: right; white-space: nowrap; }
        .deductions { text-align: right; width: 22%; }
        tfoot th { background: #e5e7eb; }
        .deduction-breakdown { line-height: 1.5; white-space: normal; }
        .signature { margin-top: 30px; page-break-inside: avoid; }
        .signature-line { display: inline-block; width: 220px; border-bottom: 1px solid #4b5563; height: 18px; vertical-align: bottom; }
        .date-line { display: inline-block; width: 100px; border-bottom: 1px solid #4b5563; height: 18px; vertical-align: bottom; margin-left: 24px; }
        .location-register { page-break-before: always; }
        .location-group { margin: 0 0 16px; page-break-inside: avoid; }
        .location-group h3 { font-size: 11px; margin: 12px 0 5px; }
        .location-subtotal { background: #f3f4f6; font-weight: bold; }
    </style>
</head>
<body>
    <h1>Payroll Register</h1>
    <div class="meta">
        Period: {{ $run->period_start->format('d M Y') }} – {{ $run->period_end->format('d M Y') }}
        &nbsp; | &nbsp; Group: {{ $groupLabel }}
        &nbsp; | &nbsp; Status: {{ ucfirst($run->status) }}
    </div>
    <table>
        <thead>
            <tr>
                <th>Payee</th>
                <th>Type</th>
                <th class="number">Days worked</th>
                <th class="number">Base pay</th>
                <th class="number">Additions</th>
                <th class="deductions">Deductions (MWK)</th>
                <th class="number">Gross</th>
                <th class="number">Net pay</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($entries as $entry)
                @php
                    $allowances = is_array($entry->allowances) ? $entry->allowances : [];
                    $deductions = is_array($entry->deductions) ? $entry->deductions : [];
                    $taskAllowances = $allowances['task_allowances'] ?? [];
                    $manualAdditions = $allowances['manual_additions'] ?? [];
                    $manualDeductions = $deductions['manual_deductions'] ?? [];
                    $taskAllowanceTotal = 0;
                    if (is_array($taskAllowances)) {
                        foreach ($taskAllowances as $allowance) {
                            if (is_numeric($allowance)) {
                                $taskAllowanceTotal += (float) $allowance;
                            } elseif (is_array($allowance) && is_numeric($allowance['amount'] ?? null)) {
                                $taskAllowanceTotal += (float) $allowance['amount'];
                            }
                        }
                    }
                    $additions = $taskAllowanceTotal
                        + (float) ($allowances['overtime'] ?? 0)
                        + (float) collect($manualAdditions)->sum('amount');
                    $deductionTotal = (float) ($deductions['advance'] ?? 0)
                        + (float) ($deductions['absence'] ?? 0)
                        + (float) ($deductions['lecture_absence'] ?? 0)
                        + (float) ($deductions['uniform_deposit'] ?? 0)
                        + (float) collect($manualDeductions)->sum('amount');
                @endphp
                <tr>
                    <td>
                        {{ $entry->payee_name ?? ucfirst($entry->payee_type).' #'.$entry->payee_id }}
                        <br><small>{{ $entry->employee_id ?? ucfirst($entry->payee_type).' #'.$entry->payee_id }}</small>
                    </td>
                    <td>{{ ucfirst($entry->payee_type) }}</td>
                    <td class="number">{{ number_format(floor((float) $entry->days_worked)) }}</td>
                    <td class="number">{{ number_format((float) $entry->base_amount, 2) }}</td>
                    <td class="number">{{ number_format($additions, 2) }}</td>
                    <td class="deductions">
                        <div class="deduction-breakdown">
                            <div>Absenteeism: {{ number_format((float) ($deductions['absence'] ?? 0), 2) }}</div>
                            <div>Training lectures: {{ number_format((float) ($deductions['lecture_absence'] ?? 0), 2) }}</div>
                            <div>Uniform deposit (refundable): {{ number_format((float) ($deductions['uniform_deposit'] ?? 0), 2) }}</div>
                            <div>Advance pay: {{ number_format((float) ($deductions['advance'] ?? 0), 2) }}</div>
                            <div>Other deductions: {{ number_format((float) collect($manualDeductions)->sum('amount'), 2) }}</div>
                            <strong>Total: {{ number_format($deductionTotal, 2) }}</strong>
                        </div>
                    </td>
                    <td class="number">{{ number_format((float) $entry->gross, 2) }}</td>
                    <td class="number">{{ number_format((float) $entry->net, 2) }}</td>
                </tr>
            @endforeach
        </tbody>
        <tfoot>
            <tr>
                <th colspan="6">Run totals (MWK)</th>
                <th class="number">{{ number_format((float) $run->gross_total, 2) }}</th>
                <th class="number">{{ number_format((float) $run->net_total, 2) }}</th>
            </tr>
            <tr>
                <th colspan="7">Total deductions (MWK)</th>
                <th class="number">{{ number_format((float) $run->deductions_total, 2) }}</th>
            </tr>
        </tfoot>
    </table>
    @if (!empty($locationGroups))
    <section class="location-register">
        <h1>Payroll by Zone/Area and Client Site</h1>
        @foreach ($locationGroups as $locationGroup)
            <div class="location-group">
                <h3>
                    {{ $locationGroup['zone_name'] ?? 'Unassigned zone' }}
                    / {{ $locationGroup['client_name'] ?? 'Unassigned client' }}
                    / {{ $locationGroup['site_name'] ?? 'Unassigned site' }}
                </h3>
                <table>
                    <thead>
                        <tr>
                            <th>Payee</th>
                            <th>Type</th>
                            <th class="number">Worked days</th>
                            <th class="number">Gross</th>
                            <th class="number">Deductions</th>
                            <th class="number">Net pay</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($locationGroup['rows'] as $row)
                            <tr>
                                <td>
                                    {{ $row['payee_name'] ?? ucfirst($row['payee_type']) }}
                                    <br><small>{{ $row['employee_id'] ?? ucfirst($row['payee_type']).' #'.$row['payee_id'] }}</small>
                                </td>
                                <td>{{ ucfirst($row['payee_type']) }}</td>
                                <td class="number">{{ number_format($row['days_worked'], 2) }}</td>
                                <td class="number">{{ number_format($row['gross'], 2) }}</td>
                                <td class="number">{{ number_format($row['deductions'], 2) }}</td>
                                <td class="number">{{ number_format($row['net'], 2) }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                    <tfoot>
                        <tr class="location-subtotal">
                            <th colspan="2">Location subtotal</th>
                            <th class="number">{{ number_format($locationGroup['days_worked'], 2) }}</th>
                            <th class="number">{{ number_format($locationGroup['gross'], 2) }}</th>
                            <th class="number">{{ number_format($locationGroup['deductions'], 2) }}</th>
                            <th class="number">{{ number_format($locationGroup['net'], 2) }}</th>
                        </tr>
                    </tfoot>
                </table>
            </div>
        @endforeach
    </section>
    @endif
    <div class="signature">
        <span>Payee signature:</span> <span class="signature-line"></span>
        <span>Date:</span> <span class="date-line"></span>
    </div>
</body>
</html>

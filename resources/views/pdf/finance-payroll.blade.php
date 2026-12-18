<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Payroll {{ $run->period_start->format('F Y') }}</title>
    <style>
        @page { margin: 20px; }
        body { color: #1f2937; font-family: DejaVu Sans, sans-serif; font-size: 8px; }
        h1 { font-size: 18px; margin: 0 0 5px; }
        h2 { font-size: 12px; margin: 12px 0 5px; }
        .meta { color: #4b5563; margin-bottom: 12px; }
        .payout-total { background: #e8f3ec; border: 1px solid #86b69a; font-size: 13px; font-weight: bold; margin: 0 0 12px; padding: 9px 12px; }
        .payout-total strong { float: right; font-size: 15px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #d1d5db; padding: 5px; vertical-align: top; }
        th { background: #f3f4f6; text-align: left; }
        .number { text-align: right; white-space: nowrap; }
        .addition-breakdown, .deduction-breakdown { line-height: 1.35; white-space: normal; }
        .muted { color: #6b7280; }
        tfoot th { background: #e5e7eb; }
        .zone { margin-bottom: 14px; }
        .zone, tr { page-break-inside: avoid; }
        .signature { margin-top: 24px; page-break-inside: avoid; }
        .signature-line { display: inline-block; width: 220px; border-bottom: 1px solid #4b5563; height: 18px; vertical-align: bottom; }
        .date-line { display: inline-block; width: 100px; border-bottom: 1px solid #4b5563; height: 18px; vertical-align: bottom; margin-left: 24px; }
    </style>
</head>
<body>
    <h1>{{ $run->payee_type === 'user' ? 'Staff Payroll Register by Department' : 'Payroll Register by Zone and Client Site' }}</h1>
    <div class="meta">
        Period: {{ $run->period_start->format('d M Y') }} – {{ $run->period_end->format('d M Y') }}
        &nbsp; | &nbsp; Group: {{ $groupLabel }}
        &nbsp; | &nbsp; Status: {{ ucfirst($run->status) }}
        <br>Post-PAYE additions are itemized separately from gross and added after deductions.
    </div>
    <div class="payout-total">
        Total payout (net pay)
        <strong>MWK {{ number_format($totalPayout, 2) }}</strong>
    </div>

    @if ($run->payee_type === 'user')
        @forelse ($departmentGroups as $department)
            <section class="zone">
                <h2>Department: {{ $department['department_name'] ?? 'Unassigned department' }}</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Department</th>
                            <th>Staff member</th>
                            <th class="number">Days worked</th>
                            <th class="number">Gross</th>
                            <th>Post-PAYE additions</th>
                            <th>Deductions</th>
                            <th class="number">Net pay</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($department['payees'] as $row)
                            <tr>
                                <td>{{ $department['department_name'] ?? 'Unassigned department' }}</td>
                                <td>{{ $row['payee_name'] ?? 'Unknown payee' }}</td>
                                <td class="number">{{ number_format($row['days_worked'], 2) }}</td>
                                <td class="number">{{ number_format($row['gross'], 2) }}</td>
                                <td>
                                    @if (($row['addition_breakdown'] ?? []) !== [])
                                        <div class="addition-breakdown">
                                            @foreach ($row['addition_breakdown'] as $addition)
                                                <div>{{ $addition['label'] }}: {{ number_format($addition['amount'], 2) }}</div>
                                            @endforeach
                                            <strong>Total: {{ number_format($row['additions'] ?? 0, 2) }}</strong>
                                        </div>
                                    @else
                                        <span class="muted">—</span>
                                    @endif
                                </td>
                                <td>
                                    @if ($row['deduction_breakdown'] !== [])
                                        <div class="deduction-breakdown">
                                            @foreach ($row['deduction_breakdown'] as $deduction)
                                                <div>{{ $deduction['label'] }}: {{ number_format($deduction['amount'], 2) }}</div>
                                            @endforeach
                                            <strong>Total: {{ number_format($row['deductions'], 2) }}</strong>
                                        </div>
                                    @else
                                        <span class="muted">—</span>
                                    @endif
                                </td>
                                <td class="number">{{ number_format($row['net'], 2) }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                    <tfoot>
                        <tr>
                            <th colspan="2">Department total</th>
                            <th class="number">{{ number_format($department['days_worked'], 2) }}</th>
                            <th class="number">{{ number_format($department['gross'], 2) }}</th>
                            <th class="number">{{ number_format($department['additions'] ?? 0, 2) }}</th>
                            <th class="number">{{ number_format($department['deductions'], 2) }}</th>
                            <th class="number">{{ number_format($department['net'], 2) }}</th>
                        </tr>
                    </tfoot>
                </table>
            </section>
        @empty
            <p>No payroll entries are available for this run.</p>
        @endforelse
    @else
        @forelse ($locationGroups as $zone)
            <section class="zone">
                <h2>{{ $zone['zone_name'] ?? 'Unassigned zone' }}</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Client site</th>
                            <th>Guard / payee</th>
                            <th class="number">Days worked</th>
                            <th class="number">Gross</th>
                            <th>Post-PAYE additions</th>
                            <th>Deductions</th>
                            <th class="number">Net pay</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($zone['locations'] as $location)
                            @foreach ($location['rows'] as $row)
                                <tr>
                                    <td>
                                        {{ $location['site_name'] ?? 'Unassigned site' }}
                                        <br><small class="muted">{{ $location['client_name'] ?? 'Unassigned client' }}</small>
                                    </td>
                                    <td>{{ $row['payee_name'] ?? ucfirst($row['payee_type']).' #'.$row['payee_id'] }}</td>
                                    <td class="number">{{ number_format($row['days_worked'], 2) }}</td>
                                    <td class="number">{{ number_format($row['gross'], 2) }}</td>
                                    <td>
                                        @if (($row['addition_breakdown'] ?? []) !== [])
                                            <div class="addition-breakdown">
                                                @foreach ($row['addition_breakdown'] as $addition)
                                                    <div>{{ $addition['label'] }}: {{ number_format($addition['amount'], 2) }}</div>
                                                @endforeach
                                                <strong>Total: {{ number_format($row['additions'] ?? 0, 2) }}</strong>
                                            </div>
                                        @else
                                            <span class="muted">—</span>
                                        @endif
                                    </td>
                                    <td>
                                        @if ($row['deduction_breakdown'] !== [])
                                            <div class="deduction-breakdown">
                                                @foreach ($row['deduction_breakdown'] as $deduction)
                                                    <div>{{ $deduction['label'] }}: {{ number_format($deduction['amount'], 2) }}</div>
                                                @endforeach
                                                <strong>Total: {{ number_format($row['deductions'], 2) }}</strong>
                                            </div>
                                        @else
                                            <span class="muted">—</span>
                                        @endif
                                    </td>
                                    <td class="number">{{ number_format($row['net'], 2) }}</td>
                                </tr>
                            @endforeach
                        @endforeach
                    </tbody>
                    <tfoot>
                        <tr>
                            <th colspan="2">Zone total</th>
                            <th class="number">{{ number_format($zone['days_worked'], 2) }}</th>
                            <th class="number">{{ number_format($zone['gross'], 2) }}</th>
                            <th class="number">{{ number_format($zone['additions'] ?? 0, 2) }}</th>
                            <th class="number">{{ number_format($zone['deductions'], 2) }}</th>
                            <th class="number">{{ number_format($zone['net'], 2) }}</th>
                        </tr>
                    </tfoot>
                </table>
            </section>
        @empty
            <p>No payroll entries are available for this run.</p>
        @endforelse
    @endif

    <div class="signature">
        <span>Payee signature:</span> <span class="signature-line"></span>
        <span>Date:</span> <span class="date-line"></span>
    </div>
</body>
</html>

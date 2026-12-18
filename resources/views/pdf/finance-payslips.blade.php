<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Payslips {{ $run->period_start->format('F Y') }}</title>
    <style>
        @page { margin: 30px 34px; }
        * { box-sizing: border-box; }
        body {
            color: #20242a;
            font-family: DejaVu Sans, Arial, sans-serif;
            font-size: 10px;
            line-height: 1.45;
        }
        .payslip { page-break-after: always; }
        .payslip:last-child { page-break-after: auto; }
        .brand { border-bottom: 3px solid #d71920; padding-bottom: 12px; }
        .brand-table, .details, .pay-tables, .summary { border-collapse: collapse; width: 100%; }
        .brand-logo { height: 62px; width: auto; }
        .brand-name { color: #b5121b; font-size: 16px; font-weight: bold; letter-spacing: .5px; }
        .brand-tagline { color: #555b63; font-size: 8px; letter-spacing: .7px; text-transform: uppercase; }
        .document-label { color: #b5121b; font-size: 18px; font-weight: bold; text-align: right; text-transform: uppercase; }
        .document-period { color: #555b63; font-size: 9px; text-align: right; }
        .eyebrow { color: #767d86; font-size: 8px; font-weight: bold; letter-spacing: .7px; text-transform: uppercase; }
        .period-panel { background: #f5f6f7; border-left: 3px solid #d71920; margin: 15px 0; padding: 9px 12px; }
        .period-panel table { width: 100%; }
        .period-value { color: #20242a; font-size: 11px; font-weight: bold; }
        .period-right { text-align: right; }
        .employee-card { background: #f8f8f8; border: 1px solid #e3e5e8; margin-bottom: 16px; padding: 12px; }
        .employee-name { color: #20242a; font-size: 15px; font-weight: bold; }
        .employee-meta { color: #555b63; font-size: 9px; }
        .section-title { color: #30343a; font-size: 10px; font-weight: bold; letter-spacing: .5px; margin: 0 0 6px; text-transform: uppercase; }
        .pay-tables { table-layout: fixed; }
        .pay-tables > tbody > tr > td { vertical-align: top; width: 50%; }
        .pay-tables > tbody > tr > td:first-child { padding-right: 7px; }
        .pay-tables > tbody > tr > td:last-child { padding-left: 7px; }
        .items { border-collapse: collapse; width: 100%; }
        .items th { background: #343940; color: #fff; font-size: 8px; padding: 7px 8px; text-align: left; }
        .items td { border-bottom: 1px solid #e6e8eb; padding: 7px 8px; }
        .items .amount { text-align: right; white-space: nowrap; }
        .items .empty { color: #858b93; font-style: italic; }
        .subtotal td { background: #f3f4f5; border-bottom: 0; font-weight: bold; }
        .summary { margin-top: 15px; }
        .summary td { border: 1px solid #e1e3e6; padding: 9px 11px; }
        .summary-label { background: #f5f6f7; color: #555b63; font-size: 8px; font-weight: bold; letter-spacing: .5px; text-transform: uppercase; }
        .summary-value { color: #20242a; font-size: 12px; font-weight: bold; text-align: right; white-space: nowrap; }
        .net-label, .net-value { background: #b5121b; border-color: #b5121b !important; color: #fff !important; }
        .net-value { font-size: 15px; }
        .footer { border-top: 1px solid #e1e3e6; color: #737982; font-size: 8px; margin-top: 20px; padding-top: 8px; text-align: center; }
        .footer strong { color: #b5121b; }
    </style>
</head>
<body>
    @foreach ($payslips as $payslip)
        <section class="payslip">
            <header class="brand">
                <table class="brand-table">
                    <tr>
                        <td style="width: 68px; vertical-align: middle;">
                            <img src="{{ public_path('images/Coin-logo.png') }}" alt="Coin Security Services" class="brand-logo">
                        </td>
                        <td style="vertical-align: middle;">
                            <div class="brand-name">COIN SECURITY SERVICES</div>
                            <div class="brand-tagline">Prevent · Respond · Protect</div>
                        </td>
                        <td style="vertical-align: middle;">
                            <div class="document-label">Payslip</div>
                            <div class="document-period">{{ $run->period_start->format('F Y') }}</div>
                        </td>
                    </tr>
                </table>
            </header>

            <div class="period-panel">
                <table>
                    <tr>
                        <td>
                            <div class="eyebrow">Pay period</div>
                            <div class="period-value">
                                {{ $run->period_start->format('d M Y') }} – {{ $run->period_end->format('d M Y') }}
                            </div>
                        </td>
                        <td class="period-right">
                            <div class="eyebrow">Payroll reference</div>
                            <div class="period-value">#{{ $run->id }}</div>
                        </td>
                    </tr>
                </table>
            </div>

            <div class="employee-card">
                <div class="eyebrow">Pay statement for</div>
                <div class="employee-name">{{ $payslip['employee_name'] }}</div>
                <table class="details">
                    <tr>
                        <td class="employee-meta">
                            @if ($payslip['department'])
                                Department: {{ $payslip['department'] }}
                            @else
                                &nbsp;
                            @endif
                        </td>
                        <td class="employee-meta" style="text-align: right;">
                            Days worked: {{ number_format($payslip['days_worked'], 2) }}
                        </td>
                    </tr>
                </table>
            </div>

            <table class="pay-tables">
                <tr>
                    <td>
                        <h2 class="section-title">Earnings</h2>
                        <table class="items">
                            <thead>
                                <tr>
                                    <th>Pay item</th>
                                    <th class="amount">MWK</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>Base pay</td>
                                    <td class="amount">{{ number_format($payslip['base_amount'], 2) }}</td>
                                </tr>
                                @foreach ($payslip['taxable_additions'] as $line)
                                    <tr>
                                        <td>{{ $line['label'] }}</td>
                                        <td class="amount">{{ number_format($line['amount'], 2) }}</td>
                                    </tr>
                                @endforeach
                                <tr class="subtotal">
                                    <td>Gross pay</td>
                                    <td class="amount">{{ number_format($payslip['gross'], 2) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </td>
                    <td>
                        <h2 class="section-title">Deductions</h2>
                        <table class="items">
                            <thead>
                                <tr>
                                    <th>Pay item</th>
                                    <th class="amount">MWK</th>
                                </tr>
                            </thead>
                            <tbody>
                                @forelse ($payslip['deductions'] as $line)
                                    <tr>
                                        <td>{{ $line['label'] }}</td>
                                        <td class="amount">-{{ number_format($line['amount'], 2) }}</td>
                                    </tr>
                                @empty
                                    <tr>
                                        <td class="empty" colspan="2">No deductions</td>
                                    </tr>
                                @endforelse
                                <tr class="subtotal">
                                    <td>Total deductions</td>
                                    <td class="amount">{{ number_format(array_sum(array_column($payslip['deductions'], 'amount')), 2) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </td>
                </tr>
            </table>

            @if ($payslip['post_tax_additions'] !== [])
                <h2 class="section-title" style="margin-top: 15px;">Post-PAYE allowances and additions</h2>
                <p class="employee-meta">Added to net pay after PAYE; not included in taxable gross.</p>
                <table class="items">
                    <thead>
                        <tr>
                            <th>Pay item</th>
                            <th class="amount">MWK</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($payslip['post_tax_additions'] as $line)
                            <tr>
                                <td>{{ $line['label'] }}</td>
                                <td class="amount">{{ number_format($line['amount'], 2) }}</td>
                            </tr>
                        @endforeach
                        <tr class="subtotal">
                            <td>Post-PAYE additions</td>
                            <td class="amount">{{ number_format(array_sum(array_column($payslip['post_tax_additions'], 'amount')), 2) }}</td>
                        </tr>
                    </tbody>
                </table>
            @endif

            <table class="summary">
                <tr>
                    <td class="summary-label">Gross earnings</td>
                    <td class="summary-value">MWK {{ number_format($payslip['gross'], 2) }}</td>
                </tr>
                <tr>
                    <td class="summary-label">Total deductions</td>
                    <td class="summary-value">MWK {{ number_format(array_sum(array_column($payslip['deductions'], 'amount')), 2) }}</td>
                </tr>
                @if ($payslip['post_tax_additions'] !== [])
                    <tr>
                        <td class="summary-label">Post-PAYE additions</td>
                        <td class="summary-value">MWK {{ number_format(array_sum(array_column($payslip['post_tax_additions'], 'amount')), 2) }}</td>
                    </tr>
                @endif
                <tr>
                    <td class="summary-label net-label">Net pay</td>
                    <td class="summary-value net-value">MWK {{ number_format($payslip['net'], 2) }}</td>
                </tr>
            </table>

            <footer class="footer">
                <strong>CONFIDENTIAL</strong> · This statement is intended only for the employee named above.
                Contact HR or Finance if you have questions.
            </footer>
        </section>
    @endforeach
</body>
</html>

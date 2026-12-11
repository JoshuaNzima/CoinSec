<?php

namespace App\Services\Finance;

use App\Models\Guards\Guard;
use App\Models\PayrollEntry;
use App\Models\PayrollRun;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;

class PayrollPayslipService
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function payslips(PayrollRun $run): array
    {
        $entries = $run->entries()->orderBy('id')->get();
        $users = User::query()
            ->whereIn('id', $entries->where('payee_type', 'user')->pluck('payee_id')->unique())
            ->get(['id', 'name', 'email', 'department'])
            ->keyBy('id');
        $guards = Guard::withTrashed()
            ->whereIn('id', $entries->where('payee_type', 'guard')->pluck('payee_id')->unique())
            ->get(['id', 'name', 'email'])
            ->keyBy('id');

        return $entries->map(function (PayrollEntry $entry) use ($users, $guards): array {
            $employee = $entry->payee_type === 'user'
                ? $users->get($entry->payee_id)
                : $guards->get($entry->payee_id);

            return [
                'entry_id' => $entry->id,
                'payee_type' => $entry->payee_type,
                'employee_name' => $employee?->name ?? 'Unknown employee',
                'employee_email' => $employee?->email,
                'department' => $entry->department,
                'days_worked' => (float) $entry->days_worked,
                'base_amount' => (float) $entry->base_amount,
                'allowances' => $this->allowanceLines($entry->allowances ?? []),
                'deductions' => $this->deductionLines($entry->deductions ?? []),
                'gross' => (float) $entry->gross,
                'net' => (float) $entry->net,
            ];
        })->all();
    }

    /**
     * @param  array<int, array<string, mixed>>  $payslips
     */
    public function pdf(PayrollRun $run, array $payslips): string
    {
        return Pdf::loadView('pdf.finance-payslips', [
            'run' => $run,
            'payslips' => $payslips,
        ])->setPaper('a4')->output();
    }

    /**
     * @param  array<string, mixed>  $allowances
     * @return array<int, array{label: string, amount: float}>
     */
    private function allowanceLines(array $allowances): array
    {
        $lines = $this->namedLines($allowances['task_allowances'] ?? [], 'Allowance');
        $overtime = (float) ($allowances['overtime'] ?? 0);
        if ($overtime !== 0.0) {
            $lines[] = ['label' => 'Overtime', 'amount' => $overtime];
        }

        return [...$lines, ...$this->namedLines($allowances['manual_additions'] ?? [], 'Addition')];
    }

    /**
     * @param  array<string, mixed>  $deductions
     * @return array<int, array{label: string, amount: float}>
     */
    private function deductionLines(array $deductions): array
    {
        $labels = [
            'advance' => 'Advance',
            'absence' => 'Absence',
            'lecture_absence' => 'Lecture absence',
            'uniform_deposit' => 'Uniform deposit',
            'paye' => 'PAYE',
        ];
        $lines = [];
        foreach ($labels as $key => $label) {
            $amount = (float) ($deductions[$key] ?? 0);
            if ($amount !== 0.0) {
                $lines[] = ['label' => $label, 'amount' => $amount];
            }
        }

        return [...$lines, ...$this->namedLines($deductions['manual_deductions'] ?? [], 'Deduction')];
    }

    /**
     * @return array<int, array{label: string, amount: float}>
     */
    private function namedLines(mixed $items, string $fallback): array
    {
        if (! is_array($items)) {
            return [];
        }

        $lines = [];
        foreach ($items as $key => $item) {
            if (is_array($item) && is_numeric($item['amount'] ?? null)) {
                $amount = (float) $item['amount'];
                $label = trim((string) ($item['label'] ?? ''));
            } elseif (is_numeric($item)) {
                $amount = (float) $item;
                $label = is_string($key) ? str_replace('_', ' ', ucfirst($key)) : '';
            } else {
                continue;
            }

            if ($amount !== 0.0) {
                $lines[] = [
                    'label' => $label !== '' ? $label : $fallback,
                    'amount' => $amount,
                ];
            }
        }

        return $lines;
    }
}

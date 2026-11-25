<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

class Budget extends Model
{
    public const CATEGORIES = [
        'general',
        'office_supplies',
        'travel',
        'meals',
        'utilities',
        'maintenance',
        'marketing',
        'equipment',
        'other',
    ];

    protected $fillable = [
        'name',
        'category',
        'budgeted_amount',
        'fiscal_year',
        'fiscal_month',
        'user_id',
        'description',
        'status',
    ];

    protected $casts = [
        'budgeted_amount' => 'decimal:2',
        'fiscal_year' => 'integer',
        'fiscal_month' => 'integer',
    ];

    /**
     * Get the user who created this budget
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public function requisitions(): HasMany
    {
        return $this->hasMany(Requisition::class);
    }

    public function budgetRequest(): HasOne
    {
        return $this->hasOne(BudgetRequest::class);
    }

    /**
     * Get the actual spend and disbursed requisitions, replacing a requisition
     * with its approved linked expense when one has been recorded.
     */
    public function getTotalSpent(): float
    {
        $approvedExpenses = (float) $this->expenses()->approved()->sum('amount');
        $unreconciledDisbursements = (float) $this->requisitions()
            ->where('status', 'disbursed')
            ->whereDoesntHave('expenses', fn ($query) => $query->approved())
            ->sum('amount');

        return $approvedExpenses + $unreconciledDisbursements;
    }

    /**
     * Get approved requisitions that have not yet been disbursed.
     */
    public function getTotalCommitted(): float
    {
        return (float) $this->requisitions()
            ->whereIn('status', ['approved', 'pending_disbursement', 'pending_funding'])
            ->whereDoesntHave('expenses', fn ($query) => $query->approved())
            ->sum('amount');
    }

    public function getTotalUsed(): float
    {
        return $this->getTotalSpent() + $this->getTotalCommitted();
    }

    public function coversDate(Carbon $date): bool
    {
        return $this->fiscal_year === $date->year
            && ($this->fiscal_month === null || $this->fiscal_month === $date->month);
    }

    /**
     * Get the remaining budget
     */
    public function getRemainingBudget(): float
    {
        return (float) $this->budgeted_amount - $this->getTotalUsed();
    }

    /**
     * Get percentage of the budget spent or committed, capped at 100.
     */
    public function getPercentageSpent(): float
    {
        if ($this->budgeted_amount == 0) {
            return 0;
        }
        return min(100, ($this->getTotalUsed() / (float) $this->budgeted_amount) * 100);
    }

    /**
     * Check if budget is exceeded
     */
    public function isExceeded(): bool
    {
        return $this->getTotalUsed() > (float) $this->budgeted_amount;
    }

    /**
     * Check if budget is critically low (over 80%)
     */
    public function isCriticallyLow(): bool
    {
        return $this->getPercentageSpent() >= 80;
    }

    /**
     * Scope to filter budgets by status
     */
    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    /**
     * Scope to filter active budgets
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope to filter budgets by fiscal year
     */
    public function scopeByFiscalYear($query, $year)
    {
        return $query->where('fiscal_year', $year);
    }

    /**
     * Scope to filter annual budgets
     */
    public function scopeAnnual($query)
    {
        return $query->whereNull('fiscal_month');
    }

    /**
     * Scope to filter monthly budgets
     */
    public function scopeMonthly($query)
    {
        return $query->whereNotNull('fiscal_month');
    }
}

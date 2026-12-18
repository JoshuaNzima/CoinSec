<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContactSubmission extends Model
{
    protected $fillable = [
        'name',
        'email',
        'phone',
        'company',
        'location',
        'subject',
        'message',
        'service_interest',
        'timeline',
        'status',
        'ip_address',
        'user_agent',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function getServiceInterestLabelAttribute(): string
    {
        return match($this->service_interest) {
            'security_guards' => 'Security Guards',
            'cctv_surveillance' => 'CCTV Surveillance',
            'mobile_patrol' => 'Mobile Patrol',
            'event_security' => 'Event Security',
            'consultation' => 'Security Consultation',
            'integrated_systems' => 'Integrated Security Systems',
            'general' => 'General Inquiry',
            default => 'Unknown',
        };
    }

    public function getTimelineLabelAttribute(): string
    {
        return match($this->timeline) {
            'asap' => 'ASAP',
            '1_month' => 'Within 1 month',
            '3_months' => 'Within 3 months',
            '6_months' => 'Within 6 months',
            'planning' => 'Just planning',
            default => 'Not specified',
        };
    }
}

<?php

namespace Database\Seeders;

use App\Models\ClientPayment;
use App\Models\Guards\Client;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\User;
use Illuminate\Database\Seeder;

class ClientPortalBillingSeeder extends Seeder
{
    public function run(): void
    {
        $client = Client::where('name', ClientPortalDemoSeeder::DEMO_CLIENT)->first();
        if (!$client) {
            return;
        }

        $adminUser = User::where('email', 'admin@coinsec.com')->first();
        $portalUser = User::where('email', ClientPortalDemoSeeder::PORTAL_USER_EMAIL)->first();

        if (!$adminUser || !$portalUser) {
            return;
        }

        $this->seedClientPayments($client);
        $this->seedInvoices($client, $adminUser);
        $this->seedSupportTickets($client, $portalUser, $adminUser);
    }

    private function seedClientPayments(Client $client): void
    {
        $monthlyRate = (float) $client->monthly_rate;
        if ($monthlyRate <= 0) {
            $monthlyRate = 495000.00;
        }

        $billingStart = optional($client->billing_start_date ?? $client->contract_start_date ?? now()->startOfMonth())->copy()->startOfMonth();

        // Build the list of billable months from billing start through the current month.
        $months = [];
        $cursor = $billingStart->copy();
        $now = now()->startOfMonth();
        while ($cursor->lte($now)) {
            $months[] = $cursor->copy();
            $cursor->addMonth();
        }

        if (count($months) === 0) {
            $months = [$now->copy()];
        }

        // Pay history: the 3 most recent months stay outstanding so the
        // portal's payment summary reads as overdue (3+ unpaid months).
        // Anything older is fully paid, with one month including a prepayment.
        $paidCount = max(0, count($months) - 3);
        $prepaidMonthIndex = max(0, $paidCount - 1);

        foreach ($months as $index => $month) {
            $paid = $index < $paidCount;

            $amountPaid = $paid ? $monthlyRate : 0.0;
            $prepaid = 0.0;

            if ($index === $prepaidMonthIndex) {
                $prepaid = 50000.00;
            }

            ClientPayment::updateOrCreate(
                [
                    'client_id' => $client->id,
                    'year' => (int) $month->format('Y'),
                    'month' => (int) $month->format('n'),
                ],
                [
                    'paid' => $paid,
                    'amount_due' => $monthlyRate,
                    'amount_paid' => $amountPaid,
                    'prepaid_amount' => $prepaid,
                ]
            );
        }
    }

    private function seedInvoices(Client $client, User $adminUser): void
    {
        $monthlyRate = (float) $client->monthly_rate ?: 495000.00;

        $billingStart = optional($client->billing_start_date ?? $client->contract_start_date ?? now()->startOfMonth())->copy()->startOfMonth();

        // Mirror the pay-count logic from seedClientPayments so the invoice
        // that gets split payments is the last fully-paid one.
        $totalMonths = (int) $billingStart->diffInMonths(now()->startOfMonth()) + 1;
        $lastPaidIndex = max(0, $totalMonths - 4);

        $date = $billingStart->copy();
        $now = now()->startOfMonth();
        $sequence = 0;

        while ($date->lte($now)) {
            $sequence++;
            $year = (int) $date->format('Y');
            $month = (int) $date->format('n');

            // Status derives from the payment history: paid for paid months,
            // overdue for unpaid past months, sent for the current month.
            $payment = ClientPayment::where('client_id', $client->id)
                ->where('year', $year)
                ->where('month', $month)
                ->first();

            if ($payment && $payment->paid) {
                $status = 'paid';
            } elseif ($date->lt($now)) {
                $status = 'overdue';
            } else {
                $status = 'sent';
            }

            $invoiceNumber = 'INV-' . $year . '-' . str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);

            $invoiceDate = $date->copy()->startOfMonth();
            $dueDate = $date->copy()->endOfMonth();

            $invoice = Invoice::updateOrCreate(
                ['client_id' => $client->id, 'billing_year' => $year, 'billing_month' => $month],
                [
                    'invoice_number' => $invoiceNumber,
                    'user_id' => $adminUser->id,
                    'client_name' => $client->name,
                    'client_email' => $client->email,
                    'subtotal' => $monthlyRate,
                    'tax_amount' => 0,
                    'tax_percentage' => 0,
                    'discount_amount' => 0,
                    'total_amount' => $monthlyRate,
                    'invoice_date' => $invoiceDate,
                    'due_date' => $dueDate,
                    'billing_year' => $year,
                    'billing_month' => $month,
                    'description' => 'Monthly guarding services — ' . $date->format('F Y'),
                    'status' => $status,
                ]
            );

            if ($status === 'paid' && $invoice->payments()->count() === 0) {
                // The last fully-paid invoice is split into two payments
                // (bank transfer + mobile money) so the portal shows multiple
                // payment records per invoice.
                if ($sequence - 1 === $lastPaidIndex) {
                    $half = round($monthlyRate / 2, 2);

                    InvoicePayment::create([
                        'invoice_id' => $invoice->id,
                        'amount' => $half,
                        'payment_date' => $dueDate->copy()->subDays(9),
                        'payment_method' => 'mobile_money',
                        'reference' => 'MPT-' . strtoupper($date->format('My')),
                        'notes' => 'Partial payment (mobile money).',
                        'recorded_by' => $adminUser->id,
                    ]);

                    InvoicePayment::create([
                        'invoice_id' => $invoice->id,
                        'amount' => round($monthlyRate - $half, 2),
                        'payment_date' => $dueDate->copy()->subDays(2),
                        'payment_method' => 'bank_transfer',
                        'reference' => 'TRF-' . strtoupper($date->format('My')),
                        'notes' => 'Balance payment (bank transfer).',
                        'recorded_by' => $adminUser->id,
                    ]);
                } else {
                    InvoicePayment::create([
                        'invoice_id' => $invoice->id,
                        'amount' => $monthlyRate,
                        'payment_date' => $dueDate->copy()->subDays(2),
                        'payment_method' => 'bank_transfer',
                        'reference' => 'TRF-' . strtoupper($date->format('My')),
                        'notes' => 'Monthly service fee.',
                        'recorded_by' => $adminUser->id,
                    ]);
                }
            }

            $date->addMonth();
        }
    }

    private function seedSupportTickets(Client $client, User $portalUser, User $adminUser): void
    {
        $tickets = [
            [
                'subject' => 'Request for additional patrols at the fuel station',
                'category' => 'security',
                'priority' => 'high',
                'status' => 'in_progress',
                'days_ago' => 2,
                'client_message' => "Good afternoon.\n\nFollowing the unauthorised parking incident in the loading bay, we would like to request visible patrols around the fuel station forecourt, especially on weekends.\n\nPlease advise if this requires an amendment to our service agreement.",
                'internal_reply' => 'Acknowledged. Supervisor briefed; weekend patrol route updated to include the forecourt every 2 hours. Client to be informed once the roster amendment is finalised.',
            ],
            [
                'subject' => 'Unable to access invoice PDFs on the portal',
                'category' => 'technical',
                'priority' => 'low',
                'status' => 'open',
                'days_ago' => 5,
                'client_message' => "Hello.\n\nWe can see the invoice list on the portal, but the download link appears to be missing. Could you confirm whether PDF downloads are available for clients?",
                'internal_reply' => null,
            ],
            [
                'subject' => 'Acknowledged — payment reference for a prior invoice',
                'category' => 'billing',
                'priority' => 'medium',
                'status' => 'resolved',
                'days_ago' => 30,
                'client_message' => 'Kindly confirm receipt of the bank transfer for the ' . now()->subMonths(7)->format('F') . ' invoice. Reference TRF-' . strtoupper(now()->subMonths(7)->format('My')) . ' sent on time.',
                'internal_reply' => 'Payment reconciled against the ' . now()->subMonths(7)->format('F Y') . ' invoice. Account marked as settled for that month.',
            ],
        ];

        foreach ($tickets as $data) {
            $ticket = SupportTicket::firstOrCreate(
                [
                    'client_id' => $client->id,
                    'subject' => $data['subject'],
                ],
                [
                    'ticket_number' => 'TKT-' . strtoupper(bin2hex(random_bytes(3))),
                    'user_id' => $portalUser->id,
                    'category' => $data['category'],
                    'priority' => $data['priority'],
                    'status' => $data['status'],
                    'created_at' => now()->subDays($data['days_ago']),
                    'updated_at' => now()->subDays(max(0, $data['days_ago'] - 1)),
                    'resolved_at' => $data['status'] === 'resolved' ? now()->subDays(1) : null,
                ]
            );

            if ($ticket->replies()->count() === 0) {
                SupportTicketReply::create([
                    'ticket_id' => $ticket->id,
                    'user_id' => $portalUser->id,
                    'message' => $data['client_message'],
                    'is_internal' => false,
                ]);
            }

            if ($data['internal_reply'] && !$ticket->replies()->where('is_internal', true)->exists()) {
                SupportTicketReply::create([
                    'ticket_id' => $ticket->id,
                    'user_id' => $adminUser->id,
                    'message' => $data['internal_reply'],
                    'is_internal' => true,
                ]);
            }
        }
    }
}

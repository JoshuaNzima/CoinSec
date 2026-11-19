<?php

namespace App\Mail;

use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Emailed finance report (Phase 6.2) — sends the same figures shown on the
 * Reports page, with the printable PDF attached.
 */
class FinanceReportMail extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  array<string, mixed>  $report  FinanceMetricsService::buildReport() payload
     */
    public function __construct(
        public array $report,
        public string $dateFrom,
        public string $dateTo,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Finance Report {$this->dateFrom} → {$this->dateTo}",
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.finance-report',
            with: [
                'report' => $this->report,
                'dateFrom' => $this->dateFrom,
                'dateTo' => $this->dateTo,
            ],
        );
    }

    /**
     * Attach the A4 PDF rendering of the report.
     *
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        $pdf = Pdf::loadView('pdf.finance-report', array_merge($this->report, [
            'appName' => config('app.name'),
        ]))->setPaper('a4', 'portrait');

        return [
            Attachment::fromData(fn () => $pdf->output(), "finance-report-{$this->dateFrom}-to-{$this->dateTo}.pdf")
                ->withMime('application/pdf'),
        ];
    }
}

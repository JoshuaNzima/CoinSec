<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class PayrollPayslipMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $employeeName,
        public string $periodLabel,
        public string $pdfContents,
        public string $filename,
    ) {}

    public function build(): self
    {
        return $this->subject("Payslip for {$this->periodLabel}")
            ->view('emails.finance.payroll-payslip')
            ->attachData($this->pdfContents, $this->filename, [
                'mime' => 'application/pdf',
            ]);
    }
}

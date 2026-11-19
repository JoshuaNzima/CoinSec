<?php

namespace App\Mail;

use App\Models\ClientContract;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ContractSignedNotification extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public ClientContract $contract;

    /**
     * Create a new message instance.
     */
    public function __construct(ClientContract $contract)
    {
        $this->contract = $contract->loadMissing('client');
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $clientName = $this->contract->client?->name ?? 'Client';

        return new Envelope(
            subject: 'Signed Contract - ' . $clientName . ' (' . ($this->contract->title ?? 'Service Agreement') . ')',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.contract-signed',
            with: [
                'contract' => $this->contract,
                'clientName' => $this->contract->client?->name ?? 'Client',
                'archiveUrl' => route('admin.contracts.archive'),
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        if (!$this->contract->signed_pdf_path) {
            return [];
        }

        $disk = \Illuminate\Support\Facades\Storage::disk('local');
        if (!$disk->exists($this->contract->signed_pdf_path)) {
            return [];
        }

        $safeTitle = preg_replace('/[^A-Za-z0-9 _-]/', '', (string) $this->contract->title) ?: 'Signed Contract';

        return [
            Attachment::fromStorageDisk('local', $this->contract->signed_pdf_path)
                ->as('Signed Contract - ' . $safeTitle . '.pdf')
                ->withMime('application/pdf'),
        ];
    }
}

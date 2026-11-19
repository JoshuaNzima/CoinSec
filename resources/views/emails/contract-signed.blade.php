@extends('emails.layout', [
  'subject' => 'Signed Contract - ' . ($clientName ?? 'Client'),
  'title' => 'Contract Signed',
])

@section('content')
  <p>Hello,</p>

  <p>A client contract has been <strong>digitally signed</strong> through the CoinSec client portal.</p>

  <table style="width:100%; max-width:560px; border-collapse:collapse; margin:16px 0; font-size:14px;">
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Client</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; font-weight:600;">{{ $clientName }}</td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Contract</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; font-weight:600;">{{ $contract->title ?? 'Security Services Agreement' }}</td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Contract ID</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb;">#{{ $contract->id }}</td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Signed by</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb;">{{ $contract->signed_by_name ?? '—' }}</td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Signed on</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb;">
        @if($contract->signed_at)
          {{ $contract->signed_at->setTimezone('Africa/Blantyre')->format('d F Y, H:i T') }}
        @else
          —
        @endif
      </td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Signature method</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb;">Digital (drawn / uploaded image)</td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Term</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb;">{{ $contract->getTermYears() }} year(s) from the date of signing</td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Expires on</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb;">
        @if($contract->expires_at)
          {{ $contract->expires_at->setTimezone('Africa/Blantyre')->format('d F Y') }}
        @else
          —
        @endif
      </td>
    </tr>
    <tr>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb; color:#6b7280;">Auto-renewal</td>
      <td style="padding:8px 10px; border-bottom:1px solid #e5e7eb;">
        {{ $contract->shouldAutoRenew() ? 'Yes — renews automatically for another term, unless terminated with 30 days' written notice.' : 'No' }}
      </td>
    </tr>
  </table>

  <p class="muted">The signed copy is attached to this email. It is also archived in the CoinSec contract archive and available for download from the client portal.</p>

  @if(!empty($archiveUrl))
    <p style="text-align:center;">
      <a class="btn" href="{{ $archiveUrl }}">View in Contract Archive</a>
    </p>
  @endif

  <p class="muted">This is an automated notification from the CoinSec client portal. Please archive the attached PDF for your records.</p>
@endsection

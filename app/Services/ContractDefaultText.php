<?php

namespace App\Services;

use App\Models\ClientContract;
use App\Models\Setting;

/**
 * Curated, human-readable text of the standard CoinSec security services
 * agreement (storage/app/private/contracts/coin-contract.pdf).
 *
 * The PDF's text layer is machine-extractable, but the parser (smalot) loses
 * most inter-word spaces, which makes the automated output hard to read.
 * This curated copy is served inline by the client portal whenever a
 * contract references the default agreement file. Any other contract PDF
 * falls back to the automatic extraction in ContractTextService.
 *
 * The template contains {{token}} placeholders. ContractTextService fills
 * them with the actual client / contract data via fill(). Fields with no
 * system data stay as underscores so the agreement still reads as a
 * fillable form (e.g. CoinSec's Authorized Representative, the district).
 */
final class ContractDefaultText
{
    /** Long underscore run used where a value is not known yet. */
    private const BLANK_LONG = '________________________________';
    private const BLANK_NAME = '_________________________________________________';
    private const BLANK_DATE = '________________';
    private const BLANK_SHORT = '__________';

    /**
     * @return array<int, string> page texts (12 pages matching the PDF)
     */
    public static function pages(): array
    {
        $trim = static fn (string $text): string => trim($text);

        return [
            $trim(<<<'TXT'
CLIENT: {{client_name}}

DETECT PREVENT  RESPOND  PROTECT
TXT),
            $trim(<<<'TXT'
Contract for Security Service Arrangement

This Contract is made on {{made_on_date}}, between:

1. COIN SECURITY SERVICES, a registered security service company, having its corporate office AREA 47 SECTOR 4, P.O. BOX 30450, LILONGWE 3, MALAWI (hereinafter referred to as "Coin") of the First Part;

AND

{{client_name}}
(hereinafter referred to as 'Customer" or "Client") of
{{client_address}}
having his/her/their premises at {{premises}}

2. Whereas COIN is engaged in the business of providing Security Services to various companies, corporate offices, NGOs and individuals etc. throughout Malawi, represented by its Authorized Representative Mr.__________________________ Designation_____________________________.

3. Whereas {{client_name}}, engages Coin Security Services to provide security services at the following property {{premises}}, in the district of ____________________________. And both parties agree that services for {{guards_count}} security guard(s), be deployed at the said premises at the amount of {{monthly_rate}} per month.

4. The Contract shall commence from {{commencement_date}} and continue to run for a term of {{term_years}} year(s) from the effective date and thereafter automatically renewed for {{term_years}} consecutive year periods until terminated by either party, in writing, at least thirty (30) days prior notice to end on an anniversary of the Effective Date. If any Services are provided prior to the Effective Date, this Agreement shall apply to such Services.

SECTION A
DEFINITIONS:

"Agreement" means these terms and conditions, the schedules and any exhibits or attachment hereto.

"Customer" refers to {{client_name}}.

"Effective Date" means the date when the contract started.
TXT),
            $trim(<<<'TXT'
"In writing" or "Written Document" shall include any written communication which has been signed by a person authorized to represent the party, including, but not limited to printed documents, facsimiles, e-mails and other electronic means of communication.

"Losses" means losses as stipulated in applicable law including, but not limited to, any and all claims, losses, liabilities, damages, actions, demands or expenses (including, but not limited to, all reasonable attorneys fees or costs of suit which a party may incur as a result of or in connection with the provisions of the Services under this Agreement).

"Negligence" means failure to exercise a standard of care that a reasonable person would have in a similar situation.

"Schedule" the cover page to which these terms and conditions are attached.

"Scope of Work" means the specification of the Services provided by Coin Security Services to the Customer under this Agreement, incorporated into this Agreement by reference, and attached hereto as Exhibit A. (Service Agreement for some jurisdictions)

"Service Fee" means Coin Security Services's charges to the Customer for the provision of the Services as set out in the Scope of Work as well as charges for any additional services agreed between the parties. Such charges may be varied from time to time in accordance with the terms of this Agreement.

"Services" means the Services to be provided by Coin Security Services under this Agreement, as specified in the Scope of Work.

"Site/s" means such premises at which the Services are to be performed, as specified in the Scope of Work.

"Statutory Deductions" are the deductions made by the client to fulfil their statutory obligations.

SECTION B
COIN SECURITY SERVICES AND {{client_name}} AGREE TO THE FOLLOWING TERMS AND CONDITIONS.

SCOPE AND PERFORMANCE OF SERVICES:

1. Coin Security Services agrees to provide Security Services to the Customer under the specific terms set out in this Agreement. All equipment, software, materials and / or documentation supplied by Coin Security Services shall always be the property of Coin Security Services, unless otherwise agreed in writing between the parties.

2. Coin Security Services will arrange deployment of trained and uniformed personnel with best endeavors to conduct the offered services and assist in protection of legitimate interests and items at the office/premises of {{client_name}}.
TXT),
            $trim(<<<'TXT'
3. The Security personnel deployed at Customers Premises will be employees of Coin Security Services and the necessary statutory requirements such as minimum wages, working hours, employee holidays etc. shall be the responsibility of Coin Security Services, only to the extent paid by the client.

4. Coin Security Services shall have the right to change personnel assigned for the Services at any time. The customer may request changes in Coin Security Services' personnel, but Coin Security Services in its sole discretion will determine any action to be taken based upon such a request. Customer requests to change personnel shall be made in writing stipulating the reasons for requesting the changes.

5. Coin Security Services will provide necessary supervision to ensure suitable performance of the offered security service in accordance with the existing assignment brief agreed upon between the parties to the Contract.

6. Coin Security Services will perform the offered security service, acts and matters connected with the administration, superintendence, and conduct of security arrangements on the basis of the terms defined herein and in accordance with such amended directions that the client may from time to time desire, as are earlier mutually agreed between the parties to the Contract.

7. Coin Security Services shall not be obliged to follow any instructions of the Customer other than those specified in the Scope of Work. If, in the performance of the Services, the Customer gives instructions outside the Scope of Work, which alter or affect the performance of the Services, the Customer shall be solely responsible for all consequences deriving from such instructions and shall indemnify Coin Security Services harmless in respect thereof.

8. Subject to the terms of this Agreement, each party may request reasonable adjustments and/or additions to the Services by giving written notice thereof to the other party. Should such adjustments and/ or additions in Coin Security Services' opinion require an adjustment to the Service Fee, Coin Security Services shall notify the Customer of such required adjustments to the Service Fee. The parties shall negotiate in good faith on any and all requested adjustments and/or additions to the Services, the Service Fee or this Agreement.

In order for any changes to the Services, Service Fees and/or this Agreement to be binding for the parties, all adjustments and/or additions must be agreed in writing with an authorized official of the relevant parties. For the purpose of clarity, Coin Security Services' employees providing the Services to the client are NOT entitled to agree to adjustments and/or additions to the Services unless it is agreed in writing between both parties and duly signed by Coin Security Services authorized official.

However, Coin Security Services shall be entitled to amend this Agreement in order to comply with public instructions, orders, rules and legislations applicable to the Services to be provided hereunder. Such amendments shall be deemed to have been accepted by the Customer unless expressly opposed in writing within ten (10) days from their communication. In case of opposition, Coin Security Services shall be entitled to terminate the Agreement for good cause.

9. Coin Security Services does not guarantee a function or result of the Services or accept overall responsibility for the Security at the Customer's Site/s. Unless otherwise agreed in the Scope of Work, Coin Security Services is not engaged as a Security Consultant. Coin Security Services makes no representation, express or implied, that its Services will prevent any loss or damage. However, Coin Security Services is committed to perform its duties with due diligence.
TXT),
            $trim(<<<'TXT'
SECTION C
SERVICE FEES:

1. The Customer shall pay the Service Fee to Coin Security Services for the provision of the Services as specified in Scope of Work.

2. Service Fee Adjustment: Coin Security Services shall be entitled to adjust the Service Fee during the term of this Agreement upon ten (10) days written notice to the Customer in case Coin Security Services' costs for the provision of the Services increase due to
(i) increased labour costs or costs related to cars or other equipment provided,
(ii) changes in insurance premiums and/ or
(iii) changes in legislation or regulations relating to the Services.

SECTION D
PAYMENT:

1. Coin Security Services will raise the monthly bills to the Customer at the mutually agreed prices, for the services on or about the first working day of each month for the service to be provided for the following month. The customer will make the total payment of the bills within 14 working days from the presentation of bills by Coin Security Services, each month, by way of cheque, direct debit or Bank Transfer issued in the name of "Coin Security Services", to enable Coin Security Services to pay all the deployed and deputed work force by seventh of the month. The parties agree that the payout under the contract is contingent upon timely payments by the customer to Coin Security Services. This is done to protect the principal employer's interest.

2. However, Coin Security Services is committed to fund for the salary of the Security Personnel deployed at the site for the first Salary Circle on completion of performance of the preceding month. But from the next salary circle, Coin Security Services will make payment to the deployed Security Personnel of the site only after getting its invoices remitted by the Client.
TXT),
            $trim(<<<'TXT'
3. Customer's Failure in Payment: In case of the Customer's failure to pay any amount when due it will be considered a material breach of the contract by the Customer. A late charge of 1.5% per month will be added to balances not paid within thirty (30) days of the date of invoice. Customer must notify Coin Security Services in writing of any dispute regarding the amount of an invoice within three (3) days from the date of receipt of the invoice, otherwise all disputes will be deemed waived. Customer will bear all costs associated with Company receiving payments due for services rendered under this Agreement. Coin Security Services may institute suit or collection services to collect amounts owed to Coin Security Services under this Agreement and the Customer agrees to pay all costs including Attorney's Fee of such suit or collection fees.

4. Suspension: In the event of payment delay, Coin Security Services may suspend the performance of Services rendered under this Agreement, upon ten (10) days prior written notice. Suspension will not release the Customer from any of its obligations under this Agreement. The customer will therefore be billed for the period in which the service has been suspended.

5. Immediate Cash Payment: In case of non-payment based on bankruptcy problems of the Customer, Coin Security Services may condition the continued performance of the Services on immediate cash payment for Services already rendered (whether invoiced or not) and/or for Services to be rendered.

6. Public Holidays: Coin Security Services charges double the daily rate on all public holidays.

SECTION E
LIMITATION OF LIABILITY:

1. Liability for Losses: Coin Security Services' liability for Customer Losses and any other liability under this Agreement shall be limited as set out under in this Article. The Customer agrees that the Service Fee reflects Coin Security Services' assessment of the risks and exposures based on information provided by the Customer and that the Agreement and the Scope of Work is conditioned upon the fact that Coin Security Services' liability in this Agreement is limited as provided herein.

2. Exclusion of Indirect and Consequential Damages: Coin Security Services shall in no event be liable for any indirect or consequential damages, including, but not limited to, loss of profit, purely financial loss, loss of income, business or revenue, even if Coin Security Services has been advised of the possibility of such losses or damages. Further, Coin Security Services will not be held responsible for any damages / sabotage and other acts caused to the premises of the Customer due to activities of trade unions / riots etc. or any other events of "force majeure", acts of God / Nature etc. which are considered as beyond the direct control of Coin Security Services.

3. Negligent or Willful Act of personnel of Coin Security Services: Coin Security Services will be responsible for damages or loss arising directly from the negligence or willful act of its personnel within the defined responsibilities assigned to them subject to force majeure, timely payments of invoices and the report of a joint committee represented equally. In case of any theft or negligence the Client will inform Coin Security Services of the incident within the shortest possible time.
TXT),
            $trim(<<<'TXT'
4. MAXIMUM LIABILITY: Notwithstanding anything to the contrary in this Agreement the liability of Coin Security Services shall be restricted up to a maximum amount equivalent to the Service Margins of one month.

5. Notification Limits for Claims: The Customer shall notify Coin Security Services of any claim arising from the Services in reasonable detail and in writing within ten (10) days on which the Customer became aware (or should reasonably have become aware) of the occurrence giving rise to the claim, provided, however, that if the Customer does not provide such notice to Coin Security Services within thirty (30) days from the occurrence, Coin Security Services shall have no obligation to pay any compensation whatsoever relating to such claim.

6. VALIDITY OF CLAIM: Any claim for loss or damage to Customers property or premises, Coin Security Services shall be liable only if and so far as ALL of the following circumstances:
(i) That our guard or employee, within the course of his employment was negligent
(ii) That such negligence caused the theft or damage in issue
(iii) That in the absence of such negligence the theft or damage suffered by the Customer would not have occurred.
(iv) That the Customers account is in good standing (keeping in mind that services are paid on the first day of the month)

NOTE: Coin Security Services is only liable up to 100% of your monthly charge after tax.

SECTION F
{{client_name}} UNDERTAKES TO:

1. Pay to Coin Security Services an amount based on unit rates as agreed.

2. The Customer, for the security arrangement would, however, vary with the changes in the number of security personnel and arrangement, as may amend the amount of charges.

3. Make timely payments after presentation of bills within ten clear working days.

4. Make payments by way of cheque, direct debit or Bank Transfer issued in the name of:

Bank: FMB
Branch: City Centre
Account Name: Coin Security Services
Account No.: 0635168006

In the event that any of the payments due to Coin Security Services pursuant to this Agreement are overdue beyond 30 days, Coin Security Services shall be entitled to claim interest on the outstanding amount at the rate of 1.5% per month on the principal sum, from the date on which the sum became due until the date on which payment is received.
TXT),
            $trim(<<<'TXT'
5. Not make any short payments or apply deductions except the statutory deductions without prior formal acceptance by both parties. If any deductions are agreed after mutual discussions, such deductions would be adjusted in the bills in the following month.

6. Separately pay extra for any additional services requested that are beyond and is in addition to the security service arrangement referred in this Contract.

7. The Customer would, at its sole cost, arrange complete valid insurance cover for their entire premises, property and all belongings at the subject premises.

8. To immediately inform Coin Security Services of any changes that in the opinion of the Customer, could impact the security arrangements of the premises or that necessitate a change in the assignment supervision / instructions. This includes an increase in exposed property at the premise etc.

9. The security service arrangement stipulated in this Contract is for the captive use of {{client_name}} and will not be sub-contracted or used by or for any third party.

10. To not Contract or employ any employee/s of Coin Security Services during their time of service with Coin Security Services or within a period of two years of having left the services of Coin Security Services or within two years from the date of termination of this Contract, for security services or any other employment. A breach of this provision will attract a sum not less than MK500,000.00. This provision extends to the Customers employees and agents.

11. The Customer will be carrying out a monthly appraisal of services provided during the month and report critical incidents if any to Coin Security Services.

12. Indemnification: The customer shall indemnify and hold Coin Security Services harmless from and against any losses, which Coin Security Services may incur or which may be made against Coin Security Services by any third party as a result of or in connection with the performance of the Services under this Agreement unless such Losses arise from any negligent act or omission on the part of Coin Security Services, its employees, agents or subcontractors.
TXT),
            $trim(<<<'TXT'
SECTION G
COIN SECURITY SERVICES AND {{client_name}} BOTH AGREE THAT:

1. The Customer shall have the right to recommend, within reason, the change of any security personnel, within 24 Hours. Similarly, Coin Security Services reserves the rights to change / rotate the Security personnel, with prior intimation of 2 days to the customer.

2. The rates charged under this contract are governed by the applicable minimum wages and other statutory costs at that time of deployment of services by Coin Security Services, for the relevant Government and any increase in statutory obligations including minimum wages by such government will attract pro-rata increase in the price. Coin Security Services will raise invoices incorporating such revisions / amendments in it and the Customer will remit payment accordingly.

3. In case of any negligence on part of the security personnel deployed at the office/premises which cause loss/damage to the Client, an investigation will be conducted by a Joint Investigation Committee comprising of equal number of members of both the parties and will submit its report, fixing responsibility of such negligence, to both Coin Security Services and the Customer.

SECTION H
TERM AND TERMINATION OF CONTRACT

1. This Contract is valid for {{term_years}} year(s) from the date of commencement and will be automatically renewable for equal periods on mutually agreed revised terms unless either party terminates the same by giving one month's notice in writing before the end of the Contract period or payment in lieu of the notice period. However, either party may terminate this contract without any cause or penalty for convenience by giving prior notice in writing of one month to the other party.

2. Either party may terminate this Agreement for good cause upon ten (10) days' prior notice to the other party. Good Cause for Coin Security Services will include, without limitation:
(a) any material or persistent minor breach by Customer of its obligations under this Agreement,
(b) cancellation of or a material change to any of Coin Security Services's insurance coverage relevant to this Agreement,
(c) a change in applicable laws or regulations that has a material effect on, or causes a material change to the obligations of Coin Security Services under this Agreement,
(d) if the Customer becomes insolvent, an application for insolvency procedure or similar has been submitted by or against the customer, or
(e) any act, omission or conduct of the Customer, which in Coin Security Services' reasonable opinion, brings or may bring Coin Security Services' business or reputation into disrepute.

3. In case of termination of the contract between the Client and the Service Provider, for any reasons whatsoever, or without any reasons for convenience, it shall be the obligation of the Client to settle the dues of the Service Provider in full before the actual withdrawal of service. Any delay in remitting the full and final payment will result in the Service Provider continuing to occupy the site and billing the Client for the period on full rates but with no obligations. If termination of this Agreement is due to Customer's material breach of this Agreement, the Customer shall reimburse Coin Security Services for any loss incurred due to such breach.

4. Upon termination of this Agreement, Coin Security Services shall be discharged from all further performance under this Agreement and shall be entitled to enter the site/s and recover any equipment, materials, software and/or documents (including but not limited to retrieval and/or destruction of electronic documents and data) belonging to Coin Security Services.
TXT),
            $trim(<<<'TXT'
SECTION I
GROUNDS FOR RELIEF:

1. Force Majeure: The following circumstances shall be considered as grounds for relief if they delay or impede the performance of this Agreement: any circumstance beyond the direct control of a party such as fire, war, mobilization of military call up of a comparable scope, requisition, seizure, currency restrictions, insurrection and civil commotion, hi-jacking or an act of terrorism, epidemic, pandemic, shortage of transport, general shortage of materials or personnel, strikes or other industrial disputes and defects or delays in deliveries by subcontractors caused by any such circumstances as referred to in this Article.

Notice: The party intending to claim relief under above Article shall inform the other party without delay on the occurrence and on the cessation of such circumstance.

2. Customer's Relief: If grounds for relief prevent the Customer from fulfilling its obligations, the Customer shall reimburse Coin Security Services for costs incurred in securing and protecting the site/s. The Customer shall also reimburse Coin Security Services for costs incurred for personnel, subcontractors and equipment which, with the consent of the Customer, are held in readiness to resume the Services.

3. Termination Relief: Notwithstanding any other provision of this Agreement, a party shall be entitled to terminate this Agreement and the Services with immediate effect by written notice to the other party if performance of the respective undertakings is delayed more than thirty (30) days by reason of any grounds for relief as described in the said Article of Force Majeure.

4. Confidential Information: Each party shall keep confidential and shall not disclose any confidential information of the other party disclosed to it in connection with this Agreement except as required for the purpose of the delivery of Services and performance of any other duties under this Agreement. Information shall be considered to be confidential if it has been designated as confidential by the disclosing party at the time of disclosure, or if it, considering all the circumstances surrounding the disclosure, ought reasonably to be understood by the receiving party to be confidential. For purpose of clarity, Coin Security Services' service plans shall always be considered as confidential information for the purpose of this Article. And is protected by intellectual property rights. Neither party will have any duty of confidentiality under this Agreement with respect to information which:
(i) is or subsequently becomes publicly available without breach of any obligation under this Agreement,
(ii) was in the possession of the other party prior to the time of first disclosure hereunder,
(iii) is developed by the other party without any use of or reference to any confidential information received from the disclosing party,
(iv) is obtained without restriction from a third party reasonably believed by the other party to be free to provide such information without breach of any obligation owed to the disclosing party,
(v) is disclosed with the prior written approval of the disclosing party, or
(vi) is disclosed pursuant to the order or requirement of a court, administrative agency, or other Government Body.

2. Data Protection: The parties acknowledge that access and distribution of personal information of the other party or its employees, agents or related parties may be necessary for the proper performance of the Services as set out in this Agreement. Both parties agree to use any personal information obtained through out the performance of this Agreement with care, in keeping with all applicable rules and regulations and to use such information only for the purpose of performing their duties as set out in this Agreement.
TXT),
            $trim(<<<'TXT'
SECTION J
MISCELLANEOUS:

1. Independence: Coin Security Services is an independent contractor. Nothing in this Agreement shall create a partnership or relationship of principal or agent or employer and employees.

2. Severability: If any provision of this Agreement is held to be unenforceable, it shall be modified so that it is enforceable to the maximum extent permitted under applicable laws and all other terms shall remain in full force. If the unenforceable provision cannot be so modified, it will be excluded from this Agreement, and all other terms of this Agreement will remain in full force.

3. Notices: All notices to be delivered under this Agreement shall be in writing and made by courier and certified mail, addressed to the other party at its address set forth in the schedule or at such other address as the other party may have designated in writing. Any notice so sent shall be deemed received as follows:
(i) if hand delivered, on delivery,
(ii) if by commercial courier, on delivery,
(iii) if by registered mail three (3) business days after mailing, and

4. Assignment: Neither party will assign this Agreement without the other party's written consent, which shall not be unreasonably withheld. However, Coin Security Services may assign this Agreement at any time to any of its affiliates, subsidiaries or successors.

5. Entire Agreement: This Agreement constitutes the entire Agreement between the parties and supersedes all previous agreements and correspondence, oral or written, between Coin Security Services and the Customer. Any previous representations, promises or agreement will not be enforceable.

6. Changes and Amendments: All changes and amendments to this Agreement, or any part hereof, will be binding on either party only if approved in writing by an authorized representative of that party.

7. Survival: This Agreement shall terminate by expiry or by termination of the Agreement in accordance with its terms. Articles that by their wording have effect after the termination shall continue to apply between the parties according to the terms of that Article. If after the expiry date, no party has expressed intention to terminate this contract, the contract shall automatically renew itself.
TXT),
            $trim(<<<'TXT'
SETTLEMENT OF DISPUTE AND JURISDICTION:

1. Any claim, dispute, or controversy arising out of, or in relation to, this Contract, the interpretation thereof, the activities performed hereunder, or the breach thereof, which cannot, within a period of 30 days, be satisfactorily resolved by mutual understanding between the parties, shall be finally settled through arbitration.

2. The arbitration proceedings shall be conducted in accordance with the conventional principles of the arbitration and conciliation. The process shall be handled by a sole arbitrator, who shall be mutually appointed by the parties. The venue of arbitration shall be Lilongwe and the arbitration proceedings shall be conducted in the English language. The parties mutually agree that the arbitration award shall be final and binding on the parties.

3. The Parties submit to the exclusive jurisdiction of the Courts of Malawi.

For, Coin Security Services.
______________________________
Authorized Signatory
Name: {{coinsec_signatory_name}}
Designation: {{coinsec_signatory_designation}}
Date: {{coinsec_signatory_date}}

For, {{client_name}}
______________________________
Authorized Signatory
Name: {{signatory_name}}
Date: {{signatory_date}}
TXT),
        ];
    }

    /**
     * Replace every fillable {{token}} with live client / contract data.
     *
     * Fields with no system data (CoinSec's Authorized Representative,
     * "district of ...") are intentionally left as underscores so the
     * contract still renders as a fillable form.
     *
     * @param array<int, string> $pages
     * @return array<int, string>
     */
    public static function fill(ClientContract $contract, array $pages): array
    {
        return array_map(
            static fn (string $page): string => strtr($page, self::tokenValues($contract)),
            $pages
        );
    }

    /**
     * Build the {{token}} → value map for a contract.
     *
     * Public so the PDF renderer can substitute tokens itself: it lays the
     * template out as typed elements and needs the raw values (not the filled
     * page strings) to keep classification running on the template text.
     *
     * @return array<string, string>
     */
    public static function tokenValues(ClientContract $contract): array
    {
        $client = $contract->client;
        $clientName = trim((string) ($client?->name ?? ''));
        $address = trim((string) ($client?->address ?? ''));
        $premises = self::premisesFor($client);
        $guardsCount = self::guardsCountFor($client);
        $monthlyRate = $client ? self::formatRate($client) : '';

        // Date of signing — the contract's "made on", commencement and
        // signatory dates are all the day the client signs. Before signing
        // these stay blank (the modal is shown pre-signature).
        $signedDate = $contract->signed_at
            ? $contract->signed_at->setTimezone('Africa/Blantyre')->format('d F Y')
            : '';

        $termYears = (string) (($contract->term_years ?? 1) ?: 1);
        $signatoryName = trim((string) ($contract->signed_by_name ?? ''));

        // CoinSec's own signatory — configured by the business-dev officer on
        // the Business Dev Settings page. The date is the day the client was
        // created in the system (the contract is "made" from that record).
        $coinsecSignatory = self::coinsecSignatorySetting();
        $coinsecName = trim((string) ($coinsecSignatory['name'] ?? ''));
        $coinsecDesignation = trim((string) ($coinsecSignatory['designation'] ?? ''));
        $coinsecSignedDate = $client?->created_at
            ? $client->created_at->setTimezone('Africa/Blantyre')->format('d F Y')
            : '';

        return [
            '{{client_name}}' => $clientName !== '' ? $clientName : self::BLANK_NAME,
            '{{client_address}}' => $address !== '' ? $address : self::BLANK_LONG,
            '{{premises}}' => $premises !== '' ? $premises : self::BLANK_LONG,
            '{{guards_count}}' => $guardsCount > 0 ? (string) $guardsCount : '_____',
            '{{monthly_rate}}' => $monthlyRate !== '' ? $monthlyRate : self::BLANK_LONG,
            '{{made_on_date}}' => $signedDate !== '' ? $signedDate : self::BLANK_DATE,
            '{{commencement_date}}' => $signedDate !== '' ? $signedDate : self::BLANK_DATE,
            '{{term_years}}' => $termYears,
            '{{signatory_name}}' => $signatoryName !== '' ? $signatoryName : self::BLANK_LONG,
            '{{signatory_date}}' => $signedDate !== '' ? $signedDate : self::BLANK_DATE,
            '{{coinsec_signatory_name}}' => $coinsecName !== '' ? $coinsecName : self::BLANK_LONG,
            '{{coinsec_signatory_designation}}' => $coinsecDesignation !== '' ? $coinsecDesignation : self::BLANK_LONG,
            '{{coinsec_signatory_date}}' => $coinsecSignedDate !== '' ? $coinsecSignedDate : self::BLANK_DATE,
        ];
    }

    /**
     * The configured CoinSec signatory block (name + designation), or sane
     * defaults when the business-dev setting has not been filled in yet.
     *
     * @return array{name: string, designation: string}
     */
    private static function coinsecSignatorySetting(): array
    {
        try {
            $value = Setting::where('key', 'contracts.signatory')->value('value');

            if (is_array($value)) {
                return [
                    'name' => trim((string) ($value['name'] ?? '')),
                    'designation' => trim((string) ($value['designation'] ?? '')),
                ];
            }
        } catch (\Throwable $e) {
            // Fall through to defaults — the setting table may not exist yet.
        }

        return ['name' => '', 'designation' => ''];
    }

    /**
     * Premises = the client's primary active site (first by insertion).
     */
    private static function premisesFor(?\App\Models\Guards\Client $client): string
    {
        if (!$client) {
            return '';
        }

        try {
            $site = $client->relationLoaded('sites')
                ? $client->sites->firstWhere('status', 'active')
                : $client->sites()->where('status', 'active')->orderBy('id')->first();

            if (!$site) {
                return '';
            }

            return implode(', ', array_filter([
                trim((string) $site->name),
                trim((string) $site->address),
            ]));
        } catch (\Throwable $e) {
            return '';
        }
    }

    /**
     * Total deployed guards = sum of required_guards across active sites.
     */
    private static function guardsCountFor(?\App\Models\Guards\Client $client): int
    {
        if (!$client) {
            return 0;
        }

        try {
            $sites = $client->relationLoaded('sites')
                ? $client->sites->where('status', 'active')
                : $client->sites()->where('status', 'active')->get();

            return (int) $sites->sum('required_guards');
        } catch (\Throwable $e) {
            return 0;
        }
    }

    private static function formatRate(\App\Models\Guards\Client $client): string
    {
        try {
            $rate = (float) $client->getMonthlyDueAmount();

            return $rate > 0 ? 'MK ' . number_format($rate, 2) : 'MK ';
        } catch (\Throwable $e) {
            return '';
        }
    }
}

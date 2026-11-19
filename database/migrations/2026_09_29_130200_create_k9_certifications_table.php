<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * A dog's certifications, one row each so an expiry date can be queried,
 * alerted on and counted. The `k9_dogs.certifications` JSON column could not do
 * any of those three, which is why the roster could never warn that a dog's
 * detection certification had lapsed.
 *
 * The JSON column is retired in the same migration, after its contents are
 * copied into rows. It has to go: it shares a name with the new relation, and
 * Eloquent resolves an attribute before a relation, so `$dog->certifications`
 * would silently keep returning the stale JSON blob instead of the records.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('k9_certifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('k9_dog_id')->constrained('k9_dogs')->cascadeOnDelete();
            $table->string('name'); // explosive_detection, patrol, tracking, narcotics
            $table->date('issued_at')->nullable();
            $table->date('expires_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            // The dashboard counts certifications lapsing inside a window, and
            // the roster sorts by expiry, so the date is indexed.
            $table->index('expires_at');
        });

        $this->copyJsonCertificationsIntoRows();

        Schema::table('k9_dogs', function (Blueprint $table) {
            $table->dropColumn('certifications');
        });
    }

    public function down(): void
    {
        Schema::table('k9_dogs', function (Blueprint $table) {
            $table->json('certifications')->nullable()->after('joined_at');
        });

        Schema::dropIfExists('k9_certifications');
    }

    /**
     * Copy any certification the legacy JSON column holds into a row.
     *
     * The column was declared but no screen ever wrote it, so it is expected to
     * be empty; this runs anyway so a manual entry made straight in the
     * database is not thrown away by the drop below. Both shapes a hand-written
     * value could take are handled - a bare string, and an object with a name
     * and optional dates.
     */
    private function copyJsonCertificationsIntoRows(): void
    {
        $now = now();
        $rows = [];

        $dogs = DB::table('k9_dogs')
            ->select('id', 'certifications')
            ->whereNotNull('certifications')
            ->get();

        foreach ($dogs as $dog) {
            $decoded = json_decode((string) $dog->certifications, true);

            if (! is_array($decoded)) {
                continue;
            }

            foreach ($decoded as $entry) {
                $row = $this->certificationRow($dog->id, $entry, $now);

                if ($row !== null) {
                    $rows[] = $row;
                }
            }
        }

        if ($rows !== []) {
            DB::table('k9_certifications')->insert($rows);
        }
    }

    /**
     * @param  mixed  $entry  A string name, or an array with `name` plus optional dates.
     * @return array<string, mixed>|null  Null when the entry carries no usable name.
     */
    private function certificationRow(int $dogId, mixed $entry, \Illuminate\Support\Carbon $now): ?array
    {
        if (is_string($entry)) {
            $name = trim($entry);
            $issued = null;
            $expires = null;
            $notes = null;
        } elseif (is_array($entry)) {
            $name = trim((string) ($entry['name'] ?? ''));
            $issued = $entry['issued_at'] ?? null;
            $expires = $entry['expires_at'] ?? null;
            $notes = $entry['notes'] ?? null;
        } else {
            return null;
        }

        if ($name === '') {
            return null;
        }

        return [
            'k9_dog_id' => $dogId,
            'name' => $name,
            'issued_at' => $this->normalizeDate($issued),
            'expires_at' => $this->normalizeDate($expires),
            'notes' => $notes === null ? null : (string) $notes,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }

    /** Keep only a `Y-m-d` the date column will accept; anything else becomes null. */
    private function normalizeDate(mixed $value): ?string
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        try {
            return \Illuminate\Support\Carbon::parse($value)->toDateString();
        } catch (\Throwable) {
            return null;
        }
    }
};

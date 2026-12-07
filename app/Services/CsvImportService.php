<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

class CsvImportService
{
    /**
     * @param  array<int, string>  $requiredHeaders
     * @param  array<int, string>  $allowedHeaders
     * @return array<int, array{line: int, values: array<string, string|null>}>
     */
    public function read(UploadedFile $file, array $requiredHeaders, array $allowedHeaders): array
    {
        $path = $file->getRealPath();
        if ($path === false) {
            throw ValidationException::withMessages(['file' => 'The uploaded CSV could not be read.']);
        }

        $stream = fopen($path, 'r');
        if ($stream === false) {
            throw ValidationException::withMessages(['file' => 'The uploaded CSV could not be read.']);
        }

        try {
            $headers = fgetcsv($stream, null, ',', '"', '\\');
            if ($headers === false || $headers === [null] || $headers === []) {
                throw ValidationException::withMessages(['file' => 'The CSV file is empty.']);
            }

            $headers = array_map(static fn ($header) => trim((string) $header), $headers);
            $headers[0] = preg_replace('/^\xEF\xBB\xBF/', '', $headers[0]) ?? $headers[0];
            if (count($headers) !== count(array_unique($headers))) {
                throw ValidationException::withMessages(['file' => 'The CSV contains duplicate column names.']);
            }
            if (array_diff($requiredHeaders, $headers) !== []) {
                throw ValidationException::withMessages([
                    'file' => 'The CSV is missing required columns: ' . implode(', ', array_diff($requiredHeaders, $headers)) . '.',
                ]);
            }
            if ($unknownHeaders = array_diff($headers, $allowedHeaders)) {
                throw ValidationException::withMessages([
                    'file' => 'Unsupported CSV column(s): ' . implode(', ', $unknownHeaders) . '.',
                ]);
            }

            $rows = [];
            $errors = [];
            $lineNumber = 1;
            $dataRowCount = 0;
            while (($record = fgetcsv($stream, null, ',', '"', '\\')) !== false) {
                $lineNumber++;
                if ($record === [null] || (count($record) === 1 && trim((string) $record[0]) === '')) {
                    continue;
                }

                $dataRowCount++;
                if ($dataRowCount > 500) {
                    $errors[] = 'The CSV cannot contain more than 500 records.';
                    break;
                }
                if (count($record) > count($headers)) {
                    $errors[] = "Row {$lineNumber} has more values than the CSV header.";
                    continue;
                }

                $record = array_slice(array_pad($record, count($headers), null), 0, count($headers));
                $values = array_combine($headers, $record);
                foreach ($values as $key => $value) {
                    $values[$key] = is_string($value) ? trim($value) : $value;
                }
                $rows[] = ['line' => $lineNumber, 'values' => $values];
            }

            if ($rows === [] && $errors === []) {
                $errors[] = 'The CSV does not contain any records.';
            }
            if ($errors !== []) {
                throw ValidationException::withMessages(['file' => implode(' ', $errors)]);
            }

            return $rows;
        } finally {
            fclose($stream);
        }
    }
}

<?php

/**
 * Incident taxonomy and media limits - single source of truth.
 *
 * Supervisor Improvement Plan, Phase 1.5.
 *
 * "types", "severities" and "statuses" are derived from the label maps below so
 * the validation rules, the Control Room dropdowns and the supervisor dropdowns
 * can never drift apart: add a label here and every surface picks it up.
 *
 * "media" holds the upload limits enforced by IncidentMediaService and mirrored
 * by the frontend uploader, so the client and the server agree on what is
 * allowed instead of repeating the numbers in two languages.
 */

$types = [
    'security_breach' => 'Security Breach',
    'theft' => 'Theft',
    'vandalism' => 'Vandalism',
    'intruder' => 'Intruder',
    'accident' => 'Accident',
    'fire' => 'Fire',
    'medical' => 'Medical',
    'fight' => 'Fight',
    'equipment_failure' => 'Equipment Failure',
    'personnel_issue' => 'Personnel Issue',
    'other' => 'Other',
];

$severities = [
    'low' => 'Low',
    'medium' => 'Medium',
    'high' => 'High',
    'critical' => 'Critical',
];

$statuses = [
    'open' => 'Open',
    'in_progress' => 'In Progress',
    'escalated' => 'Escalated',
    'resolved' => 'Resolved',
    'closed' => 'Closed',
];

return [

    /*
    |--------------------------------------------------------------------------
    | Taxonomy
    |--------------------------------------------------------------------------
    */

    'types' => array_keys($types),
    'type_labels' => $types,

    'severities' => array_keys($severities),
    'severity_labels' => $severities,

    'statuses' => array_keys($statuses),
    'status_labels' => $statuses,

    /*
    |--------------------------------------------------------------------------
    | Media
    |--------------------------------------------------------------------------
    |
    | Images are the default capture; video is accepted at the same stages.
    | Anything uploaded is stored on the "public" disk under
    | {directory}/{incident_id}/{stage}.
    |
    */

    'media' => [
        'disk' => 'public',
        'directory' => 'incidents',

        'image' => [
            'mimes' => ['jpg', 'jpeg', 'png', 'webp'],
            'max_kb' => 8192,
        ],

        'video' => [
            'mimes' => ['mp4', 'webm', 'mov'],
            'max_kb' => 25600,
        ],

        'max_per_stage' => 10,
    ],

];

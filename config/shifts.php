<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Shift types
    |--------------------------------------------------------------------------
    |
    | The platform has exactly two shift types. The supervisor surface picks the
    | type, and the times below are the window that type books - times are never
    | accepted from the client, so there is one definition of what a "day shift"
    | is and no way to book an odd window by accident.
    |
    | A window whose end is not after its start rolls onto the next day, which is
    | how the night shift lands on the following morning.
    |
    | The shifts.shift_type column still carries the older `morning`, `evening`
    | and `custom` values for historical rows. They are deliberately not listed
    | here: the supervisor surface neither offers nor accepts them.
    |
    | Supervisor Improvement Plan, Phase 3.3 / decision 6.
    |
    */

    'types' => [
        'day' => [
            'label' => 'Day',
            'start_time' => '06:00',
            'end_time' => '18:00',
        ],
        'night' => [
            'label' => 'Night',
            'start_time' => '18:00',
            'end_time' => '06:00',
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Default type
    |--------------------------------------------------------------------------
    |
    | Used when a shift is booked without naming a type, so an omitted field
    | never produces a null shift_type.
    |
    */

    'default_type' => 'day',

];

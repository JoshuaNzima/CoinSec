<?php

return [
    /*
    | One reliever covers this many permanent guards. Each guard's weekly off day
    | is one reliever-day and a reliever works six days a week, so six guards with
    | six different off days fill exactly one reliever's week.
    */
    'guards_per_reliever' => 6,

    /* How many days ahead the generator keeps the roster materialised. */
    'horizon_days' => 30,
];

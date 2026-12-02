<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;

class RosterController extends Controller
{
    /**
     * The old calendar and weekly planner now lead to the single setup flow.
     */
    public function index()
    {
        return redirect()->route('control-room.roster.patterns.index');
    }

    public function weekly()
    {
        return redirect()->route('control-room.roster.patterns.index');
    }
}

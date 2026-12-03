<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use App\Models\Guards\{Guard, ClientSite};
use App\Support\ReportCatalog;

class ReportController extends Controller
{
    public function index(): \Inertia\Response
    {
        $guards = Guard::query()
            ->select(['id', 'name'])
            ->orderBy('name')
            ->get();

        $sites = ClientSite::query()
            ->select(['id', 'name'])
            ->orderBy('name')
            ->get();

        return Inertia::render('Reports/Index', [
            'mode' => 'admin',
            'reportTypes' => ReportCatalog::all(),
            'guards' => $guards,
            'sites' => $sites,
        ]);
    }
}

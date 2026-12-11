<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use App\Models\Guards\Guard;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Client;
use Illuminate\Support\Facades\File;
use Illuminate\Http\Request;

class LandingController extends Controller
{
    public function index(Request $request)
    {
        if (str_contains(strtolower($request->header('Accept', '')), 'text/markdown')) {
            $markdown = "# Coin Security\n\n";
            $markdown .= "Coin Security provides professional security guards, CCTV monitoring, mobile patrol, event security, risk consulting and integrated security systems across Malawi.\n\n";
            $markdown .= "## Key pages\n\n";
            $markdown .= "- [About](https://coinsecuritymw.com/about)\n";
            $markdown .= "- [Services](https://coinsecuritymw.com/services)\n";
            $markdown .= "- [Contact](https://coinsecuritymw.com/#intake)\n";
            $markdown .= "- [Careers](https://coinsecuritymw.com/careers)\n";
            $markdown .= "- [Privacy](https://coinsecuritymw.com/privacy)\n";
            $markdown .= "- [Terms](https://coinsecuritymw.com/terms)\n";
            $markdown .= "- [Policies](https://coinsecuritymw.com/policies)\n\n";
            $markdown .= "## Contact\n\n";
            $markdown .= "- Phone: +265 999 611 711\n";
            $markdown .= "- Email: info@coinsecuritymw.com\n";
            $markdown .= "- Address: Area 47/4, Viphya street, Lilongwe, Malawi\n";

            return response($markdown, 200, [
                'Content-Type' => 'text/markdown; charset=UTF-8',
                'Vary' => 'Accept',
            ]);
        }

        $metrics = [
            'guards_total' => Guard::count(),
            'sites_total' => ClientSite::where('status', 'active')->count(),
            'clients_total' => Client::count(),
            'uptime_pct' => 99.8,
        ];

        $teamImages = [];
        $teamDir = public_path('images/team');
        if (File::exists($teamDir)) {
            foreach (File::files($teamDir) as $file) {
                $ext = strtolower($file->getExtension());
                if (in_array($ext, ['jpg','jpeg','png','webp'])) {
                    $teamImages[] = '/images/team/'.$file->getFilename();
                }
            }
        }
        if (empty($teamImages)) {
            foreach (['milosz-klinowski-BW0d0IllW8E-unsplash.jpg','pawel-czerwinski-OfwiURcZwYw-unsplash.jpg'] as $fallback) {
                if (File::exists(public_path('images/'.$fallback))) {
                    $teamImages[] = '/images/'.$fallback;
                }
            }
        }

        return Inertia::render('Public/Home', [
            'metrics' => $metrics,
            'team' => $teamImages,
        ]);
    }
}

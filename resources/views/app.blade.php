<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="theme-color" content="#B91C1C">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="description" content="Coin Security provides professional security guards, CCTV monitoring, mobile patrol, event security and risk consulting across Malawi.">
        <link rel="canonical" href="{{ url()->current() }}">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <script type="application/ld+json">
        {!! json_encode([
            '@@context' => 'https://schema.org',
            '@graph' => [
                [
                    '@type' => 'Organization',
                    '@id' => 'https://coinsecuritymw.com/#organization',
                    'name' => 'Coin Security',
                    'url' => 'https://coinsecuritymw.com/',
                    'logo' => 'https://coinsecuritymw.com/images/Coin-logo.png',
                    'email' => 'info@coinsecuritymw.com',
                    'telephone' => '+265999611711',
                    'sameAs' => [
                        'https://wa.me/265999611711',
                    ],
                    'address' => [
                        '@type' => 'PostalAddress',
                        'streetAddress' => 'Area 47/4, Viphya street',
                        'addressLocality' => 'Lilongwe',
                        'addressCountry' => 'MW',
                    ],
                    'areaServed' => ['Lilongwe', 'Blantyre', 'Mzuzu'],
                ],
                [
                    '@type' => 'WebSite',
                    '@id' => 'https://coinsecuritymw.com/#website',
                    'url' => 'https://coinsecuritymw.com/',
                    'name' => 'Coin Security',
                    'publisher' => ['@id' => 'https://coinsecuritymw.com/#organization'],
                    'inLanguage' => 'en-MW',
                ],
                [
                    '@type' => 'Service',
                    '@id' => 'https://coinsecuritymw.com/#security-services',
                    'name' => 'Professional Security Services',
                    'provider' => ['@id' => 'https://coinsecuritymw.com/#organization'],
                    'areaServed' => ['Malawi'],
                    'serviceType' => ['Man guarding', 'CCTV surveillance', 'Mobile patrol', 'Event security', 'Risk consulting'],
                ],
            ],
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}
        </script>

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />

        <link rel="manifest" href="/manifest.webmanifest">
        <!-- Scripts -->
        @routes
        <script>
            window.appKey = @json(config('broadcasting.connections.pusher.key'));
            window.pusherCluster = @json(config('broadcasting.connections.pusher.options.cluster'));
        </script>
        {{-- Only include Vite dev client and page HMR when running locally. In production we must use the built assets. --}}
        @if(app()->isLocal())
            @viteReactRefresh
            @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
        @else
            @vite(['resources/js/app.tsx'])
        @endif
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @if(($page['component'] ?? null) === 'Public/Home')
            <noscript>
                <main>
                    <h1>Coin Security: security services across Malawi.</h1>
                    <nav aria-label="Company information">
                        <a href="https://coinsecuritymw.com/about">About Coin Security</a>
                        <a href="https://coinsecuritymw.com/#intake">Contact Coin Security</a>
                        <a href="https://coinsecuritymw.com/terms">Terms of Use</a>
                        <a href="https://coinsecuritymw.com/privacy">Privacy Policy</a>
                    </nav>
                </main>
            </noscript>
        @endif
        @inertia
    </body>
</html>

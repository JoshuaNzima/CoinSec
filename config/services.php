<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'whatsapp' => [
        'enabled' => (bool) env('WHATSAPP_ENABLED', false),
        'providers' => array_filter(array_map('trim', explode(',', (string) env('WHATSAPP_PROVIDERS', 'meta')))),
        'meta' => [
            'token' => env('WHATSAPP_META_TOKEN', env('WHATSAPP_TOKEN')),
            'phone_number_id' => env('WHATSAPP_META_PHONE_NUMBER_ID', env('WHATSAPP_PHONE_ID')),
            'api_version' => env('WHATSAPP_META_API_VERSION', 'v20.0'),
        ],
        'twilio' => [
            'sid' => env('TWILIO_SID'),
            'token' => env('TWILIO_TOKEN'),
            'from' => env('TWILIO_WHATSAPP_FROM', 'whatsapp:+14155238886'),
        ],
    ],

    'sms' => [
        'enabled' => (bool) env('SMS_ENABLED', false),
        'providers' => array_filter(array_map('trim', explode(',', (string) env('SMS_PROVIDERS', 'twilio')))),
        'twilio' => [
            'sid' => env('TWILIO_SID'),
            'token' => env('TWILIO_TOKEN'),
            'from' => env('TWILIO_SMS_FROM'),
        ],
    ],

    'openai' => [
        'api_key' => env('OPENAI_API_KEY'),
        'model' => env('OPENAI_MODEL', 'gpt-3.5-turbo'),
    ],

    'paychangu' => [
        'secret_key'        => env('PAYCHANGU_SECRET_KEY'),
        'public_key'        => env('PAYCHANGU_PUBLIC_KEY'),
        'webhook_secret'    => env('PAYCHANGU_WEBHOOK_SECRET'),
        'base_url'          => env('PAYCHANGU_BASE_URL', 'https://api.paychangu.com'),
        'currency'          => env('PAYCHANGU_CURRENCY', 'MWK'),
        'checkout_mode'     => env('PAYCHANGU_CHECKOUT_MODE', 'inline'),
        // Whether the background `paychangu:verify-pending` polling command is enabled.
        // Surfaced on the Finance Settings page (Phase 10.3).
        'background_verify' => (bool) env('PAYCHANGU_BACKGROUND_VERIFY', true),
    ],

];

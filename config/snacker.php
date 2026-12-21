<?php

return [
    /*
    |--------------------------------------------------------------------------
    | SNACKER Brand & Store Identity
    |--------------------------------------------------------------------------
    */
    'brand_name' => env('SNACKER_BRAND_NAME', 'SNACKER'),
    'tagline' => env('SNACKER_TAGLINE', 'Dapur Rumahan, Cemilan & Minuman Segar'),
    'location_short' => env('SNACKER_LOCATION_SHORT', 'Kotabaru, Cikampek'),
    'location_full' => env('SNACKER_LOCATION_FULL', 'Wancimekar, Kec. Kota Baru, Cikampek, Karawang, Jawa Barat 41374'),
    'hours' => env('SNACKER_HOURS', 'Setiap Hari · 10.00 – 22.00 WIB'),

    /*
    |--------------------------------------------------------------------------
    | Restaurant WhatsApp Contacts (International format without +)
    |--------------------------------------------------------------------------
    */
    'whatsapp' => [
        'primary' => env('SNACKER_WHATSAPP_PRIMARY', '6287741646989'),
        'primary_display' => env('SNACKER_WHATSAPP_PRIMARY_DISPLAY', '0877-4164-6989'),
        'secondary' => env('SNACKER_WHATSAPP_SECONDARY', '628977486801'),
        'secondary_display' => env('SNACKER_WHATSAPP_SECONDARY_DISPLAY', '0897-7486-801'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Official Restaurant Origin Coordinates (Distance & Ongkir Origin)
    | Resolved from official Google Maps pin: JF2H+274 Snacker Resto Online
    |--------------------------------------------------------------------------
    */
    'origin' => [
        'name' => env('SNACKER_ORIGIN_NAME', 'SNACKER Resto Online'),
        'plus_code' => env('SNACKER_ORIGIN_PLUS_CODE', 'JF2H+274'),
        'address' => env('SNACKER_LOCATION_FULL', 'Wancimekar, Kec. Kota Baru, Cikampek, Karawang, Jawa Barat 41374'),
        'lat' => (float) env('SNACKER_RESTAURANT_LAT', -6.399987),
        'lng' => (float) env('SNACKER_RESTAURANT_LNG', 107.478203),
        'maps_url' => env('SNACKER_RESTAURANT_MAPS_URL', 'https://maps.app.goo.gl/5pHACaWEuvPqSvpy7?g_st=ic'),
        'default_zoom' => (int) env('SNACKER_MAP_DEFAULT_ZOOM', 15),
        'search_bias' => env('SNACKER_MAP_SEARCH_BIAS', 'Kotabaru Cikampek Karawang'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Automatic Distance-Based Delivery Fee (Ongkir) Tiers
    |--------------------------------------------------------------------------
    */
    'delivery' => [
        'base_km' => (float) env('SNACKER_DELIVERY_BASE_KM', 2.0),
        'base_fee' => (int) env('SNACKER_DELIVERY_BASE_FEE', 5000),
        'per_additional_km_fee' => (int) env('SNACKER_DELIVERY_EXTRA_FEE', 3000),
        'rounding_unit' => (int) env('SNACKER_DELIVERY_ROUNDING_UNIT', 1000),
        'road_winding_factor' => (float) env('SNACKER_DELIVERY_WINDING_FACTOR', 1.25),
        'max_auto_radius_km' => (float) env('SNACKER_DELIVERY_MAX_RADIUS_KM', 10.0),
    ],

    /*
    |--------------------------------------------------------------------------
    | Payment Channels (QRIS, DANA, SeaBank, Tunai)
    |--------------------------------------------------------------------------
    */
    'payment' => [
        'qris_merchant' => env('SNACKER_PAYMENT_QRIS_MERCHANT', 'Snacker'),
        'qris_nmid' => env('SNACKER_PAYMENT_QRIS_NMID', 'ID1026534147099'),
        'qris_image' => env('SNACKER_PAYMENT_QRIS_IMAGE', 'images/qris-snacker.jpg'),
        'dana_number' => env('SNACKER_PAYMENT_DANA_NUMBER', '087741646989'),
        'dana_name' => env('SNACKER_PAYMENT_DANA_NAME', 'Herni Yusnita'),
        'seabank_number' => env('SNACKER_PAYMENT_SEABANK_NUMBER', '901100350636'),
        'seabank_name' => env('SNACKER_PAYMENT_SEABANK_NAME', 'Herni Yusnita'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Fallback Placeholder Image
    |--------------------------------------------------------------------------
    */
    'placeholder_image' => 'images/menu-placeholder.svg',

    /*
    |--------------------------------------------------------------------------
    | Initial Seeded Admin Account (Override via .env before seeding)
    |--------------------------------------------------------------------------
    */
    'seed_admin' => [
        'name' => env('SNACKER_ADMIN_NAME', 'Admin SNACKER'),
        'username' => env('SNACKER_ADMIN_USERNAME', 'admin'),
        'email' => env('SNACKER_ADMIN_EMAIL', 'admin@snacker.local'),
        'password' => env('SNACKER_ADMIN_PASSWORD', 'snacker2026'),
    ],
];

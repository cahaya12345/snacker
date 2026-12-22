<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', ($config['brandName'] ?? 'SNACKER') . ' — Menu Digital · ' . ($config['locationShort'] ?? 'Kotabaru, Cikampek'))</title>
    <meta name="description" content="Menu Digital SNACKER di Kotabaru, Cikampek. Aneka makanan rumahan hangat, cemilan gurih dan manis, serta minuman segar. Pesan mudah langsung via WhatsApp.">
    <meta name="theme-color" content="#F7F2EA">
    <link rel="icon" type="image/png" href="{{ asset('images/logo-snacker.png') }}">

    <!-- Editorial & Clean UI Typography -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">

    <!-- Leaflet Map CSS (OpenStreetMap interactive location picker) -->
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="">

    <!-- Stylesheet -->
    <link rel="stylesheet" href="{{ asset('css/style.css') }}?v=20261222b">
</head>
<body data-admin-authenticated="{{ !empty($isAdminAuthenticated) ? 'true' : 'false' }}">
    <a class="skip-link" href="#menu">Langsung ke Daftar Menu</a>

    @yield('content')

    <!-- Leaflet & Storefront Scripts -->
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
    @stack('scripts')
</body>
</html>

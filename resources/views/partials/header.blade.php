@php
    $waPrimary = $config['whatsappPrimary']['number'] ?? '6287741646989';
    $brandName = $config['brandName'] ?? 'SNACKER';
    $locationShort = $config['locationShort'] ?? 'Kotabaru, Cikampek';
@endphp

<!-- =======================================================================
     STICKY GLASS HEADER & NAVIGATION
     ======================================================================= -->
<header class="site-header" id="top">
    <div class="container header-inner">
        <a href="#top" class="brand-lockup" id="header-brand-trigger" aria-label="Waroeng {{ $brandName }} {{ $locationShort }}">
            <span class="brand-emblem">
                <img src="{{ asset('images/logo-snacker.png') }}" alt="Logo Waroeng {{ $brandName }}" class="brand-logo-img">
            </span>
            <span class="brand-text">
                <span class="brand-name">{{ $brandName }}</span>
                <span class="brand-location">{{ $locationShort }}</span>
            </span>
        </a>

        <nav class="main-nav" aria-label="Navigasi Utama">
            <a href="#menu" class="nav-link">Menu</a>
            <a href="#best-seller" class="nav-link">Best Seller</a>
            <a href="#info-lokasi" class="nav-link">Info &amp; Lokasi</a>
        </nav>

        <div class="header-actions">
            <button type="button" class="header-order-btn" id="header-order-status-btn" aria-label="Cek status pesanan terakhir" hidden>
                <span class="header-order-dot" aria-hidden="true"></span>
                <span id="header-order-status-label">Status Pesanan</span>
            </button>

            <button type="button" class="header-cart-btn" id="header-cart-btn" aria-label="Buka daftar pesanan" hidden>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                    <line x1="3" y1="6" x2="21" y2="6"></line>
                    <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
                <span class="header-cart-count" id="header-cart-count">0</span>
            </button>

            <a href="https://wa.me/{{ $waPrimary }}?text=Halo%20SNACKER%20Kotabaru%2C%20saya%20ingin%20memesan%20menu."
               target="_blank" rel="noopener noreferrer"
               class="btn btn-wa btn-header-wa">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                </svg>
                <span>Pesan WhatsApp</span>
            </a>

            <button type="button" class="mobile-menu-toggle" id="mobile-menu-toggle" aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="mobile-nav-drawer">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <line x1="4" y1="7" x2="20" y2="7"></line>
                    <line x1="4" y1="12" x2="20" y2="12"></line>
                    <line x1="4" y1="17" x2="20" y2="17"></line>
                </svg>
            </button>
        </div>
    </div>

    <!-- Mobile Quick Nav Drawer -->
    <div class="mobile-nav-drawer" id="mobile-nav-drawer" hidden>
        <div class="container mobile-nav-inner">
            <a href="#menu" class="mobile-nav-link">Daftar Menu</a>
            <a href="#best-seller" class="mobile-nav-link">Menu Best Seller</a>
            <a href="#info-lokasi" class="mobile-nav-link">Info &amp; Lokasi</a>
            <a href="https://wa.me/{{ $waPrimary }}?text=Halo%20SNACKER%20Kotabaru%2C%20saya%20ingin%20memesan%20menu."
               target="_blank" rel="noopener noreferrer"
               class="btn btn-wa mobile-nav-cta">
                Pesan Langsung via WhatsApp
            </a>
        </div>
    </div>
</header>

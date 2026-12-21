@php
    $menuCount = count($menuItems ?? []);
    $hours = $config['hours'] ?? 'Setiap Hari · 10.00 – 22.00 WIB';
@endphp

<main>
    <!-- ===================================================================
         EDITORIAL HERO SECTION
         =================================================================== -->
    <section class="hero-section">
        <div class="container hero-grid">
            <div class="hero-copy">
                <div class="eyebrow-pill">
                    <span class="eyebrow-dot" aria-hidden="true"></span>
                    <span>MENU DIGITAL SNACKER</span>
                </div>

                <h1 class="hero-title">
                    Pilihan lezat untuk <em>hari ini.</em>
                </h1>

                <p class="hero-lead">
                    Dari olahan ayam &amp; iga bakar berbumbu meresap, seblak gurih kencur, hingga roti bakar hangat dan jus buah segar. Semua dimasak hangat dari dapur SNACKER di Kotabaru, Cikampek.
                </p>

                <div class="hero-actions">
                    <a href="#menu" class="btn btn-primary">
                        <span>Jelajahi Menu</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <polyline points="19 12 12 19 5 12"></polyline>
                        </svg>
                    </a>
                    <a href="#best-seller" class="btn btn-outline">Lihat Best Seller</a>
                </div>

                <div class="hero-meta-strip" aria-label="Informasi singkat SNACKER">
                    <div class="meta-item">
                        <span class="meta-value">{{ $menuCount }}+</span>
                        <span class="meta-label">Pilihan Menu</span>
                    </div>
                    <span class="meta-divider" aria-hidden="true"></span>
                    <div class="meta-item">
                        <span class="meta-value">Rp5rb</span>
                        <span class="meta-label">Harga Mulai</span>
                    </div>
                    <span class="meta-divider" aria-hidden="true"></span>
                    <div class="meta-item">
                        <span class="meta-value">Cashless</span>
                        <span class="meta-label">QRIS · DANA · SeaBank</span>
                    </div>
                </div>
            </div>

            <div class="hero-visual">
                <div class="hero-photo-frame">
                    <img src="{{ asset('images/hero-spread.jpg') }}"
                         alt="Sajian khas SNACKER Kotabaru Cikampek: iga bakar, ayam bakar, ayam geprek sambal bawang, dan minuman segar"
                         class="hero-image"
                         loading="eager">
                    <div class="hero-photo-caption">
                        <span class="caption-badge">Dapur Kotabaru, Cikampek</span>
                        <span class="caption-hours">{{ $hours }}</span>
                    </div>
                </div>

                <button type="button" class="hero-floating-card" id="hero-featured-trigger" data-item-id="mkn-11">
                    <img src="{{ asset('images/iga-bakar.jpg') }}" alt="Iga Bakar + Nasi" class="floating-thumb">
                    <div class="floating-text">
                        <span class="floating-tag">Andalan Hari Ini</span>
                        <strong class="floating-name">Iga Bakar + Nasi</strong>
                        <span class="floating-price">Rp25.000</span>
                    </div>
                    <span class="floating-arrow" aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="7" y1="17" x2="17" y2="7"></line>
                            <polyline points="7 7 17 7 17 17"></polyline>
                        </svg>
                    </span>
                </button>
            </div>
        </div>
    </section>

    <!-- ===================================================================
         BEST SELLER EDITORIAL CURATION
         =================================================================== -->
    <section class="bestseller-section" id="best-seller">
        <div class="container">
            <div class="section-header-row">
                <div>
                    <span class="section-eyebrow">Favorit Pelanggan</span>
                    <h2 class="section-title">Menu Best Seller</h2>
                </div>
                <p class="section-subtitle">
                    Pilihan paling sering dipesan warga Kotabaru &amp; Cikampek — pas untuk makan siang, santai sore, hingga makan malam.
                </p>
            </div>

            <div class="bestseller-grid" id="bestseller-grid">
                <!-- Rendered dynamically by public/js/main.js -->
            </div>
        </div>
    </section>

    <!-- ===================================================================
         FULL DIGITAL MENU & STICKY FILTER BAR
         =================================================================== -->
    <section class="menu-section" id="menu">
        <div class="container">
            <div class="menu-header-top">
                <div>
                    <span class="section-eyebrow">Katalog Lengkap</span>
                    <h2 class="section-title">Daftar Menu SNACKER</h2>
                </div>
                <p class="menu-count-indicator" id="menu-count-indicator" aria-live="polite">
                    Menampilkan semua {{ $menuCount }} menu
                </p>
            </div>

            <!-- Sticky Filter & Search Toolbar -->
            <div class="filter-toolbar" id="filter-toolbar">
                <div class="category-pills" role="tablist" aria-label="Filter kategori menu" id="category-pills">
                    <!-- Rendered dynamically by public/js/main.js -->
                </div>

                <div class="search-box">
                    <svg class="search-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    <input type="search"
                           id="menu-search-input"
                           class="search-input"
                           placeholder="Cari menu... misal ayam geprek, seblak, jus"
                           autocomplete="off"
                           aria-label="Cari menu makanan, cemilan, atau minuman">
                    <button type="button" class="search-clear" id="search-clear-btn" aria-label="Hapus pencarian" hidden>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
            </div>

            <!-- Menu Content Area -->
            <div id="menu-catalog" class="menu-catalog">
                <!-- Rendered dynamically by public/js/main.js -->
            </div>

            <!-- Empty Search State -->
            <div id="menu-empty-state" class="empty-state" hidden>
                <div class="empty-icon" aria-hidden="true">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                </div>
                <h3 class="empty-title">Menu tidak ditemukan</h3>
                <p class="empty-text">Coba kata kunci lain seperti <em>Ayam Geprek</em>, <em>Nasi Goreng</em>, <em>Seblak</em>, atau <em>Roti Bakar</em>.</p>
                <button type="button" class="btn btn-outline" id="reset-filter-btn">Tampilkan Semua Menu</button>
            </div>
        </div>
    </section>

    <!-- ===================================================================
         BRAND STORY / KENAPA SNACKER HIGHLIGHT STRIP
         =================================================================== -->
    <section class="highlights-section" aria-labelledby="kenapa-snacker-title">
        <div class="container">
            <div class="highlights-header">
                <span class="section-eyebrow">Cerita Dapur Kami</span>
                <h2 class="section-title" id="kenapa-snacker-title">Kenapa SNACKER?</h2>
                <p class="highlights-lead">
                    Hadir untuk menemani setiap momen makan di Kotabaru, Cikampek—dengan racikan bumbu rumahan yang konsisten, porsi jujur, dan pemesanan tanpa ribet.
                </p>
            </div>

            <div class="highlights-grid">
                <article class="highlight-card">
                    <span class="highlight-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 2c1 3 4 4.5 4 8a4 4 0 1 1-8 0c0-2 1-3.5 2-5 0 1.5 1 2 2 2 0-2 0-3.5 0-5z"></path>
                            <path d="M5 19h14"></path>
                            <path d="M7 22h10"></path>
                        </svg>
                    </span>
                    <h3 class="highlight-title">Dimasak Fresh Saat Dipesan</h3>
                    <p class="highlight-desc">Setiap hidangan digoreng, dibakar, dan diracik hangat langsung dari dapur agar rasa dan aromanya selalu terjaga.</p>
                </article>

                <article class="highlight-card">
                    <span class="highlight-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                            <line x1="7" y1="7" x2="7.01" y2="7"></line>
                        </svg>
                    </span>
                    <h3 class="highlight-title">Harga Jujur &amp; Bersahabat</h3>
                    <p class="highlight-desc">Pilihan lengkap mulai Rp5.000 hingga Rp25.000—cocok untuk santap harian, kumpul teman, maupun keluarga.</p>
                </article>

                <article class="highlight-card">
                    <span class="highlight-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                            <line x1="2" y1="10" x2="22" y2="10"></line>
                        </svg>
                    </span>
                    <h3 class="highlight-title">Pembayaran Fleksibel</h3>
                    <p class="highlight-desc">Terima pembayaran non-tunai melalui QRIS, DANA, SeaBank, maupun pembayaran tunai saat pengantaran.</p>
                </article>

                <article class="highlight-card">
                    <span class="highlight-icon" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                        </svg>
                    </span>
                    <h3 class="highlight-title">Pesan Cepat via WhatsApp</h3>
                    <p class="highlight-desc">Pilih satu atau beberapa menu sekaligus dari katalog ini, lalu kirim ringkasan pesanan langsung ke admin kami.</p>
                </article>
            </div>
        </div>
    </section>
</main>

@php
    $waPrimary = $config['whatsappPrimary']['number'] ?? '6287741646989';
    $waPrimaryDisp = $config['whatsappPrimary']['display'] ?? '0877-4164-6989';
    $waSecondary = $config['whatsappSecondary']['number'] ?? '628977486801';
    $waSecondaryDisp = $config['whatsappSecondary']['display'] ?? '0897-7486-801';
    $mapsUrl = $config['RESTAURANT_MAPS_URL'] ?? 'https://maps.app.goo.gl/5pHACaWEuvPqSvpy7?g_st=ic';
    $hours = $config['hours'] ?? 'Setiap Hari · 10.00 – 22.00 WIB';
    $locationFull = $config['locationFull'] ?? 'Wancimekar, Kec. Kota Baru, Cikampek, Karawang, Jawa Barat 41374';
@endphp

<!-- =======================================================================
     FLOATING ORDER SUMMARY BAR
     ======================================================================= -->
<div class="floating-cart-bar" id="floating-cart-bar" aria-live="polite" hidden>
    <div class="floating-cart-inner">
        <div class="floating-cart-summary">
            <span class="floating-cart-badge" id="floating-cart-count">0 item</span>
            <div class="floating-cart-total-wrap">
                <span class="floating-cart-label">Estimasi Total</span>
                <strong class="floating-cart-total" id="floating-cart-total">Rp0</strong>
            </div>
        </div>
        <div class="floating-cart-actions">
            <button type="button" class="btn btn-cart-view" id="open-cart-drawer-btn">
                <span>Lanjut Checkout</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
            </button>
        </div>
    </div>
</div>

<!-- =======================================================================
     ITEM DETAIL QUICK-VIEW MODAL
     ======================================================================= -->
<div class="modal-backdrop" id="item-modal" role="dialog" aria-modal="true" aria-labelledby="modal-item-title" hidden>
    <div class="modal-dialog item-modal-dialog">
        <button type="button" class="modal-close-btn" id="close-item-modal" aria-label="Tutup detail menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        </button>

        <div class="item-modal-media">
            <img src="" alt="" id="modal-item-image" class="modal-img">
            <div class="modal-media-badges">
                <span class="card-cat-badge" id="modal-item-category">Makanan</span>
                <span class="status-badge" id="modal-item-badge" hidden>Best Seller</span>
            </div>
        </div>

        <div class="item-modal-body">
            <div class="modal-head-row">
                <h3 class="modal-item-title" id="modal-item-title">Nama Menu</h3>
                <span class="modal-item-price" id="modal-item-price">Rp15.000</span>
            </div>

            <p class="modal-item-desc" id="modal-item-desc"></p>

            <div class="modal-option-group" id="modal-option-group" hidden>
                <label class="option-label" id="modal-option-label">Pilih Tingkat Pedas</label>
                <div class="option-pills" id="modal-option-pills"></div>
            </div>

            <div class="modal-note-group">
                <label for="modal-item-note" class="option-label">Catatan Tambahan <span class="optional-tag">(opsional)</span></label>
                <input type="text" id="modal-item-note" class="modal-note-input" placeholder="Contoh: sambal pisah, tanpa timun, sedikit es..." maxlength="120">
            </div>

            <div class="modal-qty-row">
                <span class="option-label">Jumlah Porsi</span>
                <div class="qty-stepper" aria-label="Atur jumlah porsi">
                    <button type="button" class="qty-btn" id="modal-qty-minus" aria-label="Kurangi jumlah">−</button>
                    <span class="qty-value" id="modal-qty-value">1</span>
                    <button type="button" class="qty-btn" id="modal-qty-plus" aria-label="Tambah jumlah">+</button>
                </div>
            </div>

            <div class="modal-cta-stack">
                <button type="button" class="btn btn-primary btn-full" id="modal-add-to-cart">
                    <span>Tambah ke Daftar Pesanan</span>
                    <span class="btn-price-pill" id="modal-add-subtotal">Rp15.000</span>
                </button>
                <a href="#" target="_blank" rel="noopener noreferrer" class="btn btn-wa-outline btn-full" id="modal-direct-wa">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                    </svg>
                    <span>Pesan Menu Ini Langsung via WhatsApp</span>
                </a>
            </div>
        </div>
    </div>
</div>

<!-- =======================================================================
     ORDER SUMMARY, CHECKOUT & INTERACTIVE MAP PICKER DRAWER
     ======================================================================= -->
<div class="modal-backdrop drawer-backdrop" id="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title" hidden>
    <div class="cart-drawer-panel">
        <div class="cart-drawer-header">
            <div>
                <span class="drawer-eyebrow" id="cart-drawer-eyebrow">Ringkasan &amp; Checkout</span>
                <h3 class="cart-drawer-title" id="cart-drawer-title">Pesanan Anda</h3>
            </div>
            <button type="button" class="drawer-close-btn" id="close-cart-drawer" aria-label="Tutup daftar pesanan">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>

        <!-- ACTIVE CHECKOUT VIEW -->
        <div class="cart-active-view" id="cart-active-view">
            <div class="cart-drawer-body">
                <div class="drawer-section">
                    <div class="drawer-section-head">
                        <h4 class="drawer-section-title">1. Daftar Menu Dipilih</h4>
                        <button type="button" class="clear-cart-link" id="clear-cart-btn">Kosongkan</button>
                    </div>
                    <div id="cart-items-list" class="cart-items-list"></div>
                </div>

                <form class="cart-checkout-form" id="cart-checkout-form" novalidate>
                    <div class="drawer-section-head">
                        <h4 class="drawer-section-title">2. Jenis Pesanan &amp; Data Pemesan</h4>
                        <span class="required-hint">* Wajib diisi</span>
                    </div>

                    <div class="form-field">
                        <span class="option-label">Pilih Layanan Pesanan</span>
                        <div class="order-type-toggle" id="order-type-toggle" role="radiogroup" aria-label="Pilih layanan pesanan">
                            <button type="button" class="order-type-btn active" data-order-type="delivery" role="radio" aria-checked="true">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <rect x="1" y="3" width="15" height="13"></rect>
                                    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                                    <circle cx="5.5" cy="18.5" r="2.5"></circle>
                                    <circle cx="18.5" cy="18.5" r="2.5"></circle>
                                </svg>
                                <span>
                                    <strong>Pesan Antar</strong>
                                    <small>Delivery + Ongkir Jarak</small>
                                </span>
                            </button>
                            <button type="button" class="order-type-btn" data-order-type="pickup" role="radio" aria-checked="false">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                                    <line x1="3" y1="6" x2="21" y2="6"></line>
                                    <path d="M16 10a4 4 0 0 1-8 0"></path>
                                </svg>
                                <span>
                                    <strong>Ambil di Tempat</strong>
                                    <small>Pickup · Ongkir Rp0</small>
                                </span>
                            </button>
                        </div>
                    </div>

                    <div class="form-field">
                        <label for="order-customer-name" class="option-label">
                            Nama Pemesan <span class="required-star" aria-hidden="true">*</span>
                        </label>
                        <input type="text" id="order-customer-name" class="modal-note-input" placeholder="Masukkan nama lengkap Anda" autocomplete="name" required>
                        <p class="field-error" id="error-customer-name" role="alert" hidden></p>
                    </div>

                    <!-- PICKUP INFO CARD -->
                    <div class="pickup-info-card" id="pickup-info-card" hidden>
                        <div class="pickup-info-head">
                            <span class="pickup-badge">Ongkir Gratis · Rp0</span>
                            <a href="{{ $mapsUrl }}" target="_blank" rel="noopener noreferrer" class="pin-maps-link">Rute ke Resto ↗</a>
                        </div>
                        <strong class="pickup-store-name">SNACKER Resto Online (JF2H+274)</strong>
                        <p class="pickup-store-addr">{{ $locationFull }}</p>
                        <p class="pickup-store-hours">Jam operasional: {{ $hours }}</p>
                    </div>

                    <!-- DELIVERY ADDRESS & INTERACTIVE MAP PICKER -->
                    <div class="delivery-fields-group" id="delivery-fields-group">
                        <div class="form-field">
                            <label for="order-customer-address" class="option-label">
                                Alamat Lengkap &amp; Patokan <span class="required-star" aria-hidden="true">*</span>
                            </label>
                            <textarea id="order-customer-address" class="modal-note-input form-textarea" rows="2" placeholder="Contoh: Perum Kotabaru Blok B No. 12, depan mushola / pagar warna hijau" autocomplete="street-address" required></textarea>
                            <p class="field-error" id="error-customer-address" role="alert" hidden></p>
                        </div>

                        <div class="form-field map-picker-block" id="map-picker-block">
                            <div class="map-label-row">
                                <label for="map-search-input" class="option-label">
                                    Titik Antar / Sharelok <span class="required-star" aria-hidden="true">*</span>
                                </label>
                                <button type="button" class="btn-locate" id="btn-use-my-location">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <circle cx="12" cy="12" r="3"></circle>
                                        <path d="M12 2v3m0 14v3M2 12h3m14 0h3"></path>
                                    </svg>
                                    <span>Gunakan Lokasi Saya</span>
                                </button>
                            </div>

                            <div class="map-search-row">
                                <input type="text" id="map-search-input" class="modal-note-input map-search-input" placeholder="Cari jalan/perumahan di Kotabaru, Cikampek..." autocomplete="off">
                                <button type="button" class="btn-map-search" id="btn-map-search" aria-label="Cari lokasi di peta">Cari</button>
                            </div>
                            <div class="map-search-results" id="map-search-results" hidden></div>

                            <div class="map-frame" id="map-frame">
                                <div id="order-map-canvas" class="order-map-canvas" aria-label="Peta interaktif untuk menandai titik lokasi pengantaran dari SNACKER Resto"></div>
                                <div class="map-legend-row">
                                    <span class="legend-item"><span class="legend-dot legend-dot--resto"></span>SNACKER Resto</span>
                                    <span class="legend-item"><span class="legend-dot legend-dot--customer"></span>Titik Antar Anda (klik / geser pin)</span>
                                </div>
                            </div>

                            <div class="map-fallback-notice" id="map-fallback-notice" hidden></div>
                            <p class="field-error" id="error-delivery-location" role="alert" hidden></p>

                            <div class="distance-ongkir-card" id="delivery-distance-card" hidden>
                                <div class="distance-ongkir-top">
                                    <div>
                                        <span class="distance-label" id="distance-detected-text">Jarak terdeteksi: ± 0 km</span>
                                        <span class="distance-method-tag" id="distance-method-tag">Estimasi jalan</span>
                                    </div>
                                    <strong class="distance-fee-value" id="distance-fee-text">Rp5.000</strong>
                                </div>
                                <p class="distance-tariff-note">Tarif ongkir: Rp5.000 (0–2 km) + Rp3.000/km berikutnya (dibulatkan ke Rp1.000).</p>
                                <p class="radius-warning-notice" id="radius-warning-notice" hidden></p>
                            </div>

                            <div class="map-pin-status" id="map-pin-status" hidden>
                                <div class="pin-status-info">
                                    <span class="pin-status-title">Titik Pengantaran Terpasang</span>
                                    <span class="pin-coords" id="pin-coords-text">-6.39999, 107.47820</span>
                                    <div class="pin-status-links">
                                        <a href="#" target="_blank" rel="noopener noreferrer" class="pin-maps-link" id="pin-gmaps-preview">Buka Google Maps ↗</a>
                                        <button type="button" class="pin-fill-addr-btn" id="btn-fill-addr-from-pin" hidden>Isi ke alamat</button>
                                    </div>
                                </div>
                                <button type="button" class="pin-clear-btn" id="btn-clear-pin" aria-label="Hapus pin lokasi">Hapus</button>
                            </div>

                            <div class="manual-maps-wrap">
                                <label for="order-manual-maps" class="manual-maps-label">
                                    Atau tempel link Google Maps / koordinat manual <span class="optional-tag">(alternatif jika peta/GPS terkendala)</span>
                                </label>
                                <input type="text" id="order-manual-maps" class="modal-note-input" placeholder="Contoh: https://maps.google.com/?q=-6.4024,107.4608 atau -6.4024, 107.4608">
                            </div>
                        </div>
                    </div>

                    <div class="form-field">
                        <label for="order-customer-note" class="option-label">
                            Catatan Pesanan <span class="optional-tag">(opsional)</span>
                        </label>
                        <input type="text" id="order-customer-note" class="modal-note-input" placeholder="Contoh: sambal pisah semua, es sedikit, minta sendok" maxlength="180">
                    </div>

                    <div class="form-field">
                        <span class="option-label">Metode Pembayaran</span>
                        <div class="option-pills" id="cart-payment-pills">
                            <button type="button" class="option-pill active" data-payment="QRIS">QRIS</button>
                            <button type="button" class="option-pill" data-payment="DANA">DANA</button>
                            <button type="button" class="option-pill" data-payment="SEABANK">SeaBank</button>
                            <button type="button" class="option-pill" data-payment="Tunai">Tunai</button>
                        </div>
                        <div class="payment-detail-box" id="payment-detail-box" aria-live="polite"></div>
                    </div>

                    <div class="form-field">
                        <span class="option-label">Kirim ke WhatsApp SNACKER</span>
                        <div class="option-pills" id="cart-admin-pills">
                            <button type="button" class="option-pill active" data-wa="{{ $waPrimary }}">Admin 1 ({{ $waPrimaryDisp }})</button>
                            <button type="button" class="option-pill" data-wa="{{ $waSecondary }}">Admin 2 ({{ $waSecondaryDisp }})</button>
                        </div>
                    </div>
                </form>
            </div>

            <div class="cart-drawer-footer">
                <p class="cart-form-error" id="cart-form-error" role="alert" hidden></p>

                <div class="cart-cost-breakdown">
                    <div class="cost-row">
                        <span>Subtotal Menu (<span id="cart-drawer-item-count">0 item</span>)</span>
                        <strong id="cart-drawer-subtotal">Rp0</strong>
                    </div>
                    <div class="cost-row">
                        <span id="cart-drawer-ongkir-label">Ongkir Delivery</span>
                        <strong id="cart-drawer-ongkir-amount">Pin peta</strong>
                    </div>
                </div>

                <div class="cart-total-summary">
                    <span class="cart-total-label">Total Keseluruhan</span>
                    <strong class="cart-total-amount" id="cart-drawer-total">Rp0</strong>
                </div>

                <button type="button" class="btn btn-wa btn-full" id="cart-submit-wa-btn">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                    </svg>
                    <span>Kirim Pesanan ke WhatsApp</span>
                </button>
            </div>
        </div>

        <!-- ORDER CONFIRMATION VIEW -->
        <div class="cart-confirmation-view" id="cart-confirmation-view" hidden>
            <div class="cart-drawer-body confirmation-body">
                <div class="confirm-banner">
                    <span class="confirm-check" aria-hidden="true">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    </span>
                    <h4 class="confirm-title">Pesanan Siap Dikirim!</h4>
                    <p class="confirm-subtitle">
                        Tab WhatsApp telah dibuka dengan ringkasan pesanan Anda. Pastikan Anda menekan tombol <strong>Kirim</strong> di WhatsApp agar dapur SNACKER segera memproses pesanan.
                    </p>
                    <div class="confirm-meta-pills">
                        <span class="confirm-meta-pill" id="confirm-order-id">ID: SNK-0000</span>
                        <span class="confirm-meta-pill" id="confirm-order-time">-</span>
                    </div>
                </div>

                <div class="confirm-status-card" id="confirm-status-card">
                    <div class="confirm-status-head">
                        <span class="confirm-status-heading">Status Pesanan</span>
                        <span class="order-live-badge order-live-badge--baru" id="confirm-live-status-pill">Menunggu Konfirmasi Resto</span>
                    </div>
                    <div class="confirm-cancel-area" id="confirm-cancel-area">
                        <!-- Rendered dynamically by public/js/main.js -->
                    </div>
                </div>

                <div class="confirm-preview-card">
                    <div class="confirm-preview-head">
                        <span>Ringkasan Pesanan</span>
                        <button type="button" class="btn-copy-inline" id="confirm-copy-btn">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            <span>Salin Ringkasan Pesanan</span>
                        </button>
                    </div>
                    <pre class="confirm-summary-text" id="confirm-summary-preview"></pre>
                </div>
            </div>

            <div class="cart-drawer-footer confirm-footer-actions">
                <a href="#" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-full" id="confirm-reopen-wa">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                    </svg>
                    <span>Buka Ulang WhatsApp</span>
                </a>
                <div class="confirm-secondary-row">
                    <button type="button" class="btn btn-outline btn-full" id="confirm-refresh-status-btn">Cek Status Terbaru</button>
                    <button type="button" class="btn btn-primary btn-full" id="confirm-new-order-btn">Buat Pesanan Baru</button>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- =======================================================================
     DISCREET ADMIN LOGIN MODAL
     Triggered ONLY via Ctrl+Shift+A (Cmd+Shift+A on macOS) or 5 rapid taps
     within 2.5s on header SNACKER logo / footer "© SNACKER" text.
     ======================================================================= -->
<div class="modal-backdrop" id="admin-login-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title" hidden>
    <div class="modal-dialog admin-modal-dialog">
        <button type="button" class="modal-close-btn" id="close-admin-modal" aria-label="Tutup modal login admin">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        </button>

        <div class="admin-modal-header">
            <span class="admin-modal-logo">
                <img src="{{ asset('images/logo-snacker.png') }}" alt="Logo Waroeng SNACKER" class="brand-logo-img">
            </span>
            <span class="drawer-eyebrow">Area Pengelola</span>
            <h3 class="admin-modal-title" id="admin-modal-title">Login Admin SNACKER</h3>
            <p class="admin-modal-subtitle">Masuk dengan akun admin resmi untuk membuka dashboard pengelolaan.</p>
        </div>

        <form class="admin-login-form" id="admin-login-form" method="POST" action="{{ route('admin.login.submit') }}" novalidate>
            @csrf
            <div class="form-field">
                <label for="admin-username" class="option-label">Username atau Email</label>
                <input type="text" id="admin-username" name="username" class="modal-note-input" placeholder="Masukkan username atau email admin" autocomplete="username" required>
            </div>

            <div class="form-field">
                <label for="admin-password" class="option-label">Kata Sandi</label>
                <div class="admin-password-wrap">
                    <input type="password" id="admin-password" name="password" class="modal-note-input admin-password-input" placeholder="Masukkan kata sandi" autocomplete="current-password" required>
                    <button type="button" class="btn-toggle-pass" id="toggle-admin-password" aria-label="Tampilkan kata sandi" aria-pressed="false">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </button>
                </div>
            </div>

            <p class="cart-form-error admin-login-error" id="admin-login-error" role="alert" hidden></p>

            <button type="submit" class="btn btn-primary btn-full" id="admin-login-submit">
                <span>Masuk ke Dashboard</span>
            </button>

            <p class="admin-security-note">
                Verifikasi autentikasi dilakukan melalui server. Tekan <kbd>Esc</kbd> atau klik area luar untuk menutup.
            </p>
        </form>
    </div>
</div>

<!-- Subtle Toast Notification -->
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>

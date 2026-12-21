@php
    $waPrimary = $config['whatsappPrimary']['number'] ?? '6287741646989';
    $waPrimaryDisp = $config['whatsappPrimary']['display'] ?? '0877-4164-6989';
    $waSecondary = $config['whatsappSecondary']['number'] ?? '628977486801';
    $waSecondaryDisp = $config['whatsappSecondary']['display'] ?? '0897-7486-801';
    $mapsUrl = $config['RESTAURANT_MAPS_URL'] ?? 'https://maps.app.goo.gl/5pHACaWEuvPqSvpy7?g_st=ic';
    $hours = $config['hours'] ?? 'Setiap Hari · 10.00 – 22.00 WIB';
    $brandName = $config['brandName'] ?? 'SNACKER';
    $locationShort = $config['locationShort'] ?? 'Kotabaru, Cikampek';
@endphp

<!-- =======================================================================
     STRUCTURED FOOTER — INFO, LOKASI, PEMBAYARAN & KONTAK
     ======================================================================= -->
<footer class="site-footer" id="info-lokasi">
    <div class="container">
        <div class="footer-grid">
            <!-- Column 1: Brand & Story -->
            <div class="footer-col footer-brand-col">
                <div class="footer-logo">
                    <span class="brand-emblem brand-emblem-light">
                        <img src="{{ asset('images/logo-snacker.png') }}" alt="Logo Waroeng {{ $brandName }}" class="brand-logo-img">
                    </span>
                    <div>
                        <h2 class="footer-brand-name">{{ $brandName }}</h2>
                        <p class="footer-brand-sub">{{ $locationShort }}</p>
                    </div>
                </div>
                <p class="footer-desc">
                    Aneka hidangan rumahan, cemilan hangat, dan minuman segar buatan dapur SNACKER. Nikmati sajian favorit kapan pun Anda inginkan.
                </p>
                <div class="footer-payments">
                    <span class="footer-mini-label">Metode Pembayaran</span>
                    <div class="payment-pill-row">
                        <span class="payment-pill">QRIS</span>
                        <span class="payment-pill">DANA</span>
                        <span class="payment-pill">SEABANK</span>
                        <span class="payment-pill">Tunai</span>
                    </div>
                </div>
            </div>

            <!-- Column 2: Lokasi & Jam Operasional -->
            <div class="footer-col">
                <h3 class="footer-heading">Lokasi &amp; Jam Buka</h3>
                <ul class="footer-info-list">
                    <li>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                            <circle cx="12" cy="10" r="3"></circle>
                        </svg>
                        <div>
                            <strong>Wancimekar, Kotabaru, Cikampek</strong>
                            <span>Kec. Kota Baru, Karawang, Jawa Barat 41374 · <a href="{{ $mapsUrl }}" target="_blank" rel="noopener noreferrer" class="footer-maps-link">Buka Google Maps ↗</a></span>
                        </div>
                    </li>
                    <li>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                        <div>
                            <strong>Buka Setiap Hari</strong>
                            <span>{{ $hours }}</span>
                        </div>
                    </li>
                    <li>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="1" y="3" width="15" height="13"></rect>
                            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                            <circle cx="5.5" cy="18.5" r="2.5"></circle>
                            <circle cx="18.5" cy="18.5" r="2.5"></circle>
                        </svg>
                        <div>
                            <strong>Layanan Delivery Call</strong>
                            <span>Area Kotabaru, Cikampek &amp; sekitarnya</span>
                        </div>
                    </li>
                </ul>
            </div>

            <!-- Column 3: Kontak & Delivery Call -->
            <div class="footer-col">
                <h3 class="footer-heading">Delivery Call &amp; Kontak</h3>
                <div class="footer-contact-cards">
                    <a href="https://wa.me/{{ $waPrimary }}?text=Halo%20SNACKER%20Kotabaru%2C%20saya%20ingin%20bertanya%20atau%20memesan%20menu."
                       target="_blank" rel="noopener noreferrer" class="footer-contact-link">
                        <span class="contact-role">WhatsApp Admin 1</span>
                        <strong class="contact-num">{{ $waPrimaryDisp }}</strong>
                    </a>
                    <a href="https://wa.me/{{ $waSecondary }}?text=Halo%20SNACKER%20Kotabaru%2C%20saya%20ingin%20bertanya%20atau%20memesan%20menu."
                       target="_blank" rel="noopener noreferrer" class="footer-contact-link">
                        <span class="contact-role">WhatsApp Admin 2</span>
                        <strong class="contact-num">{{ $waSecondaryDisp }}</strong>
                    </a>
                </div>
                <a href="https://wa.me/{{ $waPrimary }}?text=Halo%20SNACKER%20Kotabaru%2C%20saya%20ingin%20memesan%20menu."
                   target="_blank" rel="noopener noreferrer"
                   class="btn btn-wa footer-cta-btn">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                    </svg>
                    <span>Pesan Sekarang via WhatsApp</span>
                </a>
            </div>
        </div>

        <div class="footer-bottom">
            <p><span id="footer-brand-trigger" class="secret-brand-trigger">&copy; {{ date('Y') }} {{ $brandName }}</span> · {{ $locationShort }}. Seluruh hak cipta dilindungi.</p>
            <div class="footer-bottom-links">
                <a href="#top">Kembali ke Atas</a>
                <span aria-hidden="true">·</span>
                <a href="#menu">Daftar Menu</a>
                <span aria-hidden="true">·</span>
                <a href="#best-seller">Best Seller</a>
            </div>
        </div>
    </div>
</footer>

@extends('layouts.admin')

@section('title', 'Admin Dashboard — Waroeng SNACKER')

@section('content')
    <header class="admin-topbar">
        <div class="admin-container topbar-inner">
            <div class="brand-group">
                <span class="brand-logo"><img src="{{ asset('images/logo-snacker.png') }}" alt="SNACKER"></span>
                <div>
                    <strong class="brand-title">SNACKER Admin</strong>
                    <span class="brand-sub">Halo, <span id="topbar-admin-name">{{ $admin->name }}</span></span>
                </div>
            </div>
            <div class="topbar-actions">
                <a href="{{ route('storefront.index') }}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Lihat Menu Publik ↗</a>
                <form method="POST" action="{{ route('admin.logout') }}" id="logout-form" style="display:inline;">
                    @csrf
                    <button type="submit" class="btn btn-danger-soft" id="btn-logout">Keluar</button>
                </form>
            </div>
        </div>
    </header>

    <main class="admin-container admin-main">
        <!-- Overview Stats -->
        <section class="stats-grid" aria-label="Ringkasan">
            <div class="stat-card">
                <span class="stat-label">Total Menu</span>
                <strong class="stat-value" id="stat-total-menu">0</strong>
            </div>
            <div class="stat-card">
                <span class="stat-label">Menu Tersedia</span>
                <strong class="stat-value" id="stat-active-menu">0</strong>
            </div>
            <div class="stat-card">
                <span class="stat-label">Best Seller</span>
                <strong class="stat-value" id="stat-bestseller">0</strong>
            </div>
            <div class="stat-card">
                <span class="stat-label">Pesanan Tercatat</span>
                <strong class="stat-value" id="stat-orders">0</strong>
            </div>
        </section>

        <!-- Navigation Tabs -->
        <nav class="admin-tabs" role="tablist">
            <button type="button" class="tab-pill active" data-tab="menu" role="tab" aria-selected="true">Kelola Menu</button>
            <button type="button" class="tab-pill" data-tab="orders" role="tab" aria-selected="false">Pesanan Masuk</button>
            <button type="button" class="tab-pill" data-tab="settings" role="tab" aria-selected="false">Pengaturan Resto &amp; Pembayaran</button>
            <button type="button" class="tab-pill" data-tab="account" role="tab" aria-selected="false">Akun Admin</button>
        </nav>

        <!-- TAB 1: KELOLA MENU -->
        <section class="tab-panel" id="panel-menu">
            <div class="panel-toolbar">
                <div class="toolbar-filters">
                    <input type="search" id="admin-menu-search" class="input" placeholder="Cari nama menu...">
                    <select id="admin-menu-cat-filter" class="input">
                        <option value="semua">Semua Kategori</option>
                        <option value="makanan">Makanan</option>
                        <option value="cemilan">Cemilan</option>
                        <option value="minuman">Minuman</option>
                    </select>
                </div>
                <div class="toolbar-actions">
                    <button type="button" class="btn btn-outline" id="btn-open-export-modal">Download Daftar Menu</button>
                    <button type="button" class="btn btn-primary" id="btn-add-menu">+ Tambah Menu Baru</button>
                </div>
            </div>

            <div class="table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Menu</th>
                            <th>Kategori</th>
                            <th>Harga</th>
                            <th>Badge</th>
                            <th>Tersedia</th>
                            <th>Best Seller</th>
                            <th class="col-actions">Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="admin-menu-tbody">
                        <tr><td colspan="7" class="empty-cell">Memuat daftar menu...</td></tr>
                    </tbody>
                </table>
            </div>
        </section>

        <!-- TAB 2: PESANAN MASUK -->
        <section class="tab-panel" id="panel-orders" hidden>
            <div class="panel-toolbar">
                <div>
                    <h2 class="panel-heading">Riwayat Pesanan Masuk</h2>
                    <p class="panel-desc">Pesanan otomatis tercatat setiap kali pelanggan menekan "Kirim Pesanan ke WhatsApp".</p>
                </div>
                <button type="button" class="btn btn-outline" id="btn-refresh-orders">Muat Ulang</button>
            </div>
            <div id="admin-orders-list" class="orders-list">
                <p class="empty-cell">Memuat data pesanan...</p>
            </div>
        </section>

        <!-- TAB 3: PENGATURAN RESTO, ONGKIR & PEMBAYARAN -->
        <section class="tab-panel" id="panel-settings" hidden>
            <form id="admin-settings-form" class="settings-form" enctype="multipart/form-data">
                @csrf
                <div class="card-block">
                    <h2 class="panel-heading">Informasi Restoran &amp; WhatsApp</h2>
                    <div class="form-grid-2">
                        <div class="field">
                            <label for="set-brand-name">Nama Restoran</label>
                            <input type="text" id="set-brand-name" name="brand_name" class="input" required>
                        </div>
                        <div class="field">
                            <label for="set-hours">Jam Operasional</label>
                            <input type="text" id="set-hours" name="hours" class="input">
                        </div>
                        <div class="field">
                            <label for="set-loc-short">Lokasi Singkat</label>
                            <input type="text" id="set-loc-short" name="location_short" class="input">
                        </div>
                        <div class="field">
                            <label for="set-loc-full">Alamat Lengkap Resto</label>
                            <input type="text" id="set-loc-full" name="location_full" class="input">
                        </div>
                        <div class="field">
                            <label for="set-wa-primary">WhatsApp Utama (628xxx)</label>
                            <input type="text" id="set-wa-primary" name="restaurant_whatsapp" class="input" required>
                        </div>
                        <div class="field">
                            <label for="set-wa-primary-disp">Tampilan Nomor Admin 1</label>
                            <input type="text" id="set-wa-primary-disp" name="whatsapp_primary_display" class="input">
                        </div>
                        <div class="field">
                            <label for="set-wa-secondary">WhatsApp Admin 2 (628xxx)</label>
                            <input type="text" id="set-wa-secondary" name="whatsapp_secondary" class="input">
                        </div>
                        <div class="field">
                            <label for="set-wa-secondary-disp">Tampilan Nomor Admin 2</label>
                            <input type="text" id="set-wa-secondary-disp" name="whatsapp_secondary_display" class="input">
                        </div>
                    </div>
                </div>

                <div class="card-block">
                    <h2 class="panel-heading">Titik Koordinat Resto &amp; Tarif Ongkir</h2>
                    <div class="form-grid-3">
                        <div class="field">
                            <label for="set-lat">Latitude Resto</label>
                            <input type="text" id="set-lat" name="restaurant_lat" class="input">
                        </div>
                        <div class="field">
                            <label for="set-lng">Longitude Resto</label>
                            <input type="text" id="set-lng" name="restaurant_lng" class="input">
                        </div>
                        <div class="field">
                            <label for="set-maps-url">Link Google Maps Resto</label>
                            <input type="url" id="set-maps-url" name="restaurant_maps_url" class="input">
                        </div>
                        <div class="field">
                            <label for="set-base-km">Jarak Dasar (km)</label>
                            <input type="number" step="0.1" id="set-base-km" name="delivery_base_km" class="input">
                        </div>
                        <div class="field">
                            <label for="set-base-fee">Ongkir Dasar (Rp)</label>
                            <input type="number" step="500" id="set-base-fee" name="delivery_base_fee" class="input">
                        </div>
                        <div class="field">
                            <label for="set-extra-fee">Tambahan per km (Rp)</label>
                            <input type="number" step="500" id="set-extra-fee" name="delivery_extra_fee" class="input">
                        </div>
                        <div class="field">
                            <label for="set-max-radius">Radius Peringatan (km)</label>
                            <input type="number" step="0.5" id="set-max-radius" name="delivery_max_radius_km" class="input">
                        </div>
                    </div>
                </div>

                <div class="card-block">
                    <h2 class="panel-heading">Metode Pembayaran (QRIS, DANA, SeaBank)</h2>
                    <div class="form-grid-2">
                        <div class="field">
                            <label for="set-dana-num">Nomor DANA</label>
                            <input type="text" id="set-dana-num" name="payment_dana_number" class="input">
                        </div>
                        <div class="field">
                            <label for="set-dana-name">Atas Nama DANA</label>
                            <input type="text" id="set-dana-name" name="payment_dana_name" class="input">
                        </div>
                        <div class="field">
                            <label for="set-seabank-num">Nomor Rekening SeaBank</label>
                            <input type="text" id="set-seabank-num" name="payment_seabank_number" class="input">
                        </div>
                        <div class="field">
                            <label for="set-seabank-name">Atas Nama SeaBank</label>
                            <input type="text" id="set-seabank-name" name="payment_seabank_name" class="input">
                        </div>
                        <div class="field">
                            <label for="set-qris-merchant">Nama Merchant QRIS</label>
                            <input type="text" id="set-qris-merchant" name="payment_qris_merchant" class="input">
                        </div>
                        <div class="field">
                            <label for="set-qris-nmid">NMID QRIS</label>
                            <input type="text" id="set-qris-nmid" name="payment_qris_nmid" class="input">
                        </div>
                        <div class="field field-span-2">
                            <label for="set-qris-file">Ganti Gambar QRIS (JPG/PNG/WEBP, maks 5MB)</label>
                            <div class="upload-preview-row">
                                <img id="set-qris-preview" src="{{ $qrisPreviewUrl }}" alt="Preview QRIS" class="qris-thumb">
                                <input type="file" id="set-qris-file" name="qris_file" accept="image/jpeg,image/png,image/webp" class="input">
                            </div>
                        </div>
                    </div>
                </div>

                <div class="form-actions-bar">
                    <button type="submit" class="btn btn-primary" id="btn-save-settings">Simpan Semua Pengaturan</button>
                </div>
            </form>
        </section>

        <!-- TAB 4: AKUN ADMIN -->
        <section class="tab-panel" id="panel-account" hidden>
            <form id="admin-account-form" class="card-block account-card">
                @csrf
                <h2 class="panel-heading">Profil &amp; Keamanan Akun Admin</h2>
                <p class="panel-desc">Ubah username, email, atau kata sandi akun admin Anda di sini.</p>

                <div class="form-grid-2" style="margin-top:1rem;">
                    <div class="field">
                        <label for="acc-name">Nama Tampilan</label>
                        <input type="text" id="acc-name" class="input" value="{{ $admin->name }}" required>
                    </div>
                    <div class="field">
                        <label for="acc-username">Username Login</label>
                        <input type="text" id="acc-username" class="input" value="{{ $admin->username }}" required>
                    </div>
                    <div class="field field-span-2">
                        <label for="acc-email">Email Admin</label>
                        <input type="email" id="acc-email" class="input" value="{{ $admin->email }}" required>
                    </div>
                    <div class="field">
                        <label for="acc-current-pw">Kata Sandi Saat Ini (wajib jika ganti sandi)</label>
                        <input type="password" id="acc-current-pw" class="input" autocomplete="current-password">
                    </div>
                    <div class="field">
                        <label for="acc-new-pw">Kata Sandi Baru (kosongkan jika tidak diganti)</label>
                        <input type="password" id="acc-new-pw" class="input" autocomplete="new-password" placeholder="Minimal 6 karakter">
                    </div>
                </div>

                <div class="form-actions-bar" style="margin-top:1.1rem;">
                    <button type="submit" class="btn btn-primary" id="btn-save-account">Simpan Perubahan Akun</button>
                </div>
            </form>
        </section>
    </main>

    <!-- MODAL TAMBAH / EDIT MENU -->
    <div class="modal-backdrop" id="menu-editor-modal" role="dialog" aria-modal="true" hidden>
        <div class="modal-box">
            <div class="modal-head">
                <h3 id="menu-modal-title">Tambah Menu Baru</h3>
                <button type="button" class="close-x" id="close-menu-modal" aria-label="Tutup">&times;</button>
            </div>
            <form id="menu-editor-form" enctype="multipart/form-data">
                @csrf
                <input type="hidden" id="edit-id" name="id" value="0">
                <input type="hidden" id="edit-image-current" name="image" value="">

                <div class="modal-body-scroll">
                    <div class="form-grid-2">
                        <div class="field field-span-2">
                            <label for="edit-name">Nama Menu *</label>
                            <input type="text" id="edit-name" name="name" class="input" required placeholder="Contoh: Ayam Bakar + Nasi">
                        </div>
                        <div class="field">
                            <label for="edit-category">Kategori *</label>
                            <select id="edit-category" name="category" class="input">
                                <option value="makanan">Makanan</option>
                                <option value="cemilan">Cemilan</option>
                                <option value="minuman">Minuman</option>
                            </select>
                        </div>
                        <div class="field">
                            <label for="edit-price">Harga (Rp) *</label>
                            <input type="number" id="edit-price" name="price" class="input" min="0" step="500" required placeholder="15000">
                        </div>
                        <div class="field">
                            <label for="edit-badge">Badge (Opsional)</label>
                            <select id="edit-badge" name="badge" class="input">
                                <option value="">Tanpa Badge</option>
                                <option value="Best Seller">Best Seller</option>
                                <option value="Pedas">Pedas</option>
                                <option value="Favorit">Favorit</option>
                                <option value="Baru">Baru</option>
                            </select>
                        </div>
                        <div class="field">
                            <label for="edit-options-type">Pilihan Varian</label>
                            <select id="edit-options-type" name="options_type" class="input">
                                <option value="none">Tidak ada pilihan</option>
                                <option value="pedas">Tingkat Pedas</option>
                                <option value="sambal">Pilihan Sambal</option>
                                <option value="suhu">Dingin (Es) / Hangat</option>
                                <option value="gula">Tingkat Manis / Gula</option>
                                <option value="suhu_botol">Dingin / Biasa (Botol)</option>
                            </select>
                        </div>
                        <div class="field field-span-2">
                            <label for="edit-description">Deskripsi Simpel (Opsional)</label>
                            <textarea id="edit-description" name="description" class="input" rows="2" placeholder="Contoh: Ayam bakar kecap dengan nasi, sambal, dan lalapan."></textarea>
                        </div>
                        <div class="field field-span-2">
                            <label for="edit-image-file">Upload Foto Menu (JPG/PNG/WEBP, otomatis dioptimalkan &amp; tersimpan permanen di database)</label>
                            <div class="upload-preview-row">
                                <img id="edit-image-preview" src="{{ asset('images/menu-placeholder.svg') }}" alt="Preview Menu" class="menu-preview-thumb">
                                <input type="file" id="edit-image-file" name="image_file" accept="image/*" class="input">
                            </div>
                        </div>
                        <div class="field">
                            <label for="edit-sort-order">Urutan Tampil</label>
                            <input type="number" id="edit-sort-order" name="sort_order" class="input" min="0" value="0">
                        </div>
                        <div class="field checkbox-stack">
                            <label class="check-row"><input type="checkbox" id="edit-is-available" name="is_available" value="1" checked> Tersedia di Menu Publik</label>
                            <label class="check-row"><input type="checkbox" id="edit-is-bestseller" name="is_best_seller" value="1"> Tampilkan di Bagian Best Seller</label>
                        </div>
                    </div>
                </div>

                <div class="modal-foot">
                    <button type="button" class="btn btn-outline" id="cancel-menu-modal">Batal</button>
                    <button type="submit" class="btn btn-primary" id="btn-submit-menu">Simpan Menu</button>
                </div>
            </form>
        </div>
    </div>

    <!-- MODAL DOWNLOAD DAFTAR MENU (PDF / GAMBAR) -->
    <div class="modal-backdrop" id="menu-export-modal" role="dialog" aria-modal="true" aria-labelledby="export-modal-title" hidden>
        <div class="modal-box modal-box--wide">
            <div class="modal-head">
                <div>
                    <h3 id="export-modal-title">Download Daftar Menu Resto</h3>
                    <p class="modal-head-sub">Otomatis mengikuti menu terbaru, harga, nomor WhatsApp, dan metode pembayaran.</p>
                </div>
                <button type="button" class="close-x" id="close-export-modal" aria-label="Tutup">&times;</button>
            </div>

            <div class="modal-body-scroll export-modal-body">
                <div class="export-controls-col">
                    <div class="export-block">
                        <span class="export-block-title">1. Download Lengkap (Semua Jenis)</span>
                        <p class="export-block-desc">Berisi seluruh menu Makanan, Cemilan, dan Minuman lengkap dalam 3 bagian terpisah agar rapi dan tidak penuh.</p>
                        <div class="export-full-actions">
                            <button type="button" class="btn btn-primary btn-export-action" data-export-action="all-pdf">Download PDF Lengkap (3 Bagian)</button>
                            <button type="button" class="btn btn-outline btn-export-action" data-export-action="all-png">Download 3 Gambar Terpisah (PNG)</button>
                        </div>
                    </div>

                    <div class="export-block">
                        <span class="export-block-title">2. Download Terpisah (Satu per Satu)</span>
                        <div class="export-cat-list">
                            <div class="export-cat-row">
                                <div>
                                    <strong>Menu Makanan</strong>
                                    <small id="export-count-makanan">0 menu</small>
                                </div>
                                <div class="action-pair">
                                    <button type="button" class="btn btn-outline btn-sm btn-export-action" data-export-action="cat-png" data-export-cat="makanan">Gambar PNG</button>
                                    <button type="button" class="btn btn-primary btn-sm btn-export-action" data-export-action="cat-pdf" data-export-cat="makanan">PDF</button>
                                </div>
                            </div>
                            <div class="export-cat-row">
                                <div>
                                    <strong>Menu Cemilan</strong>
                                    <small id="export-count-cemilan">0 menu</small>
                                </div>
                                <div class="action-pair">
                                    <button type="button" class="btn btn-outline btn-sm btn-export-action" data-export-action="cat-png" data-export-cat="cemilan">Gambar PNG</button>
                                    <button type="button" class="btn btn-primary btn-sm btn-export-action" data-export-action="cat-pdf" data-export-cat="cemilan">PDF</button>
                                </div>
                            </div>
                            <div class="export-cat-row">
                                <div>
                                    <strong>Menu Minuman</strong>
                                    <small id="export-count-minuman">0 menu</small>
                                </div>
                                <div class="action-pair">
                                    <button type="button" class="btn btn-outline btn-sm btn-export-action" data-export-action="cat-png" data-export-cat="minuman">Gambar PNG</button>
                                    <button type="button" class="btn btn-primary btn-sm btn-export-action" data-export-action="cat-pdf" data-export-cat="minuman">PDF</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <label class="check-row export-option-check">
                        <input type="checkbox" id="export-include-unavailable">
                        <span>Sertakan menu yang sedang habis</span>
                    </label>
                </div>

                <div class="export-preview-col">
                    <div class="export-preview-bar">
                        <div class="export-preview-tabs" role="tablist" aria-label="Pratinjau kategori poster menu">
                            <button type="button" class="export-tab-btn active" data-preview-cat="makanan">Makanan</button>
                            <button type="button" class="export-tab-btn" data-preview-cat="cemilan">Cemilan</button>
                            <button type="button" class="export-tab-btn" data-preview-cat="minuman">Minuman</button>
                        </div>
                        <span class="export-preview-hint">Pratinjau Langsung</span>
                    </div>
                    <div class="export-preview-stage" id="export-preview-stage">
                        <p class="export-preview-loading">Menyiapkan pratinjau daftar menu...</p>
                    </div>
                </div>
            </div>

            <div class="modal-foot">
                <button type="button" class="btn btn-outline" id="btn-close-export-footer">Tutup</button>
            </div>
        </div>
    </div>

    <div class="admin-toast" id="admin-toast" hidden></div>
@endsection

@push('scripts')
    <script>
        window.SNACKER_ADMIN_ROUTES = {
            menusIndex: @json(route('admin.menus.index', [], false)),
            menusStore: @json(route('admin.menus.store', [], false)),
            menusBase: @json(url('/admin/menus')),
            ordersIndex: @json(route('admin.orders.index', [], false)),
            ordersBase: @json(url('/admin/orders')),
            settingsIndex: @json(route('admin.settings.index', [], false)),
            settingsUpdate: @json(route('admin.settings.update', [], false)),
            accountUpdate: @json(route('admin.account.update', [], false)),
            loginUrl: @json(route('admin.login', [], false)),
            placeholderImage: @json(asset('images/menu-placeholder.svg')),
            logoUrl: @json(asset('images/logo-snacker.png')),
            qrisFallbackUrl: @json(asset('images/qris-snacker.jpg')),
        };
    </script>
    <script src="{{ asset('js/menu-poster-export.js') }}?v=20261222c"></script>
    <script src="{{ asset('js/admin.js') }}?v=20261222c"></script>
@endpush

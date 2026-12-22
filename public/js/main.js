/**
 * SNACKER Digital Menu, Distance-Based Ongkir & WhatsApp Ordering Controller
 * Features:
 * - Category filtering, live search, Best Seller showcase
 * - Per-item quantity controls on cards & quick-view modal with live subtotals
 * - Delivery ("Pesan Antar") vs Pickup ("Ambil di Tempat") toggle
 * - Interactive Leaflet + OpenStreetMap picker anchored to SNACKER Resto origin (Wancimekar, Kotabaru)
 * - Automatic distance calculation (OSRM road routing with Haversine × 1.25 road-winding fallback)
 * - Tiered delivery fee (Rp5.000 for 0–2 km + Rp3.000/km above 2 km, rounded up to Rp1.000; Rp0 for Pickup)
 * - Structured Indonesian WhatsApp order dispatch + on-screen confirmation & copy summary
 */
(() => {
    "use strict";

    const CONFIG = window.SNACKER_CONFIG || {};
    const CATEGORIES = window.SNACKER_CATEGORIES || [];
    let MENU_ITEMS = Array.isArray(window.SNACKER_MENU) ? window.SNACKER_MENU.slice() : [];

    let DEFAULT_WA_NUMBER =
        CONFIG.restaurantWhatsApp ||
        (CONFIG.whatsappPrimary && CONFIG.whatsappPrimary.number) ||
        "6287741646989";

    const ORIGIN = {
        name: (CONFIG.restaurantOrigin && CONFIG.restaurantOrigin.name) || "SNACKER Resto Online",
        address: (CONFIG.restaurantOrigin && CONFIG.restaurantOrigin.address) || "Wancimekar, Kec. Kota Baru, Cikampek, Karawang, Jawa Barat 41374",
        lat: typeof CONFIG.RESTAURANT_LAT === "number" ? CONFIG.RESTAURANT_LAT : -6.399987,
        lng: typeof CONFIG.RESTAURANT_LNG === "number" ? CONFIG.RESTAURANT_LNG : 107.478203,
        mapsUrl: CONFIG.RESTAURANT_MAPS_URL || "https://maps.app.goo.gl/5pHACaWEuvPqSvpy7?g_st=ic"
    };

    const PRICING = Object.assign(
        {
            baseKm: 2.0,
            baseFee: 5000,
            perAdditionalKmFee: 3000,
            roundingUnit: 1000,
            roadWindingFactor: 1.25,
            maxAutoRadiusKm: 10.0
        },
        CONFIG.deliveryPricing || {}
    );

    const MAP_CONFIG = {
        lat: (CONFIG.map && CONFIG.map.defaultCenter && CONFIG.map.defaultCenter.lat) || ORIGIN.lat,
        lng: (CONFIG.map && CONFIG.map.defaultCenter && CONFIG.map.defaultCenter.lng) || ORIGIN.lng,
        zoom: (CONFIG.map && CONFIG.map.defaultZoom) || 15,
        searchBias: (CONFIG.map && CONFIG.map.searchBias) || "Kotabaru Cikampek Karawang"
    };

    /**
     * Discreet Admin Access Configuration
     * - Desktop shortcut : Ctrl + Shift + A (Windows/Linux) or Cmd + Shift + A (macOS)
     * - Mobile gesture   : Tap the header SNACKER logo OR footer "© 2026 SNACKER"
     *                      5 times rapidly within 2.5 seconds (2500ms).
     * - Security         : Never bypasses server-side authentication. Only opens the
     *                      login modal or redirects to the protected dashboard route
     *                      when an active authenticated session is confirmed.
     */
    const ADMIN_CONFIG = {
        loginUrl: (CONFIG.admin && CONFIG.admin.loginUrl) || "/admin/login",
        dashboardUrl: (CONFIG.admin && CONFIG.admin.dashboardUrl) || "/admin/dashboard",
        sessionCheckUrl: (CONFIG.admin && CONFIG.admin.sessionCheckUrl) || "/admin/session",
        shortcutKey: ((CONFIG.admin && CONFIG.admin.shortcut && CONFIG.admin.shortcut.key) || "a").toLowerCase(),
        requiredTaps: (CONFIG.admin && CONFIG.admin.secretTap && CONFIG.admin.secretTap.requiredTaps) || 5,
        tapWindowMs: (CONFIG.admin && CONFIG.admin.secretTap && CONFIG.admin.secretTap.windowMs) || 2500
    };

    const API_URLS = {
        bootstrap: (CONFIG.api && CONFIG.api.bootstrapUrl) || "/api/bootstrap",
        orders: (CONFIG.api && CONFIG.api.ordersUrl) || "/api/orders"
    };

    const PLACEHOLDER_IMG = CONFIG.placeholderImage || "/images/menu-placeholder.svg";
    const LOGO_IMG = CONFIG.logoUrl || "/images/logo-snacker.png";

    const OPTION_PRESETS = {
        pedas: {
            label: "Pilih Tingkat Pedas",
            choices: ["Tidak Pedas", "Sedang", "Pedas", "Extra Pedas"],
            defaultIndex: 1
        },
        sambal: {
            label: "Pilihan Sambal",
            choices: ["Sambal Normal", "Sambal Pisah", "Tanpa Sambal"],
            defaultIndex: 0
        },
        suhu: {
            label: "Pilih Penyajian",
            choices: ["Dingin (Es)", "Hangat"],
            defaultIndex: 0
        },
        gula: {
            label: "Tingkat Manis",
            choices: ["Gula Normal", "Sedikit Gula", "Tanpa Gula"],
            defaultIndex: 0
        },
        suhu_botol: {
            label: "Kondisi Minuman",
            choices: ["Dingin", "Biasa (Suhu Ruang)"],
            defaultIndex: 0
        }
    };

    const CATEGORY_LABELS = {
        makanan: "Makanan",
        cemilan: "Cemilan",
        minuman: "Minuman"
    };

    const CART_STORAGE_KEY = "snacker_order_cart_v1";
    const CUSTOMER_STORAGE_KEY = "snacker_customer_draft_v2";
    const ACTIVE_ORDER_STORAGE_KEY = "snacker_active_order_v1";

    // Application State
    const state = {
        activeCategory: "semua",
        searchQuery: "",
        cart: loadStorage(CART_STORAGE_KEY, []),
        orderType: "delivery", // "delivery" | "pickup"
        modalItem: null,
        modalOption: "",
        modalQty: 1,
        selectedPayment: "QRIS",
        selectedWaNumber: DEFAULT_WA_NUMBER,
        location: null, // { lat, lng, mapsUrl, geocodedAddress }
        deliveryDistanceKm: null,
        deliveryDistanceMethod: "",
        routeRequestSeq: 0,
        lastOrder: null, // { id, token, timestamp, message, waUrl, waNumber, statusData }
        orderSavePromise: null,
        statusPollTimer: null,
        cancelFormOpen: false,
        map: null,
        originMarker: null,
        customerMarker: null,
        routeLayer: null,
        mapTileErrors: 0,
        adminCheckInFlight: false,
        toastTimer: null
    };

    // DOM References
    const dom = {
        header: document.querySelector(".site-header"),
        mobileToggle: document.getElementById("mobile-menu-toggle"),
        mobileDrawer: document.getElementById("mobile-nav-drawer"),
        headerOrderStatusBtn: document.getElementById("header-order-status-btn"),
        headerOrderStatusLabel: document.getElementById("header-order-status-label"),
        headerCartBtn: document.getElementById("header-cart-btn"),
        headerCartCount: document.getElementById("header-cart-count"),
        heroFeaturedTrigger: document.getElementById("hero-featured-trigger"),

        bestsellerGrid: document.getElementById("bestseller-grid"),
        categoryPills: document.getElementById("category-pills"),
        searchInput: document.getElementById("menu-search-input"),
        searchClearBtn: document.getElementById("search-clear-btn"),
        menuCountIndicator: document.getElementById("menu-count-indicator"),
        menuCatalog: document.getElementById("menu-catalog"),
        menuEmptyState: document.getElementById("menu-empty-state"),
        resetFilterBtn: document.getElementById("reset-filter-btn"),

        floatingCartBar: document.getElementById("floating-cart-bar"),
        floatingCartCount: document.getElementById("floating-cart-count"),
        floatingCartTotal: document.getElementById("floating-cart-total"),
        openCartDrawerBtn: document.getElementById("open-cart-drawer-btn"),

        itemModal: document.getElementById("item-modal"),
        closeItemModal: document.getElementById("close-item-modal"),
        modalItemImage: document.getElementById("modal-item-image"),
        modalItemCategory: document.getElementById("modal-item-category"),
        modalItemBadge: document.getElementById("modal-item-badge"),
        modalItemTitle: document.getElementById("modal-item-title"),
        modalItemPrice: document.getElementById("modal-item-price"),
        modalItemDesc: document.getElementById("modal-item-desc"),
        modalOptionGroup: document.getElementById("modal-option-group"),
        modalOptionLabel: document.getElementById("modal-option-label"),
        modalOptionPills: document.getElementById("modal-option-pills"),
        modalItemNote: document.getElementById("modal-item-note"),
        modalQtyMinus: document.getElementById("modal-qty-minus"),
        modalQtyValue: document.getElementById("modal-qty-value"),
        modalQtyPlus: document.getElementById("modal-qty-plus"),
        modalAddToCart: document.getElementById("modal-add-to-cart"),
        modalAddSubtotal: document.getElementById("modal-add-subtotal"),
        modalDirectWa: document.getElementById("modal-direct-wa"),

        cartDrawer: document.getElementById("cart-drawer"),
        cartDrawerEyebrow: document.getElementById("cart-drawer-eyebrow"),
        cartDrawerTitle: document.getElementById("cart-drawer-title"),
        closeCartDrawer: document.getElementById("close-cart-drawer"),
        cartActiveView: document.getElementById("cart-active-view"),
        cartConfirmationView: document.getElementById("cart-confirmation-view"),
        cartItemsList: document.getElementById("cart-items-list"),
        cartCheckoutForm: document.getElementById("cart-checkout-form"),

        orderTypeToggle: document.getElementById("order-type-toggle"),
        pickupInfoCard: document.getElementById("pickup-info-card"),
        deliveryFieldsGroup: document.getElementById("delivery-fields-group"),

        orderCustomerName: document.getElementById("order-customer-name"),
        errorCustomerName: document.getElementById("error-customer-name"),
        orderCustomerAddress: document.getElementById("order-customer-address"),
        errorCustomerAddress: document.getElementById("error-customer-address"),
        orderCustomerNote: document.getElementById("order-customer-note"),
        orderManualMaps: document.getElementById("order-manual-maps"),
        mapPickerBlock: document.getElementById("map-picker-block"),
        errorDeliveryLocation: document.getElementById("error-delivery-location"),

        btnUseMyLocation: document.getElementById("btn-use-my-location"),
        mapSearchInput: document.getElementById("map-search-input"),
        btnMapSearch: document.getElementById("btn-map-search"),
        mapSearchResults: document.getElementById("map-search-results"),
        mapFrame: document.getElementById("map-frame"),
        orderMapCanvas: document.getElementById("order-map-canvas"),
        mapFallbackNotice: document.getElementById("map-fallback-notice"),

        deliveryDistanceCard: document.getElementById("delivery-distance-card"),
        distanceDetectedText: document.getElementById("distance-detected-text"),
        distanceMethodTag: document.getElementById("distance-method-tag"),
        distanceFeeText: document.getElementById("distance-fee-text"),
        radiusWarningNotice: document.getElementById("radius-warning-notice"),

        mapPinStatus: document.getElementById("map-pin-status"),
        pinCoordsText: document.getElementById("pin-coords-text"),
        pinGmapsPreview: document.getElementById("pin-gmaps-preview"),
        btnFillAddrFromPin: document.getElementById("btn-fill-addr-from-pin"),
        btnClearPin: document.getElementById("btn-clear-pin"),

        cartPaymentPills: document.getElementById("cart-payment-pills"),
        paymentDetailBox: document.getElementById("payment-detail-box"),
        cartAdminPills: document.getElementById("cart-admin-pills"),
        cartFormError: document.getElementById("cart-form-error"),
        cartDrawerItemCount: document.getElementById("cart-drawer-item-count"),
        cartDrawerSubtotal: document.getElementById("cart-drawer-subtotal"),
        cartDrawerOngkirLabel: document.getElementById("cart-drawer-ongkir-label"),
        cartDrawerOngkirAmount: document.getElementById("cart-drawer-ongkir-amount"),
        cartDrawerTotal: document.getElementById("cart-drawer-total"),
        clearCartBtn: document.getElementById("clear-cart-btn"),
        cartSubmitWaBtn: document.getElementById("cart-submit-wa-btn"),

        confirmOrderId: document.getElementById("confirm-order-id"),
        confirmOrderTime: document.getElementById("confirm-order-time"),
        confirmStatusCard: document.getElementById("confirm-status-card"),
        confirmLiveStatusPill: document.getElementById("confirm-live-status-pill"),
        confirmCancelArea: document.getElementById("confirm-cancel-area"),
        confirmSummaryPreview: document.getElementById("confirm-summary-preview"),
        confirmCopyBtn: document.getElementById("confirm-copy-btn"),
        confirmReopenWa: document.getElementById("confirm-reopen-wa"),
        confirmRefreshStatusBtn: document.getElementById("confirm-refresh-status-btn"),
        confirmNewOrderBtn: document.getElementById("confirm-new-order-btn"),

        headerBrandTrigger: document.getElementById("header-brand-trigger"),
        footerBrandTrigger: document.getElementById("footer-brand-trigger"),
        adminLoginModal: document.getElementById("admin-login-modal"),
        closeAdminModal: document.getElementById("close-admin-modal"),
        adminLoginForm: document.getElementById("admin-login-form"),
        adminUsername: document.getElementById("admin-username"),
        adminPassword: document.getElementById("admin-password"),
        toggleAdminPassword: document.getElementById("toggle-admin-password"),
        adminLoginError: document.getElementById("admin-login-error"),
        adminLoginSubmit: document.getElementById("admin-login-submit"),

        toast: document.getElementById("toast")
    };

    // =========================================================================
    // Utilities & Persistence
    // =========================================================================
    function formatRupiah(amount) {
        return `Rp${new Intl.NumberFormat("id-ID").format(amount)}`;
    }

    function formatKm(km) {
        return km.toFixed(1).replace(".", ",");
    }

    function escapeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function loadStorage(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed ?? fallback;
        } catch (_) {
            return fallback;
        }
    }

    function saveStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (_) {
            // Safely ignore when storage is unavailable
        }
    }

    function saveCustomerDraft() {
        saveStorage(CUSTOMER_STORAGE_KEY, {
            orderType: state.orderType,
            name: dom.orderCustomerName ? dom.orderCustomerName.value : "",
            address: dom.orderCustomerAddress ? dom.orderCustomerAddress.value : "",
            note: dom.orderCustomerNote ? dom.orderCustomerNote.value : "",
            manualMaps: dom.orderManualMaps ? dom.orderManualMaps.value : "",
            location: state.location
        });
    }

    function restoreCustomerDraft() {
        const draft = loadStorage(CUSTOMER_STORAGE_KEY, null);
        if (!draft || typeof draft !== "object") return;
        if (draft.orderType === "pickup" || draft.orderType === "delivery") {
            state.orderType = draft.orderType;
        }
        if (draft.name) dom.orderCustomerName.value = draft.name;
        if (draft.address) dom.orderCustomerAddress.value = draft.address;
        if (draft.note) dom.orderCustomerNote.value = draft.note;
        if (draft.manualMaps) dom.orderManualMaps.value = draft.manualMaps;
        if (draft.location && typeof draft.location.lat === "number" && typeof draft.location.lng === "number") {
            state.location = draft.location;
            computeInstantHaversineDistance(draft.location.lat, draft.location.lng);
            renderPinStatus();
        }
    }

    function getBadgeModifier(badge) {
        const key = (badge || "").toLowerCase();
        if (key.includes("best")) return "status-badge--bestseller";
        if (key.includes("pedas")) return "status-badge--pedas";
        if (key.includes("baru")) return "status-badge--baru";
        return "status-badge--favorit";
    }

    function findItemById(id) {
        return MENU_ITEMS.find((item) => item.id === id) || null;
    }

    function getCartStatsForMenu(itemId) {
        return state.cart
            .filter((entry) => entry.itemId === itemId)
            .reduce(
                (acc, entry) => {
                    acc.qty += entry.qty;
                    acc.subtotal += entry.price * entry.qty;
                    return acc;
                },
                { qty: 0, subtotal: 0 }
            );
    }

    function getCartTotals() {
        return state.cart.reduce(
            (acc, entry) => {
                acc.count += entry.qty;
                acc.subtotal += entry.price * entry.qty;
                return acc;
            },
            { count: 0, subtotal: 0 }
        );
    }

    function generateOrderId() {
        const now = new Date();
        const yy = String(now.getFullYear()).slice(-2);
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        const rand = String(Math.floor(1000 + Math.random() * 9000));
        return `SNK-${yy}${mm}${dd}-${rand}`;
    }

    function formatOrderTimestamp() {
        const now = new Date();
        try {
            return new Intl.DateTimeFormat("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            }).format(now) + " WIB";
        } catch (_) {
            return now.toLocaleString("id-ID");
        }
    }

    function buildGoogleMapsUrl(lat, lng) {
        return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
    }

    function parseCoordinatesFromText(raw) {
        const text = (raw || "").trim();
        if (!text) return null;
        const match = text.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
        if (!match) return null;
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
        return { lat, lng };
    }

    function showToast(message) {
        if (!dom.toast) return;
        dom.toast.textContent = message;
        dom.toast.hidden = false;
        clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(() => {
            dom.toast.hidden = true;
        }, 2500);
    }

    function syncBodyScrollLock() {
        const isOpen =
            !dom.itemModal.hidden ||
            !dom.cartDrawer.hidden ||
            (dom.adminLoginModal && !dom.adminLoginModal.hidden);
        document.body.classList.toggle("modal-open", isOpen);
    }

    // =========================================================================
    // Distance Calculation (OSRM + Haversine × 1.25 Fallback) & Tiered Ongkir
    // =========================================================================
    function haversineStraightKm(lat1, lng1, lat2, lng2) {
        const toRad = (deg) => (deg * Math.PI) / 180;
        const R = 6371; // Earth radius in km
        const dLat = toRad(lat2 - lat1);
        const dLng = toRad(lng2 - lng1);
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    function computeInstantHaversineDistance(destLat, destLng) {
        const straightKm = haversineStraightKm(ORIGIN.lat, ORIGIN.lng, destLat, destLng);
        const roadEstKm = Math.round(straightKm * PRICING.roadWindingFactor * 10) / 10;
        state.deliveryDistanceKm = roadEstKm;
        state.deliveryDistanceMethod = "Estimasi jarak jalan";
        return roadEstKm;
    }

    /**
     * Tiered Delivery Fee Formula:
     * - Pickup ("pickup"): Rp 0
     * - Delivery 0 – 2.0 km: Rp 5.000
     * - Delivery > 2.0 km: Rp 5.000 + (distanceKm - 2.0) × Rp 3.000, rounded up to nearest Rp 1.000
     * - > 10.0 km: includes friendly admin confirmation warning
     */
    function calculateDeliverySummary() {
        if (state.orderType === "pickup") {
            return {
                mode: "pickup",
                distanceKm: 0,
                fee: 0,
                isPendingPin: false,
                exceedsMaxRadius: false
            };
        }

        if (state.deliveryDistanceKm === null || typeof state.deliveryDistanceKm !== "number") {
            return {
                mode: "delivery",
                distanceKm: null,
                fee: 0,
                isPendingPin: true,
                exceedsMaxRadius: false
            };
        }

        const km = Math.max(0, state.deliveryDistanceKm);
        let fee = PRICING.baseFee;

        if (km > PRICING.baseKm) {
            const extraKm = km - PRICING.baseKm;
            const rawFee = PRICING.baseFee + extraKm * PRICING.perAdditionalKmFee;
            fee = Math.ceil(rawFee / PRICING.roundingUnit) * PRICING.roundingUnit;
        }

        return {
            mode: "delivery",
            distanceKm: km,
            fee,
            isPendingPin: false,
            exceedsMaxRadius: km > PRICING.maxAutoRadiusKm
        };
    }

    async function fetchOsrmRoadDistance(destLat, destLng) {
        const seq = ++state.routeRequestSeq;
        const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 3800) : null;

        try {
            const url = `https://router.project-osrm.org/route/v1/driving/${ORIGIN.lng},${ORIGIN.lat};${destLng},${destLat}?overview=full&geometries=geojson`;
            const res = await fetch(url, {
                signal: controller ? controller.signal : undefined,
                headers: { Accept: "application/json" }
            });
            if (!res.ok) throw new Error("OSRM HTTP error");
            const data = await res.json();

            if (seq !== state.routeRequestSeq || !state.location) return;

            if (data && data.routes && data.routes.length > 0 && typeof data.routes[0].distance === "number") {
                const roadKm = Math.round((data.routes[0].distance / 1000) * 10) / 10;
                state.deliveryDistanceKm = roadKm;
                state.deliveryDistanceMethod = "Rute jalan (OSRM)";

                // Draw actual driving route on map if geometry is available
                if (data.routes[0].geometry && Array.isArray(data.routes[0].geometry.coordinates)) {
                    const latLngs = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
                    drawRoutePolyline(latLngs, false);
                }

                renderDistanceCard();
                updateCartUI();
                updateCartFooterTotals();
            }
        } catch (_) {
            // Silently preserve instant Haversine × 1.25 distance fallback
        } finally {
            if (timeoutId) clearTimeout(timeoutId);
        }
    }

    function renderDistanceCard() {
        if (state.orderType !== "delivery" || state.deliveryDistanceKm === null) {
            dom.deliveryDistanceCard.hidden = true;
            return;
        }

        const delivery = calculateDeliverySummary();
        dom.distanceDetectedText.textContent = `Jarak terdeteksi: ± ${formatKm(delivery.distanceKm)} km`;
        dom.distanceMethodTag.textContent = state.deliveryDistanceMethod || "Estimasi jarak jalan";
        dom.distanceFeeText.textContent = formatRupiah(delivery.fee);

        if (delivery.exceedsMaxRadius) {
            dom.radiusWarningNotice.textContent =
                `Jarak pengantaran melebihi radius standar (${PRICING.maxAutoRadiusKm} km). Estimasi ongkir ${formatRupiah(delivery.fee)} akan dikonfirmasi kembali oleh admin SNACKER via WhatsApp.`;
            dom.radiusWarningNotice.hidden = false;
        } else {
            dom.radiusWarningNotice.hidden = true;
        }

        dom.deliveryDistanceCard.hidden = false;
    }

    // =========================================================================
    // Payment Details Box (QRIS / DANA / SeaBank / Tunai)
    // =========================================================================
    function renderPaymentDetailBox() {
        if (!dom.paymentDetailBox) return;
        const detailsMap = CONFIG.paymentDetails || {};
        const info = detailsMap[state.selectedPayment];
        if (!info) {
            dom.paymentDetailBox.hidden = true;
            return;
        }

        dom.paymentDetailBox.hidden = false;

        if (state.selectedPayment === "QRIS" && info.image) {
            dom.paymentDetailBox.innerHTML = `
                <div class="payment-qris-wrap">
                    <img src="${escapeHtml(info.image)}" alt="QRIS ${escapeHtml(info.merchant || "Snacker")}" class="payment-qris-img" loading="lazy">
                    <div class="payment-qris-meta">${escapeHtml(info.merchant || "Snacker")} · NMID: ${escapeHtml(info.nmid || "")}</div>
                    <div class="payment-qris-actions">
                        <a href="${escapeHtml(info.image)}" target="_blank" rel="noopener noreferrer" class="pin-maps-link">Perbesar QRIS ↗</a>
                        <a href="${escapeHtml(info.image)}" download="QRIS-Snacker.jpg" class="pin-maps-link">Unduh QRIS</a>
                    </div>
                    <p class="payment-note">${escapeHtml(info.note || "")}</p>
                </div>
            `;
            return;
        }

        if (info.number) {
            dom.paymentDetailBox.innerHTML = `
                <div class="payment-account-row">
                    <div class="payment-account-info">
                        <span class="payment-channel-label">${escapeHtml(info.label)}</span>
                        <strong class="payment-account-number">${escapeHtml(info.number)}</strong>
                        <span class="payment-account-name">a.n. ${escapeHtml(info.accountName || "")}</span>
                    </div>
                    <button type="button"
                            class="btn-copy-inline"
                            data-copy-account="${escapeHtml(info.number)}"
                            data-copy-label="${escapeHtml(info.label)}">
                        <span>Salin Nomor</span>
                    </button>
                </div>
                <p class="payment-note">${escapeHtml(info.note || "")}</p>
            `;
            return;
        }

        dom.paymentDetailBox.innerHTML = `
            <div class="payment-account-info">
                <span class="payment-channel-label">${escapeHtml(info.label)}</span>
                <p class="payment-note" style="margin-top:0.2rem;">${escapeHtml(info.note || "")}</p>
            </div>
        `;
    }

    async function copyTextToClipboard(text) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (_) {
            // Fallback below
        }
        try {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            document.body.removeChild(ta);
            return ok;
        } catch (_) {
            return false;
        }
    }

    // =========================================================================
    // Order Type Toggle ("Pesan Antar" vs "Ambil di Tempat")
    // =========================================================================
    function applyOrderTypeUI() {
        const isDelivery = state.orderType === "delivery";

        dom.orderTypeToggle.querySelectorAll(".order-type-btn").forEach((btn) => {
            const active = btn.dataset.orderType === state.orderType;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-checked", String(active));
        });

        dom.deliveryFieldsGroup.hidden = !isDelivery;
        dom.pickupInfoCard.hidden = isDelivery;

        if (!isDelivery) {
            dom.orderCustomerAddress.classList.remove("input-invalid");
            dom.errorCustomerAddress.hidden = true;
        } else if (!dom.cartDrawer.hidden) {
            initMapIfNeeded();
        }

        renderDistanceCard();
        updateCartUI();
        updateCartFooterTotals();
        saveCustomerDraft();
    }

    // =========================================================================
    // WhatsApp Message Builders
    // =========================================================================
    function buildSingleItemWaUrl(item, qty, option, note) {
        const subtotal = item.price * qty;
        const lines = [
            `*PESANAN MENU — ${CONFIG.brandName || "SNACKER"}*`,
            `Lokasi Resto: ${CONFIG.locationShort || "Kotabaru, Cikampek"}`,
            "",
            `• ${item.name}`,
            `  ${qty} × ${formatRupiah(item.price)} = *${formatRupiah(subtotal)}*`
        ];
        if (option) lines.push(`  Pilihan: ${option}`);
        if (note) lines.push(`  Catatan: ${note}`);
        lines.push("", `*Subtotal Menu: ${formatRupiah(subtotal)}*`);
        lines.push("Mohon info ketersediaannya ya. Terima kasih!");
        return `https://wa.me/${DEFAULT_WA_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
    }

    function buildStructuredOrderMessage(orderId, timestamp) {
        const totals = getCartTotals();
        const delivery = calculateDeliverySummary();
        const name = dom.orderCustomerName.value.trim();
        const address = dom.orderCustomerAddress.value.trim();
        const generalNote = dom.orderCustomerNote.value.trim();
        const manualMaps = dom.orderManualMaps.value.trim();

        const orderTypeLabel =
            state.orderType === "pickup"
                ? "Ambil di Tempat (Pickup)"
                : "Pesan Antar (Delivery)";

        const paymentDetailsMap = CONFIG.paymentDetails || {};
        const selectedPayInfo = paymentDetailsMap[state.selectedPayment];
        let paymentLabelForWa = state.selectedPayment;
        if (selectedPayInfo) {
            if (selectedPayInfo.number) {
                paymentLabelForWa = `${selectedPayInfo.label} (${selectedPayInfo.number} a.n. ${selectedPayInfo.accountName})`;
            } else if (selectedPayInfo.merchant) {
                paymentLabelForWa = `${selectedPayInfo.label} (${selectedPayInfo.merchant})`;
            } else {
                paymentLabelForWa = selectedPayInfo.label;
            }
        }

        const lines = [
            `*PESANAN BARU — ${CONFIG.brandName || "SNACKER"}*`,
            `Resto: Wancimekar, Kotabaru, Cikampek`,
            `ID Pesanan: ${orderId}`,
            `Waktu: ${timestamp}`,
            "--------------------------------",
            `*Jenis Pesanan:* ${orderTypeLabel}`,
            `*Nama Pemesan:* ${name}`,
            `*Pembayaran:* ${paymentLabelForWa}`,
            "",
            "*Daftar Pesanan:*"
        ];

        state.cart.forEach((entry, index) => {
            const lineSubtotal = entry.price * entry.qty;
            lines.push(`${index + 1}. ${entry.name}`);
            lines.push(`   ${entry.qty} × ${formatRupiah(entry.price)} = *${formatRupiah(lineSubtotal)}*`);
            const details = [];
            if (entry.option) details.push(entry.option);
            if (entry.note) details.push(`Catatan: ${entry.note}`);
            if (details.length > 0) {
                lines.push(`   (${details.join(" · ")})`);
            }
        });

        lines.push("", `*Subtotal Menu:* ${formatRupiah(totals.subtotal)}`);

        if (state.orderType === "pickup") {
            lines.push(`*Ongkir:* Rp0 (Ambil di Tempat)`);
            lines.push(`*TOTAL BAYAR: ${formatRupiah(totals.subtotal)}*`);
            lines.push("--------------------------------");
            lines.push("*Lokasi Pengambilan:*");
            lines.push(`${ORIGIN.name} (${ORIGIN.address})`);
            lines.push(`Maps Resto: ${ORIGIN.mapsUrl}`);
        } else {
            if (!delivery.isPendingPin && delivery.distanceKm !== null) {
                const grandTotal = totals.subtotal + delivery.fee;
                lines.push(`*Jarak Pengantaran:* ± ${formatKm(delivery.distanceKm)} km`);
                if (delivery.exceedsMaxRadius) {
                    lines.push(`*Estimasi Ongkir:* ${formatRupiah(delivery.fee)} _(> ${PRICING.maxAutoRadiusKm} km, mohon konfirmasi admin)_`);
                } else {
                    lines.push(`*Ongkir:* ${formatRupiah(delivery.fee)}`);
                }
                lines.push(`*TOTAL BAYAR: ${formatRupiah(grandTotal)}*`);
            } else {
                lines.push(`*Ongkir:* Konfirmasi Admin _(titik peta belum ditandai)_`);
                lines.push(`*TOTAL MENU: ${formatRupiah(totals.subtotal)}* (+ ongkir)`);
            }

            lines.push("--------------------------------");
            lines.push("*Alamat & Patokan:*");
            lines.push(address);

            if (state.location && typeof state.location.lat === "number" && typeof state.location.lng === "number") {
                const latStr = state.location.lat.toFixed(6);
                const lngStr = state.location.lng.toFixed(6);
                lines.push(`*Lokasi Maps:* ${state.location.mapsUrl}`);
                lines.push(`*Koordinat:* ${latStr}, ${lngStr}`);
            } else if (manualMaps) {
                const parsed = parseCoordinatesFromText(manualMaps);
                if (parsed && !/^https?:\/\//i.test(manualMaps)) {
                    lines.push(`*Lokasi Maps:* ${buildGoogleMapsUrl(parsed.lat, parsed.lng)}`);
                    lines.push(`*Koordinat:* ${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}`);
                } else {
                    lines.push(`*Lokasi Maps:* ${manualMaps}`);
                }
            }
        }

        if (generalNote) {
            lines.push(`*Catatan Pesanan:* ${generalNote}`);
        }

        lines.push("", "Mohon konfirmasi pesanan saya ya. Terima kasih!");
        return lines.join("\n");
    }

    // =========================================================================
    // Interactive Leaflet Map Picker, Origin Marker & Geolocation
    // =========================================================================
    function showMapNotice(text) {
        if (!dom.mapFallbackNotice) return;
        dom.mapFallbackNotice.textContent = text;
        dom.mapFallbackNotice.hidden = false;
    }

    function hideMapNotice() {
        if (!dom.mapFallbackNotice) return;
        dom.mapFallbackNotice.hidden = true;
    }

    function createOriginMarkerIcon() {
        return window.L.divIcon({
            className: "snacker-origin-pin-wrapper",
            html: `<div style="width:34px;height:34px;border-radius:50%;background:#FFFFFF;border:2.5px solid #331F14;box-shadow:0 4px 12px rgba(34,22,16,0.38);overflow:hidden;padding:2px;display:flex;align-items:center;justify-content:center;"><img src="${escapeHtml(LOGO_IMG)}" alt="SNACKER" style="width:100%;height:100%;object-fit:contain;display:block;"></div>`,
            iconSize: [34, 34],
            iconAnchor: [17, 17]
        });
    }

    function createCustomerMarkerIcon() {
        return window.L.divIcon({
            className: "snacker-map-pin-wrapper",
            html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#B65A30;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(34,22,16,0.35);display:flex;align-items:center;justify-content:center;"><span style="width:8px;height:8px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></span></div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 28]
        });
    }

    function drawRoutePolyline(latLngs, isDashed) {
        if (!state.map || typeof window.L === "undefined") return;
        if (state.routeLayer) {
            state.map.removeLayer(state.routeLayer);
            state.routeLayer = null;
        }
        state.routeLayer = window.L.polyline(latLngs, {
            color: "#B65A30",
            weight: isDashed ? 2.5 : 3.5,
            opacity: 0.8,
            dashArray: isDashed ? "6 6" : null
        }).addTo(state.map);
    }

    function initMapIfNeeded() {
        if (state.orderType !== "delivery") return;

        if (state.map) {
            setTimeout(() => {
                if (state.map) state.map.invalidateSize();
            }, 240);
            return;
        }

        if (typeof window.L === "undefined") {
            dom.mapFrame.hidden = true;
            showMapNotice(
                "Peta interaktif sedang tidak tersedia (koneksi terbatas/offline). Anda tetap dapat mengisi alamat lengkap dan menempel link Google Maps atau koordinat manual di bawah."
            );
            return;
        }

        try {
            state.map = window.L.map(dom.orderMapCanvas, {
                center: [MAP_CONFIG.lat, MAP_CONFIG.lng],
                zoom: MAP_CONFIG.zoom,
                zoomControl: true
            });

            const tileLayer = window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution: "&copy; OpenStreetMap"
            });

            tileLayer.on("tileerror", () => {
                state.mapTileErrors += 1;
                if (state.mapTileErrors === 3) {
                    showMapNotice(
                        "Sebagian gambar peta gagal dimuat. Anda tetap bisa klik peta atau tempel link Google Maps / koordinat manual di bawah."
                    );
                }
            });

            tileLayer.addTo(state.map);

            // Fixed SNACKER Restaurant Origin Marker
            state.originMarker = window.L.marker([ORIGIN.lat, ORIGIN.lng], {
                icon: createOriginMarkerIcon(),
                interactive: true
            })
                .addTo(state.map)
                .bindPopup(`<strong>${escapeHtml(ORIGIN.name)}</strong><br><span style="font-size:12px;">Titik asal pengantaran (Kotabaru)</span>`);

            state.map.on("click", (ev) => {
                setPinLocation(ev.latlng.lat, ev.latlng.lng, { pan: false, reverseGeocode: true });
            });

            if (state.location) {
                placeOrMoveCustomerMarker(state.location.lat, state.location.lng);
                drawRoutePolyline(
                    [
                        [ORIGIN.lat, ORIGIN.lng],
                        [state.location.lat, state.location.lng]
                    ],
                    true
                );
                fitOriginAndCustomerBounds();
                fetchOsrmRoadDistance(state.location.lat, state.location.lng);
            }

            setTimeout(() => {
                if (state.map) state.map.invalidateSize();
            }, 260);
        } catch (_) {
            dom.mapFrame.hidden = true;
            showMapNotice(
                "Peta interaktif tidak dapat dimuat di browser ini. Silakan isi alamat lengkap dan tempel link Google Maps atau koordinat manual di bawah."
            );
        }
    }

    function placeOrMoveCustomerMarker(lat, lng) {
        if (!state.map || typeof window.L === "undefined") return;
        if (!state.customerMarker) {
            state.customerMarker = window.L.marker([lat, lng], {
                draggable: true,
                icon: createCustomerMarkerIcon()
            })
                .addTo(state.map)
                .bindTooltip("Titik Antar Anda", { direction: "top", offset: [0, -24] });

            state.customerMarker.on("dragend", () => {
                const pos = state.customerMarker.getLatLng();
                setPinLocation(pos.lat, pos.lng, { pan: false, reverseGeocode: true });
            });
        } else {
            state.customerMarker.setLatLng([lat, lng]);
        }
    }

    function fitOriginAndCustomerBounds() {
        if (!state.map || !state.location || typeof window.L === "undefined") return;
        const bounds = window.L.latLngBounds([
            [ORIGIN.lat, ORIGIN.lng],
            [state.location.lat, state.location.lng]
        ]);
        state.map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
    }

    function setPinLocation(lat, lng, options = {}) {
        const cleanLat = Number(lat);
        const cleanLng = Number(lng);
        if (Number.isNaN(cleanLat) || Number.isNaN(cleanLng)) return;

        const mapsUrl = buildGoogleMapsUrl(cleanLat, cleanLng);
        state.location = {
            lat: cleanLat,
            lng: cleanLng,
            mapsUrl,
            geocodedAddress: options.label || ""
        };

        // 1. Instant Haversine × 1.25 distance & ongkir update
        computeInstantHaversineDistance(cleanLat, cleanLng);

        // 2. Map marker & visual route line
        if (state.map) {
            placeOrMoveCustomerMarker(cleanLat, cleanLng);
            drawRoutePolyline(
                [
                    [ORIGIN.lat, ORIGIN.lng],
                    [cleanLat, cleanLng]
                ],
                true
            );
            if (options.fitBounds) {
                fitOriginAndCustomerBounds();
            } else if (options.pan !== false) {
                state.map.setView([cleanLat, cleanLng], options.zoom || Math.max(state.map.getZoom(), 15));
            }
        }

        renderPinStatus();
        renderDistanceCard();
        if (dom.mapPickerBlock) dom.mapPickerBlock.classList.remove("location-invalid");
        if (dom.errorDeliveryLocation) dom.errorDeliveryLocation.hidden = true;
        if (dom.orderManualMaps) dom.orderManualMaps.classList.remove("input-invalid");
        if (dom.cartFormError) dom.cartFormError.hidden = true;
        updateCartUI();
        updateCartFooterTotals();
        saveCustomerDraft();

        // 3. Refine with OSRM road routing distance asynchronously
        fetchOsrmRoadDistance(cleanLat, cleanLng);

        if (options.reverseGeocode) {
            reverseGeocodeLocation(cleanLat, cleanLng);
        }
    }

    function clearPinLocation() {
        state.location = null;
        state.deliveryDistanceKm = null;
        state.deliveryDistanceMethod = "";
        state.routeRequestSeq += 1;

        if (state.customerMarker && state.map) {
            state.map.removeLayer(state.customerMarker);
            state.customerMarker = null;
        }
        if (state.routeLayer && state.map) {
            state.map.removeLayer(state.routeLayer);
            state.routeLayer = null;
        }
        if (state.map) {
            state.map.setView([ORIGIN.lat, ORIGIN.lng], MAP_CONFIG.zoom);
        }

        renderPinStatus();
        renderDistanceCard();
        if (dom.mapPickerBlock) dom.mapPickerBlock.classList.remove("location-invalid");
        if (dom.errorDeliveryLocation) dom.errorDeliveryLocation.hidden = true;
        if (dom.orderManualMaps) dom.orderManualMaps.classList.remove("input-invalid");
        if (dom.cartFormError) dom.cartFormError.hidden = true;
        updateCartUI();
        updateCartFooterTotals();
        saveCustomerDraft();
    }

    function renderPinStatus() {
        if (!state.location) {
            dom.mapPinStatus.hidden = true;
            return;
        }
        dom.pinCoordsText.textContent = `${state.location.lat.toFixed(5)}, ${state.location.lng.toFixed(5)}`;
        dom.pinGmapsPreview.href = state.location.mapsUrl;
        dom.btnFillAddrFromPin.hidden = !state.location.geocodedAddress;
        dom.mapPinStatus.hidden = false;
    }

    async function reverseGeocodeLocation(lat, lng) {
        try {
            const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`;
            const res = await fetch(url, { headers: { Accept: "application/json" } });
            if (!res.ok) return;
            const data = await res.json();
            if (data && data.display_name && state.location) {
                const compact = data.display_name.split(",").slice(0, 4).join(",").trim();
                state.location.geocodedAddress = compact;
                renderPinStatus();
                saveCustomerDraft();
            }
        } catch (_) {
            // Optional enhancement; ignore network failure silently
        }
    }

    async function searchMapLocation() {
        const rawQuery = dom.mapSearchInput.value.trim();
        if (!rawQuery) {
            dom.mapSearchResults.hidden = true;
            return;
        }

        const directCoords = parseCoordinatesFromText(rawQuery);
        if (directCoords) {
            dom.mapSearchResults.hidden = true;
            setPinLocation(directCoords.lat, directCoords.lng, { fitBounds: true, reverseGeocode: true });
            showToast("Koordinat lokasi ditandai & ongkir dihitung");
            return;
        }

        dom.btnMapSearch.disabled = true;
        dom.btnMapSearch.textContent = "...";
        dom.mapSearchResults.hidden = true;

        try {
            const hasAreaHint = /cikampek|kotabaru|wancimekar|karawang|jawa/i.test(rawQuery);
            const searchText = hasAreaHint ? rawQuery : `${rawQuery}, ${MAP_CONFIG.searchBias}`;
            const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&q=${encodeURIComponent(searchText)}`;
            const res = await fetch(url, { headers: { Accept: "application/json" } });
            if (!res.ok) throw new Error("Search failed");
            const results = await res.json();

            if (!Array.isArray(results) || results.length === 0) {
                dom.mapSearchResults.innerHTML = `<div class="map-search-result-item" style="color:var(--ink-muted);cursor:default;">Lokasi tidak ditemukan. Coba klik langsung pada peta atau ketik nama jalan terdekat.</div>`;
                dom.mapSearchResults.hidden = false;
            } else {
                dom.mapSearchResults.innerHTML = results.map((place) => {
                    const compact = place.display_name.split(",").slice(0, 4).join(",").trim();
                    return `
                        <button type="button"
                                class="map-search-result-item"
                                data-search-lat="${escapeHtml(place.lat)}"
                                data-search-lng="${escapeHtml(place.lon)}"
                                data-search-label="${escapeHtml(compact)}">
                            ${escapeHtml(compact)}
                        </button>
                    `;
                }).join("");
                dom.mapSearchResults.hidden = false;
            }
        } catch (_) {
            showMapNotice("Pencarian peta sedang tidak dapat terhubung. Anda tetap bisa klik peta langsung atau tempel link Google Maps manual.");
        } finally {
            dom.btnMapSearch.disabled = false;
            dom.btnMapSearch.textContent = "Cari";
        }
    }

    function locateCurrentUser() {
        if (!navigator.geolocation) {
            showMapNotice("Browser ini tidak mendukung deteksi lokasi otomatis. Silakan klik titik lokasi di peta atau tempel link Google Maps secara manual.");
            return;
        }

        const labelSpan = dom.btnUseMyLocation.querySelector("span");
        dom.btnUseMyLocation.disabled = true;
        if (labelSpan) labelSpan.textContent = "Mendeteksi...";
        hideMapNotice();

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                dom.btnUseMyLocation.disabled = false;
                if (labelSpan) labelSpan.textContent = "Gunakan Lokasi Saya";
                setPinLocation(pos.coords.latitude, pos.coords.longitude, {
                    fitBounds: true,
                    reverseGeocode: true
                });
                showToast("Lokasi terdeteksi & ongkir otomatis dihitung");
            },
            (err) => {
                dom.btnUseMyLocation.disabled = false;
                if (labelSpan) labelSpan.textContent = "Gunakan Lokasi Saya";
                let msg = "Gagal mendeteksi lokasi otomatis. Anda dapat klik titik di peta atau tempel link Google Maps secara manual.";
                if (err && err.code === 1) {
                    msg = "Izin lokasi ditolak browser. Silakan klik titik pengantaran langsung di peta atau tempel link Google Maps secara manual.";
                }
                showMapNotice(msg);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
    }

    // =========================================================================
    // Render: Category Pills, Best Sellers & Menu Catalog
    // =========================================================================
    function renderCategoryPills() {
        const counts = {
            semua: MENU_ITEMS.length,
            makanan: MENU_ITEMS.filter((i) => i.category === "makanan").length,
            cemilan: MENU_ITEMS.filter((i) => i.category === "cemilan").length,
            minuman: MENU_ITEMS.filter((i) => i.category === "minuman").length
        };

        dom.categoryPills.innerHTML = CATEGORIES.map((cat) => {
            const isActive = state.activeCategory === cat.id;
            return `
                <button type="button"
                        class="cat-pill ${isActive ? "active" : ""}"
                        role="tab"
                        aria-selected="${isActive ? "true" : "false"}"
                        data-category="${cat.id}">
                    <span>${escapeHtml(cat.label)}</span>
                    <span class="pill-count">${counts[cat.id] || 0}</span>
                </button>
            `;
        }).join("");
    }

    function renderBestSellers() {
        const featured = MENU_ITEMS.filter((item) => item.isBestSeller).slice(0, 4);
        dom.bestsellerGrid.innerHTML = featured.map((item) => `
            <article class="bestseller-card" data-open-modal="${item.id}" tabindex="0" role="button" aria-label="Lihat detail ${escapeHtml(item.name)}">
                <div class="bestseller-media">
                    <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">
                    <div class="card-badges-row">
                        <span class="card-cat-badge">${escapeHtml(CATEGORY_LABELS[item.category] || item.category)}</span>
                        <span class="status-badge status-badge--bestseller">Best Seller</span>
                    </div>
                </div>
                <div class="bestseller-body">
                    <h3 class="bestseller-name">${escapeHtml(item.name)}</h3>
                    ${item.description ? `<p class="bestseller-desc">${escapeHtml(item.description)}</p>` : ""}
                    <div class="bestseller-foot">
                        <span class="bestseller-price">${formatRupiah(item.price)}</span>
                        <span class="bestseller-cta">
                            Detail &amp; Pesan
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <polyline points="9 18 15 12 9 6"></polyline>
                            </svg>
                        </span>
                    </div>
                </div>
            </article>
        `).join("");
    }

    function renderMenuCardHtml(item) {
        const stats = getCartStatsForMenu(item.id);
        const badgeHtml = item.badge
            ? `<span class="status-badge ${getBadgeModifier(item.badge)}">${escapeHtml(item.badge)}</span>`
            : "";

        const priceSubHtml = stats.qty > 0
            ? `<span class="menu-card-subtotal-pill">${stats.qty}× · ${formatRupiah(stats.subtotal)}</span>`
            : `<span class="menu-card-detail-hint">Klik untuk detail</span>`;

        const actionHtml = stats.qty > 0
            ? `
                <div class="card-qty-inline" aria-label="Jumlah ${escapeHtml(item.name)} di pesanan">
                    <button type="button" data-quick-minus="${item.id}" aria-label="Kurangi ${escapeHtml(item.name)}">−</button>
                    <span>${stats.qty}</span>
                    <button type="button" data-quick-add="${item.id}" aria-label="Tambah ${escapeHtml(item.name)}">+</button>
                </div>
            `
            : `
                <button type="button" class="btn-card-add" data-quick-add="${item.id}" aria-label="Tambah ${escapeHtml(item.name)} ke pesanan">
                    <span>+ Tambah</span>
                </button>
            `;

        return `
            <article class="menu-card" data-item-id="${item.id}">
                <div class="menu-card-media" data-open-modal="${item.id}">
                    <img src="${escapeHtml(item.image)}"
                         alt="${escapeHtml(item.name)}"
                         class="menu-card-img"
                         loading="lazy"
                         onerror="this.onerror=null;this.src='${escapeHtml(PLACEHOLDER_IMG)}'">
                    <div class="card-badges-row">
                        <span class="card-cat-badge">${escapeHtml(CATEGORY_LABELS[item.category] || item.category)}</span>
                        ${badgeHtml}
                    </div>
                </div>
                <div class="menu-card-body">
                    <div class="menu-card-clickable" role="button" tabindex="0" data-open-modal="${item.id}">
                        <h3 class="menu-card-title">${escapeHtml(item.name)}</h3>
                        ${item.description ? `<p class="menu-card-desc">${escapeHtml(item.description)}</p>` : ""}
                    </div>
                    <div class="menu-card-footer">
                        <div class="menu-card-price-block">
                            <span class="menu-card-price">${formatRupiah(item.price)}</span>
                            ${priceSubHtml}
                        </div>
                        <div class="card-action-group">
                            <button type="button" class="btn-card-detail" data-open-modal="${item.id}" title="Lihat detail &amp; catatan" aria-label="Lihat detail ${escapeHtml(item.name)}">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <line x1="12" y1="16" x2="12" y2="12"></line>
                                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                                </svg>
                            </button>
                            ${actionHtml}
                        </div>
                    </div>
                </div>
            </article>
        `;
    }

    function getFilteredMenu() {
        const query = state.searchQuery.trim().toLowerCase();
        return MENU_ITEMS.filter((item) => {
            const matchCat = state.activeCategory === "semua" || item.category === state.activeCategory;
            if (!matchCat) return false;
            if (!query) return true;
            const haystack = `${item.name} ${item.description} ${item.badge} ${CATEGORY_LABELS[item.category] || ""}`.toLowerCase();
            return haystack.includes(query);
        });
    }

    function renderMenuCatalog() {
        const items = getFilteredMenu();
        const query = state.searchQuery.trim();

        if (query) {
            dom.menuCountIndicator.textContent = `${items.length} hasil untuk "${query}"`;
        } else if (state.activeCategory === "semua") {
            dom.menuCountIndicator.textContent = `Menampilkan semua ${items.length} menu`;
        } else {
            dom.menuCountIndicator.textContent = `Menampilkan ${items.length} menu ${CATEGORY_LABELS[state.activeCategory] || ""}`;
        }

        if (items.length === 0) {
            dom.menuCatalog.innerHTML = "";
            dom.menuEmptyState.hidden = false;
            return;
        }

        dom.menuEmptyState.hidden = true;

        if (state.activeCategory === "semua" && !query) {
            const groupOrder = [
                { id: "makanan", title: "Makanan Utama", subtitle: "Olahan ayam, iga, nasi goreng, mie & sop hangat" },
                { id: "cemilan", title: "Cemilan & Kudapan", subtitle: "Seblak pedas, bakso, gorengan hangat, pisang & roti bakar" },
                { id: "minuman", title: "Minuman Segar & Hangat", subtitle: "Jus buah segar, cokelat, kopi, wedang jahe & teh poci" }
            ];

            dom.menuCatalog.innerHTML = groupOrder.map((group) => {
                const groupItems = items.filter((i) => i.category === group.id);
                if (groupItems.length === 0) return "";
                return `
                    <div class="menu-group">
                        <div class="menu-group-header">
                            <div>
                                <h3 class="menu-group-title">${group.title}</h3>
                                <p class="menu-group-meta">${group.subtitle}</p>
                            </div>
                            <span class="menu-group-meta">${groupItems.length} menu</span>
                        </div>
                        <div class="menu-grid">
                            ${groupItems.map(renderMenuCardHtml).join("")}
                        </div>
                    </div>
                `;
            }).join("");
        } else {
            dom.menuCatalog.innerHTML = `
                <div class="menu-grid">
                    ${items.map(renderMenuCardHtml).join("")}
                </div>
            `;
        }
    }

    // =========================================================================
    // Cart & Live Cost Breakdown Management
    // =========================================================================
    function addToCart(item, qty = 1, option = "", note = "") {
        const cleanOption = (option || "").trim();
        const cleanNote = (note || "").trim();
        const entryKey = `${item.id}__${cleanOption}__${cleanNote}`;

        const existing = state.cart.find((e) => e.key === entryKey);
        if (existing) {
            existing.qty += qty;
        } else {
            state.cart.push({
                key: entryKey,
                itemId: item.id,
                name: item.name,
                price: item.price,
                image: item.image,
                option: cleanOption,
                note: cleanNote,
                qty
            });
        }

        saveStorage(CART_STORAGE_KEY, state.cart);
        updateCartUI();
        renderMenuCatalog();
    }

    function decrementMenuQuick(itemId) {
        for (let i = state.cart.length - 1; i >= 0; i--) {
            if (state.cart[i].itemId === itemId) {
                state.cart[i].qty -= 1;
                if (state.cart[i].qty <= 0) {
                    state.cart.splice(i, 1);
                }
                break;
            }
        }
        saveStorage(CART_STORAGE_KEY, state.cart);
        updateCartUI();
        renderMenuCatalog();
    }

    function updateCartEntryQty(entryKey, delta) {
        const index = state.cart.findIndex((e) => e.key === entryKey);
        if (index === -1) return;
        state.cart[index].qty += delta;
        if (state.cart[index].qty <= 0) {
            state.cart.splice(index, 1);
        }
        saveStorage(CART_STORAGE_KEY, state.cart);
        updateCartUI();
        renderMenuCatalog();
        renderCartDrawer();
    }

    function clearCart() {
        state.cart = [];
        saveStorage(CART_STORAGE_KEY, state.cart);
        updateCartUI();
        renderMenuCatalog();
        renderCartDrawer();
    }

    function updateCartUI() {
        const totals = getCartTotals();
        const delivery = calculateDeliverySummary();
        const hasItems = totals.count > 0;
        const grandTotal = totals.subtotal + (delivery.isPendingPin ? 0 : delivery.fee);

        document.body.classList.toggle("has-cart-items", hasItems);
        dom.floatingCartBar.hidden = !hasItems;
        dom.headerCartBtn.hidden = !hasItems;

        dom.headerCartCount.textContent = String(totals.count);
        dom.floatingCartCount.textContent = `${totals.count} item`;
        dom.floatingCartTotal.textContent =
            state.orderType === "delivery" && delivery.isPendingPin
                ? `${formatRupiah(totals.subtotal)} + ongkir`
                : formatRupiah(grandTotal);
    }

    function updateCartFooterTotals() {
        const totals = getCartTotals();
        const delivery = calculateDeliverySummary();

        dom.cartDrawerItemCount.textContent = `${totals.count} item`;
        dom.cartDrawerSubtotal.textContent = formatRupiah(totals.subtotal);

        dom.cartDrawerOngkirAmount.classList.remove("ongkir-free", "ongkir-pending");

        if (state.orderType === "pickup") {
            dom.cartDrawerOngkirLabel.textContent = "Ongkir (Ambil di Tempat)";
            dom.cartDrawerOngkirAmount.textContent = "Gratis (Rp0)";
            dom.cartDrawerOngkirAmount.classList.add("ongkir-free");
            dom.cartDrawerTotal.textContent = formatRupiah(totals.subtotal);
        } else if (delivery.isPendingPin) {
            dom.cartDrawerOngkirLabel.textContent = "Ongkir Delivery";
            dom.cartDrawerOngkirAmount.textContent = "Pilih pin di peta";
            dom.cartDrawerOngkirAmount.classList.add("ongkir-pending");
            dom.cartDrawerTotal.textContent = formatRupiah(totals.subtotal);
        } else {
            const grandTotal = totals.subtotal + delivery.fee;
            dom.cartDrawerOngkirLabel.textContent = `Ongkir (± ${formatKm(delivery.distanceKm)} km)`;
            dom.cartDrawerOngkirAmount.textContent = formatRupiah(delivery.fee);
            dom.cartDrawerTotal.textContent = formatRupiah(grandTotal);
        }
    }

    function renderCartDrawer() {
        updateCartFooterTotals();

        if (state.cart.length === 0) {
            dom.cartItemsList.innerHTML = `
                <div class="cart-empty-box">
                    <p>Belum ada menu di daftar pesanan Anda.</p>
                    <p style="margin-top:0.35rem;font-size:0.84rem;">Pilih minimal 1 menu dari katalog untuk melanjutkan pemesanan via WhatsApp.</p>
                </div>
            `;
            dom.clearCartBtn.hidden = true;
            return;
        }

        dom.clearCartBtn.hidden = false;

        dom.cartItemsList.innerHTML = state.cart.map((entry) => {
            const metaParts = [];
            if (entry.option) metaParts.push(entry.option);
            if (entry.note) metaParts.push(`Catatan: ${entry.note}`);
            const metaHtml = metaParts.length
                ? `<p class="cart-item-meta">${escapeHtml(metaParts.join(" · "))}</p>`
                : "";

            return `
                <div class="cart-item-row">
                    <img src="${escapeHtml(entry.image)}" alt="${escapeHtml(entry.name)}" class="cart-item-thumb">
                    <div class="cart-item-info">
                        <h4 class="cart-item-name">${escapeHtml(entry.name)}</h4>
                        ${metaHtml}
                        <div class="cart-item-bottom">
                            <div class="cart-item-price-stack">
                                <span class="cart-item-unit">${entry.qty} × ${formatRupiah(entry.price)}</span>
                                <span class="cart-item-price">${formatRupiah(entry.price * entry.qty)}</span>
                            </div>
                            <div class="cart-mini-stepper">
                                <button type="button" data-cart-dec="${escapeHtml(entry.key)}" aria-label="Kurangi jumlah ${escapeHtml(entry.name)}">−</button>
                                <span>${entry.qty}</span>
                                <button type="button" data-cart-inc="${escapeHtml(entry.key)}" aria-label="Tambah jumlah ${escapeHtml(entry.name)}">+</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    }

    // =========================================================================
    // Checkout Validation & WhatsApp Dispatch
    // =========================================================================
    function isValidManualMapsInput(raw) {
        const text = (raw || "").trim();
        if (!text) return false;
        if (parseCoordinatesFromText(text)) return true;
        return /^https?:\/\/(www\.)?(google\.com\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(text);
    }

    function clearValidationErrors() {
        dom.orderCustomerName.classList.remove("input-invalid");
        dom.errorCustomerName.hidden = true;
        dom.orderCustomerAddress.classList.remove("input-invalid");
        dom.errorCustomerAddress.hidden = true;
        if (dom.mapPickerBlock) dom.mapPickerBlock.classList.remove("location-invalid");
        if (dom.errorDeliveryLocation) dom.errorDeliveryLocation.hidden = true;
        if (dom.orderManualMaps) dom.orderManualMaps.classList.remove("input-invalid");
        dom.cartFormError.hidden = true;
    }

    function validateOrderForm() {
        clearValidationErrors();
        const totals = getCartTotals();

        if (totals.count < 1) {
            dom.cartFormError.textContent = "Pilih minimal 1 menu terlebih dahulu sebelum mengirim pesanan.";
            dom.cartFormError.hidden = false;
            return false;
        }

        let firstInvalidEl = null;

        if (!dom.orderCustomerName.value.trim()) {
            dom.orderCustomerName.classList.add("input-invalid");
            dom.errorCustomerName.textContent = "Nama pemesan wajib diisi.";
            dom.errorCustomerName.hidden = false;
            firstInvalidEl = firstInvalidEl || dom.orderCustomerName;
        }

        if (state.orderType === "delivery") {
            if (!dom.orderCustomerAddress.value.trim()) {
                dom.orderCustomerAddress.classList.add("input-invalid");
                dom.errorCustomerAddress.textContent = "Alamat lengkap & patokan wajib diisi untuk pesanan antar.";
                dom.errorCustomerAddress.hidden = false;
                firstInvalidEl = firstInvalidEl || dom.orderCustomerAddress;
            }

            // If user pasted coordinates in manual field without blurring, sync pin & ongkir right away
            const manualMapsVal = dom.orderManualMaps ? dom.orderManualMaps.value.trim() : "";
            if (!state.location && manualMapsVal) {
                const parsedCoords = parseCoordinatesFromText(manualMapsVal);
                if (parsedCoords) {
                    setPinLocation(parsedCoords.lat, parsedCoords.lng, { fitBounds: true, reverseGeocode: false });
                }
            }

            const hasPinnedCoords = Boolean(
                state.location &&
                typeof state.location.lat === "number" &&
                typeof state.location.lng === "number"
            );
            const hasManualMapsLink = isValidManualMapsInput(manualMapsVal);

            if (!hasPinnedCoords && !hasManualMapsLink) {
                if (dom.mapPickerBlock) dom.mapPickerBlock.classList.add("location-invalid");
                if (manualMapsVal && dom.orderManualMaps) {
                    dom.orderManualMaps.classList.add("input-invalid");
                }
                if (dom.errorDeliveryLocation) {
                    dom.errorDeliveryLocation.textContent = manualMapsVal
                        ? "Link Google Maps / koordinat tidak valid. Tempel link Google Maps yang benar atau tandai titik lokasi langsung di peta."
                        : "Wajib tandai lokasi di peta atau tekan \"Gunakan Lokasi Saya\" agar ongkir terhitung otomatis (atau tempel link Google Maps di bawah).";
                    dom.errorDeliveryLocation.hidden = false;
                }
                firstInvalidEl = firstInvalidEl || dom.mapPickerBlock || dom.orderManualMaps;
            }
        }

        if (firstInvalidEl) {
            dom.cartFormError.textContent =
                state.orderType === "delivery"
                    ? "Mohon lengkapi Nama Pemesan, Alamat Lengkap, dan Titik Lokasi (Sharelok) agar ongkir terhitung otomatis sebelum mengirim ke WhatsApp."
                    : "Mohon isi Nama Pemesan sebelum mengirim pesanan ambil di tempat.";
            dom.cartFormError.hidden = false;
            firstInvalidEl.scrollIntoView({ behavior: "smooth", block: "center" });
            if (firstInvalidEl === dom.mapPickerBlock && dom.btnUseMyLocation) {
                dom.btnUseMyLocation.focus();
            } else if (typeof firstInvalidEl.focus === "function") {
                firstInvalidEl.focus();
            }
            return false;
        }

        return true;
    }

    function saveActiveOrder() {
        if (!state.lastOrder) {
            try {
                localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
            } catch (_) {}
            syncHeaderOrderButton();
            return;
        }
        saveStorage(ACTIVE_ORDER_STORAGE_KEY, state.lastOrder);
        syncHeaderOrderButton();
    }

    function restoreActiveOrder() {
        const saved = loadStorage(ACTIVE_ORDER_STORAGE_KEY, null);
        if (!saved || typeof saved !== "object" || !saved.id) return;
        state.lastOrder = saved;
        syncHeaderOrderButton();
    }

    function syncHeaderOrderButton() {
        if (!dom.headerOrderStatusBtn) return;
        const order = state.lastOrder;
        if (!order || !order.id) {
            dom.headerOrderStatusBtn.hidden = true;
            return;
        }
        dom.headerOrderStatusBtn.hidden = false;
        if (dom.headerOrderStatusLabel) {
            const st = order.statusData && order.statusData.status;
            const cs = order.statusData && order.statusData.cancel_status;
            if (cs === "pending") {
                dom.headerOrderStatusLabel.textContent = "Batal Menunggu";
            } else if (st === "diproses") {
                dom.headerOrderStatusLabel.textContent = "Sedang Diproses";
            } else if (st === "selesai") {
                dom.headerOrderStatusLabel.textContent = "Pesanan Selesai";
            } else if (st === "dibatalkan") {
                dom.headerOrderStatusLabel.textContent = "Dibatalkan";
            } else {
                dom.headerOrderStatusLabel.textContent = "Status Pesanan";
            }
        }
    }

    function stopOrderStatusPolling() {
        if (state.statusPollTimer) {
            clearInterval(state.statusPollTimer);
            state.statusPollTimer = null;
        }
    }

    function startOrderStatusPolling() {
        stopOrderStatusPolling();
        if (!state.lastOrder || !state.lastOrder.token) return;
        state.statusPollTimer = setInterval(() => {
            if (dom.cartDrawer.hidden || dom.cartConfirmationView.hidden || !state.lastOrder) {
                stopOrderStatusPolling();
                return;
            }
            const st = state.lastOrder.statusData && state.lastOrder.statusData.status;
            if (st === "selesai" || st === "dibatalkan") {
                stopOrderStatusPolling();
                return;
            }
            fetchOrderLiveStatus({ silent: true });
        }, 15000);
    }

    function getOrderStatusPresentation(statusData) {
        const st = (statusData && statusData.status) || "baru";
        if (st === "diproses") {
            return { label: "Sedang Diproses Resto", modifier: "order-live-badge--diproses" };
        }
        if (st === "selesai") {
            return { label: "Pesanan Selesai", modifier: "order-live-badge--selesai" };
        }
        if (st === "dibatalkan") {
            return { label: "Pesanan Dibatalkan", modifier: "order-live-badge--dibatalkan" };
        }
        return { label: "Menunggu Konfirmasi Resto", modifier: "order-live-badge--baru" };
    }

    function buildCancelFollowupWaUrl(order, reason) {
        const waNum = order.waNumber || state.selectedWaNumber || DEFAULT_WA_NUMBER;
        const text = [
            `Halo SNACKER, saya ingin mengonfirmasi *Pengajuan Pembatalan Pesanan*:`,
            `ID Pesanan: ${order.id}`,
            `Alasan: ${reason}`,
            `Mohon konfirmasi persetujuan dari pihak resto. Terima kasih.`
        ].join("\n");
        return `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;
    }

    function renderOrderStatusPanel() {
        if (!dom.confirmStatusCard || !dom.confirmLiveStatusPill || !dom.confirmCancelArea) return;
        const order = state.lastOrder;
        if (!order) {
            dom.confirmStatusCard.hidden = true;
            return;
        }
        dom.confirmStatusCard.hidden = false;

        const sd = order.statusData || {
            status: "baru",
            cancel_status: "none",
            cancel_reason: "",
            cancel_decision_note: "",
            can_request_cancel: Boolean(order.token),
            cancel_block_reason: null
        };

        const pres = getOrderStatusPresentation(sd);
        dom.confirmLiveStatusPill.textContent = pres.label;
        dom.confirmLiveStatusPill.className = `order-live-badge ${pres.modifier}`;

        // Waiting for backend record / token
        if (!order.token) {
            dom.confirmCancelArea.innerHTML = `
                <p class="cancel-policy-note">Menyinkronkan status pesanan dengan server resto...</p>
            `;
            return;
        }

        const status = sd.status || "baru";
        const cancelStatus = sd.cancel_status || "none";

        if (status === "dibatalkan") {
            state.cancelFormOpen = false;
            dom.confirmCancelArea.innerHTML = `
                <div class="cancel-state-box cancel-state-box--cancelled">
                    <strong>Pesanan Dibatalkan</strong>
                    <p>${escapeHtml(sd.cancel_decision_note || "Pesanan ini telah dibatalkan oleh pihak resto.")}</p>
                    ${sd.cancel_decided_at ? `<span class="cancel-meta-time">Diperbarui: ${escapeHtml(sd.cancel_decided_at)}</span>` : ""}
                </div>
            `;
            return;
        }

        if (status === "selesai") {
            state.cancelFormOpen = false;
            dom.confirmCancelArea.innerHTML = `
                <div class="cancel-state-box cancel-state-box--done">
                    <strong>Pesanan Selesai</strong>
                    <p>Pesanan sudah selesai dan tidak dapat dibatalkan. Terima kasih telah memesan di SNACKER!</p>
                </div>
            `;
            return;
        }

        if (status === "diproses") {
            state.cancelFormOpen = false;
            const rejectedExtra = cancelStatus === "rejected" && sd.cancel_decision_note
                ? `<p class="cancel-decision-quote"><strong>Catatan resto:</strong> ${escapeHtml(sd.cancel_decision_note)}</p>`
                : "";
            dom.confirmCancelArea.innerHTML = `
                <div class="cancel-state-box cancel-state-box--locked">
                    <strong>Tidak Dapat Dibatalkan</strong>
                    <p>Pesanan sudah dalam proses oleh dapur resto sehingga tidak dapat dibatalkan lagi.</p>
                    ${rejectedExtra}
                </div>
            `;
            return;
        }

        if (cancelStatus === "rejected") {
            state.cancelFormOpen = false;
            dom.confirmCancelArea.innerHTML = `
                <div class="cancel-state-box cancel-state-box--rejected">
                    <strong>Pengajuan Pembatalan Ditolak Resto</strong>
                    <p>Pengajuan pembatalan Anda telah ditolak oleh pihak resto sehingga pesanan <strong>tidak dapat dibatalkan</strong> dan tetap dilanjutkan.</p>
                    ${sd.cancel_decision_note ? `<p class="cancel-decision-quote"><strong>Alasan resto:</strong> ${escapeHtml(sd.cancel_decision_note)}</p>` : ""}
                    ${sd.cancel_decided_at ? `<span class="cancel-meta-time">Diputuskan: ${escapeHtml(sd.cancel_decided_at)}</span>` : ""}
                </div>
            `;
            return;
        }

        if (cancelStatus === "pending") {
            state.cancelFormOpen = false;
            const followupUrl = buildCancelFollowupWaUrl(order, sd.cancel_reason || "-");
            dom.confirmCancelArea.innerHTML = `
                <div class="cancel-state-box cancel-state-box--pending">
                    <strong>Pengajuan Pembatalan Menunggu Persetujuan Resto</strong>
                    <p>Pembatalan belum berlaku sampai disetujui oleh pihak resto. Jika resto menolak atau pesanan mulai diproses, pesanan tidak dapat dibatalkan.</p>
                    ${sd.cancel_reason ? `<p class="cancel-decision-quote"><strong>Alasan Anda:</strong> ${escapeHtml(sd.cancel_reason)}</p>` : ""}
                    ${sd.cancel_requested_at ? `<span class="cancel-meta-time">Diajukan: ${escapeHtml(sd.cancel_requested_at)}</span>` : ""}
                    <a href="${escapeHtml(followupUrl)}" target="_blank" rel="noopener noreferrer" class="btn-cancel-wa-link">Kabari Admin via WhatsApp ↗</a>
                </div>
            `;
            return;
        }

        // Allowed: status === 'baru' && cancel_status === 'none'
        if (state.cancelFormOpen) {
            dom.confirmCancelArea.innerHTML = `
                <form class="cancel-request-form" id="cancel-request-form" novalidate>
                    <label for="cancel-reason-input" class="option-label">Alasan Pengajuan Pembatalan <span class="required-star">*</span></label>
                    <textarea id="cancel-reason-input" class="modal-note-input form-textarea" rows="2" maxlength="250" placeholder="Contoh: Salah pilih menu / salah alamat pengantaran (min. 5 karakter)" required></textarea>
                    <p class="cancel-policy-note">Pengajuan ini memerlukan persetujuan pihak resto. Jika ditolak atau pesanan sudah diproses, pembatalan tidak dapat dilakukan.</p>
                    <p class="field-error" id="cancel-request-error" role="alert" hidden></p>
                    <div class="cancel-form-actions">
                        <button type="button" class="btn btn-outline btn-sm-block" id="btn-close-cancel-form">Batal</button>
                        <button type="submit" class="btn btn-danger-outline btn-sm-block" id="btn-submit-cancel-request">Kirim Pengajuan</button>
                    </div>
                </form>
            `;
        } else {
            dom.confirmCancelArea.innerHTML = `
                <p class="cancel-policy-note">Pembatalan hanya dapat diajukan sebelum pesanan diproses dan memerlukan persetujuan resto. Jika ditolak atau sudah diproses, pesanan tidak dapat dibatalkan.</p>
                <button type="button" class="btn btn-danger-outline btn-full" id="btn-open-cancel-form">Ajukan Pembatalan Pesanan</button>
            `;
        }
    }

    async function fetchOrderLiveStatus({ silent = false } = {}) {
        if (!state.lastOrder) return null;
        if (state.orderSavePromise) {
            await state.orderSavePromise.catch(() => null);
        }
        const order = state.lastOrder;
        if (!order || !order.id || !order.token) {
            if (!silent) showToast("Status pesanan belum tersinkron dengan server.");
            return null;
        }
        try {
            const url = `${API_URLS.orders}/${encodeURIComponent(order.id)}/status?token=${encodeURIComponent(order.token)}`;
            const res = await fetch(url, {
                method: "GET",
                credentials: "same-origin",
                headers: { Accept: "application/json", "X-Order-Token": order.token }
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok && data.order) {
                order.statusData = data.order;
                saveActiveOrder();
                renderOrderStatusPanel();
                if (!silent) {
                    const pres = getOrderStatusPresentation(data.order);
                    showToast(`Status pesanan: ${pres.label}`);
                }
                return data.order;
            }
            if (!silent) {
                showToast(data.message || "Gagal memeriksa status pesanan.");
            }
        } catch (_) {
            if (!silent) showToast("Tidak dapat terhubung ke server.");
        }
        return null;
    }

    async function submitCancellationRequest(reasonText) {
        const errEl = document.getElementById("cancel-request-error");
        const submitBtn = document.getElementById("btn-submit-cancel-request");
        const reason = String(reasonText || "").trim();

        if (reason.length < 5) {
            if (errEl) {
                errEl.textContent = "Mohon tuliskan alasan pembatalan minimal 5 karakter.";
                errEl.hidden = false;
            }
            return;
        }

        if (state.orderSavePromise) {
            await state.orderSavePromise.catch(() => null);
        }

        const order = state.lastOrder;
        if (!order || !order.id || !order.token) {
            if (errEl) {
                errEl.textContent = "Data pesanan belum siap di server. Coba beberapa detik lagi.";
                errEl.hidden = false;
            }
            return;
        }

        if (errEl) errEl.hidden = true;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "Mengirim...";
        }

        try {
            const headers = {
                "Content-Type": "application/json",
                Accept: "application/json",
                "X-Order-Token": order.token
            };
            const csrfMeta = document.querySelector('meta[name="csrf-token"]');
            if (csrfMeta && csrfMeta.content) {
                headers["X-CSRF-TOKEN"] = csrfMeta.content;
            }

            const res = await fetch(`${API_URLS.orders}/${encodeURIComponent(order.id)}/cancel-request`, {
                method: "POST",
                credentials: "same-origin",
                headers,
                body: JSON.stringify({ token: order.token, reason })
            });
            const data = await res.json().catch(() => ({}));

            if (data.order) {
                order.statusData = data.order;
                saveActiveOrder();
            }

            if (res.ok && data.ok) {
                state.cancelFormOpen = false;
                renderOrderStatusPanel();
                showToast(data.message || "Pengajuan pembatalan dikirim.");
            } else {
                const msg = (data.errors && Object.values(data.errors).flat()[0])
                    || data.message
                    || "Pengajuan pembatalan tidak dapat diproses.";
                if (data.order && !data.order.can_request_cancel) {
                    state.cancelFormOpen = false;
                    renderOrderStatusPanel();
                    showToast(msg);
                } else if (errEl) {
                    errEl.textContent = msg;
                    errEl.hidden = false;
                }
            }
        } catch (_) {
            if (errEl) {
                errEl.textContent = "Gagal menghubungi server. Silakan coba lagi.";
                errEl.hidden = false;
            }
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = "Kirim Pengajuan";
            }
        }
    }

    function showCheckoutActiveView() {
        stopOrderStatusPolling();
        dom.cartConfirmationView.hidden = true;
        dom.cartActiveView.hidden = false;
        dom.cartDrawerEyebrow.textContent = "Ringkasan & Checkout";
        dom.cartDrawerTitle.textContent = "Pesanan Anda";
        applyOrderTypeUI();
    }

    function showOrderConfirmationView(order) {
        dom.confirmOrderId.textContent = `ID: ${order.id}`;
        dom.confirmOrderTime.textContent = order.timestamp;
        dom.confirmSummaryPreview.textContent = order.message;
        dom.confirmReopenWa.href = order.waUrl;
        dom.confirmCopyBtn.classList.remove("is-copied");
        const copySpan = dom.confirmCopyBtn.querySelector("span");
        if (copySpan) copySpan.textContent = "Salin Ringkasan Pesanan";

        dom.cartActiveView.hidden = true;
        dom.cartConfirmationView.hidden = false;
        dom.cartDrawerEyebrow.textContent = "Status & Konfirmasi";
        dom.cartDrawerTitle.textContent = "Pesanan Anda";
        renderOrderStatusPanel();
        startOrderStatusPolling();
    }

    function openTrackedOrderDrawer() {
        if (!state.lastOrder) return;
        showOrderConfirmationView(state.lastOrder);
        dom.cartDrawer.hidden = false;
        syncBodyScrollLock();
        fetchOrderLiveStatus({ silent: true });
        dom.closeCartDrawer.focus();
    }

    function logOrderToBackend(orderId) {
        if (!API_URLS.orders || window.location.protocol === "file:") return Promise.resolve(null);
        const totals = getCartTotals();
        const delivery = calculateDeliverySummary();
        const fee = state.orderType === "pickup" || delivery.isPendingPin ? 0 : delivery.fee;
        const payload = {
            order_code: orderId,
            order_type: state.orderType,
            customer_name: dom.orderCustomerName.value.trim(),
            customer_address: state.orderType === "delivery" ? dom.orderCustomerAddress.value.trim() : "",
            customer_note: dom.orderCustomerNote.value.trim(),
            customer_lat: state.location ? state.location.lat : null,
            customer_lng: state.location ? state.location.lng : null,
            customer_maps_url: state.location
                ? state.location.mapsUrl
                : (dom.orderManualMaps ? dom.orderManualMaps.value.trim() : ""),
            distance_km: delivery.distanceKm,
            subtotal: totals.subtotal,
            delivery_fee: fee,
            grand_total: totals.subtotal + fee,
            payment_method: state.selectedPayment,
            items: state.cart.map((entry) => ({
                id: entry.itemId,
                name: entry.name,
                price: entry.price,
                qty: entry.qty,
                option: entry.option,
                note: entry.note
            }))
        };

        const headers = { "Content-Type": "application/json", Accept: "application/json" };
        const csrfMeta = document.querySelector('meta[name="csrf-token"]');
        if (csrfMeta && csrfMeta.content) {
            headers["X-CSRF-TOKEN"] = csrfMeta.content;
        }

        const promise = fetch(API_URLS.orders, {
            method: "POST",
            credentials: "same-origin",
            headers,
            body: JSON.stringify(payload),
            keepalive: true
        })
            .then((res) => res.json().catch(() => null))
            .then((data) => {
                if (data && data.ok && state.lastOrder) {
                    if (data.order_code) {
                        state.lastOrder.id = data.order_code;
                        if (dom.confirmOrderId) dom.confirmOrderId.textContent = `ID: ${data.order_code}`;
                    }
                    if (data.customer_token) {
                        state.lastOrder.token = data.customer_token;
                    }
                    if (data.order) {
                        state.lastOrder.statusData = data.order;
                    }
                    saveActiveOrder();
                    renderOrderStatusPanel();
                    startOrderStatusPolling();
                }
                return data;
            })
            .catch(() => null);

        state.orderSavePromise = promise;
        return promise;
    }

    function handleOrderSubmit() {
        if (!validateOrderForm()) return;

        const orderId = generateOrderId();
        const timestamp = formatOrderTimestamp();
        const message = buildStructuredOrderMessage(orderId, timestamp);
        const waUrl = `https://wa.me/${state.selectedWaNumber}?text=${encodeURIComponent(message)}`;

        state.cancelFormOpen = false;
        state.lastOrder = {
            id: orderId,
            token: "",
            timestamp,
            message,
            waUrl,
            waNumber: state.selectedWaNumber,
            statusData: null
        };
        saveCustomerDraft();
        saveActiveOrder();
        logOrderToBackend(orderId);

        window.open(waUrl, "_blank", "noopener,noreferrer");
        showOrderConfirmationView(state.lastOrder);
        showToast("Ringkasan pesanan siap dikirim di WhatsApp!");
    }

    async function copyOrderSummary() {
        if (!state.lastOrder || !state.lastOrder.message) return;
        const text = state.lastOrder.message;
        let copied = false;

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                copied = true;
            }
        } catch (_) {
            copied = false;
        }

        if (!copied) {
            try {
                const ta = document.createElement("textarea");
                ta.value = text;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                copied = document.execCommand("copy");
                document.body.removeChild(ta);
            } catch (_) {
                copied = false;
            }
        }

        const copySpan = dom.confirmCopyBtn.querySelector("span");
        if (copied) {
            dom.confirmCopyBtn.classList.add("is-copied");
            if (copySpan) copySpan.textContent = "Tersalin!";
            showToast("Ringkasan pesanan berhasil disalin");
            setTimeout(() => {
                dom.confirmCopyBtn.classList.remove("is-copied");
                if (copySpan) copySpan.textContent = "Salin Ringkasan Pesanan";
            }, 2400);
        } else {
            showToast("Gagal menyalin otomatis. Silakan salin teks secara manual.");
        }
    }

    // =========================================================================
    // Item Detail Quick-View Modal & Drawer Open/Close
    // =========================================================================
    function openItemModal(itemId) {
        const item = findItemById(itemId);
        if (!item) return;

        state.modalItem = item;
        state.modalQty = 1;
        dom.modalItemNote.value = "";

        dom.modalItemImage.src = item.image;
        dom.modalItemImage.alt = item.name;
        dom.modalItemCategory.textContent = CATEGORY_LABELS[item.category] || item.category;

        if (item.badge) {
            dom.modalItemBadge.textContent = item.badge;
            dom.modalItemBadge.className = `status-badge ${getBadgeModifier(item.badge)}`;
            dom.modalItemBadge.hidden = false;
        } else {
            dom.modalItemBadge.hidden = true;
        }

        dom.modalItemTitle.textContent = item.name;
        dom.modalItemPrice.textContent = formatRupiah(item.price);
        const simpleDesc = (item.description || "").trim();
        dom.modalItemDesc.textContent = simpleDesc;
        dom.modalItemDesc.hidden = !simpleDesc;

        const preset = OPTION_PRESETS[item.optionsType];
        if (preset) {
            state.modalOption = preset.choices[preset.defaultIndex] || preset.choices[0];
            dom.modalOptionLabel.textContent = preset.label;
            dom.modalOptionPills.innerHTML = preset.choices.map((choice) => `
                <button type="button"
                        class="option-pill ${choice === state.modalOption ? "active" : ""}"
                        data-modal-option="${escapeHtml(choice)}">
                    ${escapeHtml(choice)}
                </button>
            `).join("");
            dom.modalOptionGroup.hidden = false;
        } else {
            state.modalOption = "";
            dom.modalOptionPills.innerHTML = "";
            dom.modalOptionGroup.hidden = true;
        }

        syncModalComputedUI();
        dom.itemModal.hidden = false;
        syncBodyScrollLock();
        dom.closeItemModal.focus();
    }

    function syncModalComputedUI() {
        if (!state.modalItem) return;
        const subtotal = state.modalItem.price * state.modalQty;
        dom.modalQtyValue.textContent = String(state.modalQty);
        dom.modalAddSubtotal.textContent = formatRupiah(subtotal);
        dom.modalDirectWa.href = buildSingleItemWaUrl(
            state.modalItem,
            state.modalQty,
            state.modalOption,
            dom.modalItemNote.value.trim()
        );
    }

    function closeItemModal() {
        dom.itemModal.hidden = true;
        state.modalItem = null;
        syncBodyScrollLock();
    }

    function openCartDrawer() {
        clearValidationErrors();
        renderCartDrawer();
        showCheckoutActiveView();
        dom.cartDrawer.hidden = false;
        syncBodyScrollLock();
        if (state.orderType === "delivery") {
            initMapIfNeeded();
        }
        dom.closeCartDrawer.focus();
    }

    function closeCartDrawer() {
        stopOrderStatusPolling();
        dom.cartDrawer.hidden = true;
        syncBodyScrollLock();
    }

    // =========================================================================
    // Discreet Admin Access (Keyboard Ctrl/Cmd+Shift+A & Mobile 5-Tap Trigger)
    // =========================================================================
    function isTypingInEditableField(target) {
        const checkEl = (el) => {
            if (!el || el.nodeType !== 1) return false;
            if (el.isContentEditable) return true;
            const tag = el.tagName ? el.tagName.toLowerCase() : "";
            if (tag === "input" || tag === "textarea" || tag === "select") return true;
            return Boolean(el.closest && el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"));
        };
        return checkEl(target) || checkEl(document.activeElement);
    }

    async function checkAdminSessionAuthenticated() {
        // Query live server session endpoint first (fails closed -> false if unavailable)
        if (ADMIN_CONFIG.sessionCheckUrl && window.location.protocol !== "file:") {
            const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
            const timeoutId = controller ? setTimeout(() => controller.abort(), 2000) : null;

            try {
                const res = await fetch(ADMIN_CONFIG.sessionCheckUrl, {
                    method: "GET",
                    credentials: "same-origin",
                    headers: { Accept: "application/json" },
                    signal: controller ? controller.signal : undefined
                });
                if (res.ok) {
                    const contentType = res.headers.get("content-type") || "";
                    if (contentType.includes("application/json")) {
                        const data = await res.json();
                        return Boolean(data && (data.authenticated === true || data.loggedIn === true));
                    }
                }
            } catch (_) {
                // Fall through to server-rendered attribute check
            } finally {
                if (timeoutId) clearTimeout(timeoutId);
            }
        }

        return window.SNACKER_ADMIN_AUTHENTICATED === true || document.body.dataset.adminAuthenticated === "true";
    }

    function openAdminLoginModal() {
        if (!dom.adminLoginModal) {
            window.location.href = ADMIN_CONFIG.loginUrl;
            return;
        }

        // Close other overlays neatly before showing Admin Login Modal
        if (!dom.itemModal.hidden) dom.itemModal.hidden = true;
        if (!dom.cartDrawer.hidden) dom.cartDrawer.hidden = true;

        dom.adminLoginForm.setAttribute("action", ADMIN_CONFIG.loginUrl);
        dom.adminPassword.value = "";
        dom.adminPassword.type = "password";
        dom.toggleAdminPassword.setAttribute("aria-pressed", "false");
        dom.adminLoginError.hidden = true;
        dom.adminLoginError.textContent = "";

        dom.adminLoginModal.hidden = false;
        syncBodyScrollLock();

        // Auto-focus username/email input
        setTimeout(() => {
            if (dom.adminUsername) dom.adminUsername.focus();
        }, 40);
    }

    function closeAdminLoginModal() {
        if (!dom.adminLoginModal) return;
        dom.adminLoginModal.hidden = true;
        dom.adminPassword.value = "";
        dom.adminPassword.type = "password";
        dom.toggleAdminPassword.setAttribute("aria-pressed", "false");
        dom.adminLoginError.hidden = true;
        syncBodyScrollLock();
    }

    async function triggerAdminAccess() {
        if (state.adminCheckInFlight) return;
        state.adminCheckInFlight = true;
        try {
            const isAuthenticated = await checkAdminSessionAuthenticated();
            if (isAuthenticated) {
                window.location.href = ADMIN_CONFIG.dashboardUrl;
            } else {
                openAdminLoginModal();
            }
        } finally {
            state.adminCheckInFlight = false;
        }
    }

    function bindSecretTapTrigger(element, preventJumpOnRapidTap) {
        if (!element) return;
        let tapTimestamps = [];

        element.addEventListener("click", (e) => {
            const now = Date.now();
            tapTimestamps = tapTimestamps.filter((ts) => now - ts <= ADMIN_CONFIG.tapWindowMs);
            tapTimestamps.push(now);

            // Prevent anchor scroll jump while rapidly tapping the header logo
            if (preventJumpOnRapidTap && tapTimestamps.length >= 2) {
                e.preventDefault();
            }

            if (tapTimestamps.length >= ADMIN_CONFIG.requiredTaps) {
                e.preventDefault();
                tapTimestamps = [];
                triggerAdminAccess();
            }
        });
    }

    async function handleAdminLoginSubmit(e) {
        e.preventDefault();
        dom.adminLoginError.hidden = true;

        const username = dom.adminUsername.value.trim();
        const password = dom.adminPassword.value;

        if (!username || !password) {
            dom.adminLoginError.textContent = "Mohon masukkan username/email dan kata sandi admin.";
            dom.adminLoginError.hidden = false;
            (!username ? dom.adminUsername : dom.adminPassword).focus();
            return;
        }

        const submitSpan = dom.adminLoginSubmit.querySelector("span");
        dom.adminLoginSubmit.disabled = true;
        if (submitSpan) submitSpan.textContent = "Memverifikasi...";

        const headers = {
            "Content-Type": "application/json",
            Accept: "application/json"
        };
        const csrfMeta = document.querySelector('meta[name="csrf-token"]');
        if (csrfMeta && csrfMeta.content) {
            headers["X-CSRF-TOKEN"] = csrfMeta.content;
        }

        try {
            const res = await fetch(ADMIN_CONFIG.loginUrl, {
                method: "POST",
                credentials: "same-origin",
                headers,
                body: JSON.stringify({ username, email: username, password })
            });

            if (res.ok) {
                let redirectUrl = ADMIN_CONFIG.dashboardUrl;
                try {
                    const data = await res.json();
                    if (data && data.redirect) redirectUrl = data.redirect;
                } catch (_) {
                    // Use default dashboard URL when server returns non-JSON 2xx
                }
                window.location.href = redirectUrl;
                return;
            }

            if (res.status === 401 || res.status === 403 || res.status === 422) {
                let errMsg = "Username/email atau kata sandi admin tidak valid.";
                try {
                    const data = await res.json();
                    if (data && data.message) errMsg = data.message;
                } catch (_) {
                    // Use default invalid credentials message
                }
                dom.adminLoginError.textContent = errMsg;
                dom.adminLoginError.hidden = false;
                dom.adminPassword.value = "";
                dom.adminPassword.focus();
                return;
            }

            dom.adminLoginError.textContent =
                `Endpoint autentikasi server (${ADMIN_CONFIG.loginUrl}) belum aktif atau tidak merespons (HTTP ${res.status}). Verifikasi password tetap wajib melalui server.`;
            dom.adminLoginError.hidden = false;
        } catch (_) {
            dom.adminLoginError.textContent =
                `Tidak dapat terhubung ke server autentikasi (${ADMIN_CONFIG.loginUrl}). Pastikan backend admin sedang aktif.`;
            dom.adminLoginError.hidden = false;
        } finally {
            dom.adminLoginSubmit.disabled = false;
            if (submitSpan) submitSpan.textContent = "Masuk ke Dashboard";
        }
    }

    // =========================================================================
    // Event Listeners
    // =========================================================================
    function scrollToMenuTopIfNeeded(smooth = true) {
        const menuSection = document.getElementById("menu");
        if (!menuSection) return;
        const headerH = dom.header ? dom.header.offsetHeight : 70;
        const rect = menuSection.getBoundingClientRect();
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

        // Immediately clamp if current scroll position overshoots shortened page height (prevents iOS blank space)
        if (window.scrollY > maxScroll) {
            window.scrollTo({ top: Math.max(0, menuSection.offsetTop - headerH - 8), behavior: "auto" });
            return;
        }

        // If user switched category while scrolled deep into the menu, return cleanly to top of menu section
        if (rect.top < headerH) {
            window.scrollTo({
                top: Math.max(0, menuSection.offsetTop - headerH - 8),
                behavior: smooth ? "smooth" : "auto"
            });
        }
    }

    function bindEvents() {
        window.addEventListener("scroll", () => {
            dom.header.classList.toggle("is-scrolled", window.scrollY > 14);
        }, { passive: true });

        dom.mobileToggle.addEventListener("click", () => {
            const isHidden = dom.mobileDrawer.hidden;
            dom.mobileDrawer.hidden = !isHidden;
            dom.mobileToggle.setAttribute("aria-expanded", String(isHidden));
        });

        dom.mobileDrawer.addEventListener("click", (e) => {
            if (e.target.closest("a")) {
                dom.mobileDrawer.hidden = true;
                dom.mobileToggle.setAttribute("aria-expanded", "false");
            }
        });

        if (dom.heroFeaturedTrigger) {
            dom.heroFeaturedTrigger.addEventListener("click", () => {
                openItemModal(dom.heroFeaturedTrigger.dataset.itemId);
            });
        }

        dom.categoryPills.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-category]");
            if (!btn) return;
            state.activeCategory = btn.dataset.category;
            renderCategoryPills();
            renderMenuCatalog();
            scrollToMenuTopIfNeeded(true);
        });

        dom.searchInput.addEventListener("input", () => {
            state.searchQuery = dom.searchInput.value;
            dom.searchClearBtn.hidden = state.searchQuery.length === 0;
            renderMenuCatalog();
            scrollToMenuTopIfNeeded(false);
        });

        dom.searchClearBtn.addEventListener("click", () => {
            dom.searchInput.value = "";
            state.searchQuery = "";
            dom.searchClearBtn.hidden = true;
            dom.searchInput.focus();
            renderMenuCatalog();
        });

        dom.resetFilterBtn.addEventListener("click", () => {
            state.activeCategory = "semua";
            state.searchQuery = "";
            dom.searchInput.value = "";
            dom.searchClearBtn.hidden = true;
            renderCategoryPills();
            renderMenuCatalog();
        });

        dom.bestsellerGrid.addEventListener("click", (e) => {
            const trigger = e.target.closest("[data-open-modal]");
            if (trigger) openItemModal(trigger.dataset.openModal);
        });

        dom.bestsellerGrid.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                const trigger = e.target.closest("[data-open-modal]");
                if (trigger) {
                    e.preventDefault();
                    openItemModal(trigger.dataset.openModal);
                }
            }
        });

        dom.menuCatalog.addEventListener("click", (e) => {
            const addBtn = e.target.closest("[data-quick-add]");
            if (addBtn) {
                const item = findItemById(addBtn.dataset.quickAdd);
                if (item) {
                    const preset = OPTION_PRESETS[item.optionsType];
                    const defaultOpt = preset ? preset.choices[preset.defaultIndex] : "";
                    addToCart(item, 1, defaultOpt, "");
                    showToast(`${item.name} ditambahkan ke pesanan`);
                }
                return;
            }

            const minusBtn = e.target.closest("[data-quick-minus]");
            if (minusBtn) {
                decrementMenuQuick(minusBtn.dataset.quickMinus);
                return;
            }

            const openTrigger = e.target.closest("[data-open-modal]");
            if (openTrigger) {
                openItemModal(openTrigger.dataset.openModal);
            }
        });

        dom.menuCatalog.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                const openTrigger = e.target.closest(".menu-card-clickable[data-open-modal]");
                if (openTrigger) {
                    e.preventDefault();
                    openItemModal(openTrigger.dataset.openModal);
                }
            }
        });

        // Item Modal
        dom.closeItemModal.addEventListener("click", closeItemModal);
        dom.itemModal.addEventListener("click", (e) => {
            if (e.target === dom.itemModal) closeItemModal();
        });

        dom.modalOptionPills.addEventListener("click", (e) => {
            const pill = e.target.closest("[data-modal-option]");
            if (!pill) return;
            state.modalOption = pill.dataset.modalOption;
            dom.modalOptionPills.querySelectorAll(".option-pill").forEach((el) => {
                el.classList.toggle("active", el === pill);
            });
            syncModalComputedUI();
        });

        dom.modalItemNote.addEventListener("input", syncModalComputedUI);

        dom.modalQtyMinus.addEventListener("click", () => {
            if (state.modalQty > 1) {
                state.modalQty -= 1;
                syncModalComputedUI();
            }
        });

        dom.modalQtyPlus.addEventListener("click", () => {
            if (state.modalQty < 50) {
                state.modalQty += 1;
                syncModalComputedUI();
            }
        });

        dom.modalAddToCart.addEventListener("click", () => {
            if (!state.modalItem) return;
            const addedName = state.modalItem.name;
            addToCart(
                state.modalItem,
                state.modalQty,
                state.modalOption,
                dom.modalItemNote.value.trim()
            );
            closeItemModal();
            showToast(`${addedName} ditambahkan ke daftar pesanan`);
        });

        // Cart Drawer
        dom.openCartDrawerBtn.addEventListener("click", openCartDrawer);
        dom.headerCartBtn.addEventListener("click", openCartDrawer);
        dom.closeCartDrawer.addEventListener("click", closeCartDrawer);
        dom.cartDrawer.addEventListener("click", (e) => {
            if (e.target === dom.cartDrawer) closeCartDrawer();
        });

        dom.cartItemsList.addEventListener("click", (e) => {
            const decBtn = e.target.closest("[data-cart-dec]");
            if (decBtn) {
                updateCartEntryQty(decBtn.dataset.cartDec, -1);
                return;
            }
            const incBtn = e.target.closest("[data-cart-inc]");
            if (incBtn) {
                updateCartEntryQty(incBtn.dataset.cartInc, 1);
            }
        });

        dom.clearCartBtn.addEventListener("click", () => {
            clearCart();
            showToast("Daftar pesanan dikosongkan");
        });

        // Order Type Toggle
        dom.orderTypeToggle.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-order-type]");
            if (!btn) return;
            const nextType = btn.dataset.orderType;
            if (nextType === state.orderType) return;
            state.orderType = nextType;
            applyOrderTypeUI();
        });

        // Form Fields
        dom.orderCustomerName.addEventListener("input", () => {
            if (dom.orderCustomerName.value.trim()) {
                dom.orderCustomerName.classList.remove("input-invalid");
                dom.errorCustomerName.hidden = true;
            }
            dom.cartFormError.hidden = true;
            saveCustomerDraft();
        });

        dom.orderCustomerAddress.addEventListener("input", () => {
            if (dom.orderCustomerAddress.value.trim()) {
                dom.orderCustomerAddress.classList.remove("input-invalid");
                dom.errorCustomerAddress.hidden = true;
            }
            dom.cartFormError.hidden = true;
            saveCustomerDraft();
        });

        dom.orderCustomerNote.addEventListener("input", saveCustomerDraft);

        dom.orderManualMaps.addEventListener("change", () => {
            const parsed = parseCoordinatesFromText(dom.orderManualMaps.value);
            if (parsed) {
                setPinLocation(parsed.lat, parsed.lng, { fitBounds: true, reverseGeocode: false });
            }
            saveCustomerDraft();
        });
        dom.orderManualMaps.addEventListener("input", () => {
            if (isValidManualMapsInput(dom.orderManualMaps.value)) {
                if (dom.mapPickerBlock) dom.mapPickerBlock.classList.remove("location-invalid");
                if (dom.errorDeliveryLocation) dom.errorDeliveryLocation.hidden = true;
                dom.orderManualMaps.classList.remove("input-invalid");
                dom.cartFormError.hidden = true;
            }
            saveCustomerDraft();
        });

        // Map Controls
        dom.btnUseMyLocation.addEventListener("click", locateCurrentUser);
        dom.btnMapSearch.addEventListener("click", searchMapLocation);
        dom.mapSearchInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                searchMapLocation();
            }
        });

        dom.mapSearchResults.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-search-lat]");
            if (!btn) return;
            const lat = parseFloat(btn.dataset.searchLat);
            const lng = parseFloat(btn.dataset.searchLng);
            const label = btn.dataset.searchLabel || "";
            dom.mapSearchResults.hidden = true;
            setPinLocation(lat, lng, { fitBounds: true, label, reverseGeocode: false });
            if (!dom.orderCustomerAddress.value.trim() && label) {
                dom.orderCustomerAddress.value = label;
                dom.orderCustomerAddress.classList.remove("input-invalid");
                dom.errorCustomerAddress.hidden = true;
                saveCustomerDraft();
            }
            showToast("Lokasi dipilih & ongkir otomatis dihitung");
        });

        dom.btnFillAddrFromPin.addEventListener("click", () => {
            if (state.location && state.location.geocodedAddress) {
                dom.orderCustomerAddress.value = state.location.geocodedAddress;
                dom.orderCustomerAddress.classList.remove("input-invalid");
                dom.errorCustomerAddress.hidden = true;
                saveCustomerDraft();
                showToast("Alamat diisi dari pin peta");
            }
        });

        dom.btnClearPin.addEventListener("click", () => {
            clearPinLocation();
            showToast("Pin lokasi dihapus");
        });

        // Payment & Admin WA Selector Pills
        dom.cartPaymentPills.addEventListener("click", (e) => {
            const pill = e.target.closest("[data-payment]");
            if (!pill) return;
            state.selectedPayment = pill.dataset.payment;
            dom.cartPaymentPills.querySelectorAll(".option-pill").forEach((el) => {
                el.classList.toggle("active", el === pill);
            });
            renderPaymentDetailBox();
        });

        if (dom.paymentDetailBox) {
            dom.paymentDetailBox.addEventListener("click", async (e) => {
                const copyBtn = e.target.closest("[data-copy-account]");
                if (!copyBtn) return;
                const num = copyBtn.dataset.copyAccount;
                const label = copyBtn.dataset.copyLabel || "Nomor";
                const ok = await copyTextToClipboard(num);
                if (ok) {
                    const span = copyBtn.querySelector("span");
                    copyBtn.classList.add("is-copied");
                    if (span) span.textContent = "Tersalin!";
                    showToast(`Nomor ${label} (${num}) berhasil disalin`);
                    setTimeout(() => {
                        copyBtn.classList.remove("is-copied");
                        if (span) span.textContent = "Salin Nomor";
                    }, 2200);
                }
            });
        }

        dom.cartAdminPills.addEventListener("click", (e) => {
            const pill = e.target.closest("[data-wa]");
            if (!pill) return;
            state.selectedWaNumber = pill.dataset.wa;
            dom.cartAdminPills.querySelectorAll(".option-pill").forEach((el) => {
                el.classList.toggle("active", el === pill);
            });
        });

        // Submit Order
        dom.cartSubmitWaBtn.addEventListener("click", handleOrderSubmit);
        dom.cartCheckoutForm.addEventListener("submit", (e) => {
            e.preventDefault();
            handleOrderSubmit();
        });

        // Confirmation View & Live Order Status / Cancellation
        if (dom.headerOrderStatusBtn) {
            dom.headerOrderStatusBtn.addEventListener("click", openTrackedOrderDrawer);
        }
        dom.confirmCopyBtn.addEventListener("click", copyOrderSummary);
        if (dom.confirmRefreshStatusBtn) {
            dom.confirmRefreshStatusBtn.addEventListener("click", () => fetchOrderLiveStatus({ silent: false }));
        }
        if (dom.confirmCancelArea) {
            dom.confirmCancelArea.addEventListener("click", (e) => {
                if (e.target.closest("#btn-open-cancel-form")) {
                    state.cancelFormOpen = true;
                    renderOrderStatusPanel();
                    const input = document.getElementById("cancel-reason-input");
                    if (input) input.focus();
                    return;
                }
                if (e.target.closest("#btn-close-cancel-form")) {
                    state.cancelFormOpen = false;
                    renderOrderStatusPanel();
                }
            });
            dom.confirmCancelArea.addEventListener("submit", (e) => {
                if (e.target && e.target.id === "cancel-request-form") {
                    e.preventDefault();
                    const input = document.getElementById("cancel-reason-input");
                    submitCancellationRequest(input ? input.value : "");
                }
            });
        }
        dom.confirmNewOrderBtn.addEventListener("click", () => {
            clearCart();
            const st = state.lastOrder && state.lastOrder.statusData && state.lastOrder.statusData.status;
            if (st === "selesai" || st === "dibatalkan") {
                state.lastOrder = null;
                saveActiveOrder();
            }
            state.cancelFormOpen = false;
            showCheckoutActiveView();
            closeCartDrawer();
            showToast("Siap membuat pesanan baru!");
        });

        // Secret 5-tap triggers (Mobile & Touch fallback on header logo + footer "© 2026 SNACKER")
        bindSecretTapTrigger(dom.headerBrandTrigger, true);
        bindSecretTapTrigger(dom.footerBrandTrigger, false);

        // Admin Login Modal interactions
        if (dom.closeAdminModal) {
            dom.closeAdminModal.addEventListener("click", closeAdminLoginModal);
        }
        if (dom.adminLoginModal) {
            dom.adminLoginModal.addEventListener("click", (e) => {
                if (e.target === dom.adminLoginModal) closeAdminLoginModal();
            });
        }
        if (dom.toggleAdminPassword) {
            dom.toggleAdminPassword.addEventListener("click", () => {
                const isHidden = dom.adminPassword.type === "password";
                dom.adminPassword.type = isHidden ? "text" : "password";
                dom.toggleAdminPassword.setAttribute("aria-pressed", String(isHidden));
                dom.toggleAdminPassword.setAttribute("aria-label", isHidden ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
            });
        }
        if (dom.adminLoginForm) {
            dom.adminLoginForm.addEventListener("submit", handleAdminLoginSubmit);
        }

        // Global keyboard shortcuts:
        // 1) Escape -> close any open modal or drawer
        // 2) Ctrl + Shift + A (Windows/Linux) or Cmd + Shift + A (macOS) -> Admin access
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                if (dom.adminLoginModal && !dom.adminLoginModal.hidden) closeAdminLoginModal();
                if (!dom.itemModal.hidden) closeItemModal();
                if (!dom.cartDrawer.hidden) closeCartDrawer();
                return;
            }

            const isAdminCombo =
                (e.ctrlKey || e.metaKey) &&
                e.shiftKey &&
                !e.altKey &&
                (e.key || "").toLowerCase() === ADMIN_CONFIG.shortcutKey;

            if (isAdminCombo && !isTypingInEditableField(e.target)) {
                e.preventDefault();
                triggerAdminAccess();
            }
        });
    }

    // =========================================================================
    // Live Sync from PHP + SQLite Backend (falls back smoothly to static data)
    // =========================================================================
    async function syncFromDatabaseBackend() {
        if (!API_URLS.bootstrap || window.location.protocol === "file:") return;
        try {
            const res = await fetch(API_URLS.bootstrap, {
                method: "GET",
                credentials: "same-origin",
                headers: { Accept: "application/json" }
            });
            if (!res.ok) return;
            const ct = res.headers.get("content-type") || "";
            if (!ct.includes("application/json")) return;
            const data = await res.json();
            if (!data || !data.ok) return;

            if (data.config) {
                Object.assign(CONFIG, data.config);
                if (data.config.restaurantWhatsApp) {
                    DEFAULT_WA_NUMBER = data.config.restaurantWhatsApp;
                    state.selectedWaNumber = DEFAULT_WA_NUMBER;
                }
                if (data.config.restaurantOrigin) {
                    Object.assign(ORIGIN, data.config.restaurantOrigin);
                }
                if (data.config.deliveryPricing) {
                    Object.assign(PRICING, data.config.deliveryPricing);
                }
                // Sync Admin WA selector pills labels/numbers
                if (dom.cartAdminPills && data.config.whatsappPrimary && data.config.whatsappSecondary) {
                    const pills = dom.cartAdminPills.querySelectorAll(".option-pill");
                    if (pills[0]) {
                        pills[0].dataset.wa = data.config.whatsappPrimary.number;
                        pills[0].textContent = `Admin 1 (${data.config.whatsappPrimary.display})`;
                        pills[0].classList.add("active");
                    }
                    if (pills[1]) {
                        pills[1].dataset.wa = data.config.whatsappSecondary.number;
                        pills[1].textContent = `Admin 2 (${data.config.whatsappSecondary.display})`;
                        pills[1].classList.remove("active");
                    }
                }
            }

            if (Array.isArray(data.menu) && data.menu.length > 0) {
                MENU_ITEMS = data.menu;
            }

            renderCategoryPills();
            renderBestSellers();
            renderMenuCatalog();
            renderPaymentDetailBox();
            if (state.location) {
                computeInstantHaversineDistance(state.location.lat, state.location.lng);
                renderDistanceCard();
            }
            updateCartUI();
            updateCartFooterTotals();
        } catch (_) {
            // Silently preserve bundled menu-data.js fallback
        }
    }

    // =========================================================================
    // Initialize
    // =========================================================================
    document.addEventListener("DOMContentLoaded", () => {
        if (dom.cartAdminPills) {
            dom.cartAdminPills.querySelectorAll(".option-pill").forEach((pill) => {
                pill.classList.toggle("active", pill.dataset.wa === state.selectedWaNumber);
            });
        }

        restoreCustomerDraft();
        restoreActiveOrder();
        if (state.lastOrder && state.lastOrder.token) {
            fetchOrderLiveStatus({ silent: true });
        }
        renderCategoryPills();
        renderBestSellers();
        renderMenuCatalog();
        renderPaymentDetailBox();
        applyOrderTypeUI();
        bindEvents();
        syncFromDatabaseBackend();
    });
})();

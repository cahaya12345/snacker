(() => {
    "use strict";

    const ROUTES = window.SNACKER_ADMIN_ROUTES || {
        menusIndex: "/admin/menus",
        menusStore: "/admin/menus",
        menusBase: "/admin/menus",
        ordersIndex: "/admin/orders",
        ordersBase: "/admin/orders",
        settingsIndex: "/admin/settings",
        settingsUpdate: "/admin/settings",
        accountUpdate: "/admin/account",
        loginUrl: "/admin/login",
        placeholderImage: "/images/menu-placeholder.svg"
    };

    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || "";
    const state = {
        items: [],
        orders: [],
        settings: {},
        exportPreviewCategory: "makanan",
        toastTimer: null
    };

    const $ = (id) => document.getElementById(id);

    function formatRupiah(num) {
        return `Rp${new Intl.NumberFormat("id-ID").format(Number(num) || 0)}`;
    }

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function showToast(msg) {
        const toast = $("admin-toast");
        toast.textContent = msg;
        toast.hidden = false;
        clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(() => {
            toast.hidden = true;
        }, 2800);
    }

    async function apiFetch(url, options = {}) {
        const headers = Object.assign({ Accept: "application/json" }, options.headers || {});
        if (options.method && options.method !== "GET" && csrfToken) {
            headers["X-CSRF-TOKEN"] = csrfToken;
        }
        const res = await fetch(url, { credentials: "same-origin", ...options, headers });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
            window.location.href = ROUTES.loginUrl;
            throw new Error("Unauthorized");
        }
        if (!res.ok || data.ok === false) {
            const firstErr = data.errors ? Object.values(data.errors).flat()[0] : null;
            throw new Error(firstErr || data.message || "Terjadi kesalahan.");
        }
        return data;
    }

    function updateStats() {
        $("stat-total-menu").textContent = String(state.items.length);
        $("stat-active-menu").textContent = String(state.items.filter((i) => Number(i.is_available) === 1).length);
        $("stat-bestseller").textContent = String(state.items.filter((i) => Number(i.is_best_seller) === 1).length);
        $("stat-orders").textContent = String(state.orders.length);
    }

    function switchTab(tabName) {
        document.querySelectorAll(".tab-pill").forEach((btn) => {
            const active = btn.dataset.tab === tabName;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
        });
        document.querySelectorAll(".tab-panel").forEach((panel) => {
            panel.hidden = panel.id !== `panel-${tabName}`;
        });
    }

    // =========================================================================
    // Menu CRUD
    // =========================================================================
    async function loadMenu() {
        const data = await apiFetch(ROUTES.menusIndex);
        state.items = data.items || [];
        renderMenuTable();
        updateStats();
    }

    function renderMenuTable() {
        const q = $("admin-menu-search").value.trim().toLowerCase();
        const cat = $("admin-menu-cat-filter").value;

        const filtered = state.items.filter((item) => {
            if (cat !== "semua" && item.category !== cat) return false;
            if (!q) return true;
            return `${item.name} ${item.description} ${item.badge}`.toLowerCase().includes(q);
        });

        const tbody = $("admin-menu-tbody");
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">Tidak ada menu yang cocok.</td></tr>`;
            return;
        }

        tbody.innerHTML = filtered.map((item) => {
            const avail = Number(item.is_available) === 1;
            const best = Number(item.is_best_seller) === 1;
            const imgSrc = item.image_url || ROUTES.placeholderImage;
            return `
                <tr>
                    <td>
                        <div class="menu-cell">
                            <img src="${escapeHtml(imgSrc)}"
                                 alt="${escapeHtml(item.name)}"
                                 class="menu-thumb"
                                 loading="lazy"
                                 onerror="this.onerror=null;this.src='${escapeHtml(ROUTES.placeholderImage)}'">
                            <div>
                                <strong>${escapeHtml(item.name)}</strong>
                                <small>${escapeHtml(item.description)}</small>
                            </div>
                        </div>
                    </td>
                    <td><span class="pill-tag">${escapeHtml(item.category)}</span></td>
                    <td class="price-cell">${formatRupiah(item.price)}</td>
                    <td>${item.badge ? `<span class="pill-tag">${escapeHtml(item.badge)}</span>` : "—"}</td>
                    <td>
                        <button type="button"
                                class="switch-btn ${avail ? "is-on" : ""}"
                                data-toggle-id="${item.id}"
                                data-toggle-field="is_available"
                                data-toggle-next="${avail ? 0 : 1}">
                            ${avail ? "Tersedia" : "Habis"}
                        </button>
                    </td>
                    <td>
                        <button type="button"
                                class="switch-btn ${best ? "is-star" : ""}"
                                data-toggle-id="${item.id}"
                                data-toggle-field="is_best_seller"
                                data-toggle-next="${best ? 0 : 1}">
                            ${best ? "Best Seller" : "Biasa"}
                        </button>
                    </td>
                    <td class="col-actions">
                        <div class="action-pair">
                            <button type="button" class="btn btn-outline btn-sm" data-edit-id="${item.id}">Edit</button>
                            <button type="button" class="btn btn-danger-soft btn-sm" data-delete-id="${item.id}">Hapus</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join("");
    }

    function openMenuModal(item = null) {
        $("menu-editor-form").reset();
        if (item) {
            $("menu-modal-title").textContent = "Edit Menu";
            $("edit-id").value = item.id;
            $("edit-name").value = item.name;
            $("edit-category").value = item.category;
            $("edit-price").value = item.price;
            $("edit-badge").value = item.badge || "";
            $("edit-options-type").value = item.options_type || "none";
            $("edit-description").value = item.description || "";
            $("edit-image-current").value = item.image || "";
            $("edit-image-preview").src = item.image_url || ROUTES.placeholderImage;
            $("edit-sort-order").value = item.sort_order || 0;
            $("edit-is-available").checked = Number(item.is_available) === 1;
            $("edit-is-bestseller").checked = Number(item.is_best_seller) === 1;
        } else {
            $("menu-modal-title").textContent = "Tambah Menu Baru";
            $("edit-id").value = "0";
            $("edit-image-current").value = "";
            $("edit-image-preview").src = ROUTES.placeholderImage;
            $("edit-is-available").checked = true;
            $("edit-is-bestseller").checked = false;
        }
        $("menu-editor-modal").hidden = false;
        $("edit-name").focus();
    }

    function closeMenuModal() {
        $("menu-editor-modal").hidden = true;
    }

    // =========================================================================
    // Restaurant Menu Export (PDF & PNG Posters)
    // =========================================================================
    function updateExportCategoryCounts() {
        const includeUnavailable = Boolean($("export-include-unavailable")?.checked);
        ["makanan", "cemilan", "minuman"].forEach((cat) => {
            const count = state.items.filter(
                (it) => it.category === cat && (includeUnavailable || Number(it.is_available) === 1)
            ).length;
            const el = $(`export-count-${cat}`);
            if (el) el.textContent = `${count} menu`;
        });
    }

    async function renderExportPreview() {
        const stage = $("export-preview-stage");
        const exporter = window.SnackerMenuExporter;
        if (!stage || !exporter) return;

        stage.innerHTML = `<p class="export-preview-loading">Menyiapkan pratinjau daftar menu...</p>`;
        const includeUnavailable = Boolean($("export-include-unavailable")?.checked);

        try {
            const canvas = await exporter.renderCategoryPosterCanvas(
                state.exportPreviewCategory,
                state.items,
                state.settings,
                ROUTES,
                includeUnavailable
            );
            stage.innerHTML = "";
            stage.appendChild(canvas);
        } catch (err) {
            stage.innerHTML = `<p class="export-preview-loading">Gagal memuat pratinjau: ${escapeHtml(err.message || "Error")}</p>`;
        }
    }

    async function openExportModal() {
        const modal = $("menu-export-modal");
        if (!modal) return;
        modal.hidden = false;
        // Refresh live menus & settings so newly added items/prices/contacts are always included
        try {
            await Promise.all([loadMenu(), loadSettings()]);
        } catch (_) {
            // Fall back to already loaded state
        }
        updateExportCategoryCounts();
        document.querySelectorAll("[data-preview-cat]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.previewCat === state.exportPreviewCategory);
        });
        await renderExportPreview();
    }

    function closeExportModal() {
        const modal = $("menu-export-modal");
        if (modal) modal.hidden = true;
    }

    async function handleExportAction(btn) {
        const exporter = window.SnackerMenuExporter;
        if (!exporter) {
            showToast("Modul export menu belum siap.");
            return;
        }
        const action = btn.dataset.exportAction;
        const cat = btn.dataset.exportCat || state.exportPreviewCategory;
        const includeUnavailable = Boolean($("export-include-unavailable")?.checked);
        const origText = btn.textContent;

        btn.disabled = true;
        btn.textContent = "Memproses...";
        try {
            if (action === "all-pdf") {
                await exporter.downloadAllPdf(state.items, state.settings, ROUTES, includeUnavailable);
                showToast("PDF daftar menu lengkap berhasil diunduh");
            } else if (action === "all-png") {
                await exporter.downloadAllPngSeparate(state.items, state.settings, ROUTES, includeUnavailable);
                showToast("3 gambar daftar menu (Makanan, Cemilan, Minuman) berhasil diunduh");
            } else if (action === "cat-png") {
                await exporter.downloadCategoryPng(cat, state.items, state.settings, ROUTES, includeUnavailable);
                showToast(`Gambar menu ${cat} berhasil diunduh`);
            } else if (action === "cat-pdf") {
                await exporter.downloadCategoryPdf(cat, state.items, state.settings, ROUTES, includeUnavailable);
                showToast(`PDF menu ${cat} berhasil diunduh`);
            }
        } catch (err) {
            showToast(err.message || "Gagal membuat file daftar menu.");
        } finally {
            btn.disabled = false;
            btn.textContent = origText;
        }
    }

    // =========================================================================
    // Orders
    // =========================================================================
    async function loadOrders() {
        const data = await apiFetch(ROUTES.ordersIndex);
        state.orders = data.orders || [];
        renderOrders();
        updateStats();
    }

    function renderOrders() {
        const container = $("admin-orders-list");
        if (state.orders.length === 0) {
            container.innerHTML = `<div class="card-block empty-cell">Belum ada pesanan yang masuk. Pesanan pelanggan akan muncul otomatis di sini saat mereka mengirim pesanan ke WhatsApp.</div>`;
            return;
        }

        container.innerHTML = state.orders.map((order) => {
            const itemsHtml = (order.items || []).map((it) => {
                const extra = [it.option, it.note ? `Catatan: ${it.note}` : ""].filter(Boolean).join(" · ");
                return `<li><strong>${it.qty}×</strong> ${escapeHtml(it.name)} — ${formatRupiah((it.price || 0) * (it.qty || 1))}${extra ? ` <small style="color:var(--ink-muted)">(${escapeHtml(extra)})</small>` : ""}</li>`;
            }).join("");

            const mapsHtml = order.customer_maps_url
                ? `<a href="${escapeHtml(order.customer_maps_url)}" target="_blank" rel="noopener noreferrer">Buka Pin Lokasi Google Maps ↗</a>`
                : "";

            const cancelStatus = order.cancel_status || "none";
            const isTerminal = order.status === "selesai" || order.status === "dibatalkan";
            const isPendingCancel = cancelStatus === "pending";
            const statusDisabled = isTerminal || isPendingCancel ? "disabled" : "";
            const statusTitle = isPendingCancel
                ? "Putuskan pengajuan pembatalan terlebih dahulu"
                : (isTerminal ? "Pesanan final tidak dapat diubah" : "");

            let cancelPillHtml = "";
            let cancelSectionHtml = "";

            if (isPendingCancel) {
                cancelPillHtml = `<span class="pill-tag pill-tag--warn">Pengajuan Batal</span>`;
                cancelSectionHtml = `
                    <div class="order-cancel-review order-cancel-review--pending">
                        <div class="cancel-review-title">Pengajuan Pembatalan dari Pembeli ${order.cancel_requested_at ? `<small>(${escapeHtml(order.cancel_requested_at)})</small>` : ""}</div>
                        <p class="cancel-review-reason"><strong>Alasan pembeli:</strong> ${escapeHtml(order.cancel_reason || "-")}</p>
                        <input type="text"
                               class="input cancel-decision-input"
                               data-cancel-note-for="${order.id}"
                               placeholder="Tulis alasan penolakan / catatan resto (wajib jika menolak)..."
                               maxlength="250">
                        <div class="cancel-review-actions">
                            <button type="button" class="btn btn-danger-soft btn-sm" data-cancel-decision="approve" data-order-id="${order.id}">Setujui Pembatalan</button>
                            <button type="button" class="btn btn-primary btn-sm" data-cancel-decision="reject" data-mark-processing="1" data-order-id="${order.id}">Tolak &amp; Proses Pesanan</button>
                            <button type="button" class="btn btn-outline btn-sm" data-cancel-decision="reject" data-mark-processing="0" data-order-id="${order.id}">Tolak Pembatalan</button>
                        </div>
                    </div>
                `;
            } else if (cancelStatus === "rejected") {
                cancelPillHtml = `<span class="pill-tag pill-tag--danger">Batal Ditolak</span>`;
                cancelSectionHtml = `
                    <div class="order-cancel-review order-cancel-review--rejected">
                        <div class="cancel-review-title">Pembatalan Ditolak Resto ${order.cancel_decided_at ? `<small>(${escapeHtml(order.cancel_decided_at)})</small>` : ""}</div>
                        <p class="cancel-review-reason"><strong>Alasan pembeli:</strong> ${escapeHtml(order.cancel_reason || "-")} · <strong>Catatan resto:</strong> ${escapeHtml(order.cancel_decision_note || "-")}</p>
                    </div>
                `;
            } else if (cancelStatus === "approved") {
                cancelPillHtml = `<span class="pill-tag pill-tag--muted">Batal Disetujui</span>`;
                cancelSectionHtml = `
                    <div class="order-cancel-review order-cancel-review--approved">
                        <div class="cancel-review-title">Pembatalan Disetujui ${order.cancel_decided_at ? `<small>(${escapeHtml(order.cancel_decided_at)})</small>` : ""}</div>
                        <p class="cancel-review-reason"><strong>Alasan pembeli:</strong> ${escapeHtml(order.cancel_reason || "-")}${order.cancel_decision_note ? ` · <strong>Catatan:</strong> ${escapeHtml(order.cancel_decision_note)}` : ""}</p>
                    </div>
                `;
            }

            return `
                <article class="order-card ${isPendingCancel ? "order-card--cancel-pending" : ""}">
                    <div class="order-head">
                        <div class="order-meta">
                            <span class="order-code">${escapeHtml(order.order_code)}</span>
                            <span class="pill-tag">${order.order_type === "pickup" ? "Ambil di Tempat" : "Delivery"}</span>
                            <span class="pill-tag">${escapeHtml(order.payment_method)}</span>
                            ${cancelPillHtml}
                            <span class="order-time">${escapeHtml(order.created_at)}</span>
                        </div>
                        <div class="action-pair">
                            <select class="input" style="padding:0.35rem 0.65rem;font-size:0.8rem;" data-order-status="${order.id}" ${statusDisabled} title="${escapeHtml(statusTitle)}">
                                <option value="baru" ${order.status === "baru" ? "selected" : ""}>Baru</option>
                                <option value="diproses" ${order.status === "diproses" ? "selected" : ""}>Diproses</option>
                                <option value="selesai" ${order.status === "selesai" ? "selected" : ""}>Selesai</option>
                                <option value="dibatalkan" ${order.status === "dibatalkan" ? "selected" : ""}>Dibatalkan</option>
                            </select>
                            <button type="button" class="btn btn-danger-soft btn-sm" data-delete-order="${order.id}">Hapus</button>
                        </div>
                    </div>
                    ${cancelSectionHtml}
                    <div class="order-body-grid">
                        <ul class="order-items-ul">${itemsHtml}</ul>
                        <div class="order-customer-box">
                            <div><strong>Pemesan:</strong> ${escapeHtml(order.customer_name)}</div>
                            ${order.customer_address ? `<div><strong>Alamat:</strong> ${escapeHtml(order.customer_address)}</div>` : ""}
                            ${order.distance_km !== null ? `<div><strong>Jarak:</strong> ± ${order.distance_km} km</div>` : ""}
                            ${order.customer_note ? `<div><strong>Catatan:</strong> ${escapeHtml(order.customer_note)}</div>` : ""}
                            ${mapsHtml}
                        </div>
                    </div>
                    <div class="order-totals-row">
                        <span>Subtotal: <strong>${formatRupiah(order.subtotal)}</strong> · Ongkir: <strong>${formatRupiah(order.delivery_fee)}</strong></span>
                        <strong class="order-grand">Total: ${formatRupiah(order.grand_total)}</strong>
                    </div>
                </article>
            `;
        }).join("");
    }

    // =========================================================================
    // Settings
    // =========================================================================
    async function loadSettings() {
        const data = await apiFetch(ROUTES.settingsIndex);
        const s = data.settings || {};
        state.settings = s;

        $("set-brand-name").value = s.brand_name || "SNACKER";
        $("set-hours").value = s.hours || "";
        $("set-loc-short").value = s.location_short || "";
        $("set-loc-full").value = s.location_full || "";
        $("set-wa-primary").value = s.restaurant_whatsapp || "";
        $("set-wa-primary-disp").value = s.whatsapp_primary_display || "";
        $("set-wa-secondary").value = s.whatsapp_secondary || "";
        $("set-wa-secondary-disp").value = s.whatsapp_secondary_display || "";
        $("set-lat").value = s.restaurant_lat || "";
        $("set-lng").value = s.restaurant_lng || "";
        $("set-maps-url").value = s.restaurant_maps_url || "";
        $("set-base-km").value = s.delivery_base_km || "2.0";
        $("set-base-fee").value = s.delivery_base_fee || "5000";
        $("set-extra-fee").value = s.delivery_extra_fee || "3000";
        $("set-max-radius").value = s.delivery_max_radius_km || "10.0";
        $("set-dana-num").value = s.payment_dana_number || "";
        $("set-dana-name").value = s.payment_dana_name || "";
        $("set-seabank-num").value = s.payment_seabank_number || "";
        $("set-seabank-name").value = s.payment_seabank_name || "";
        $("set-qris-merchant").value = s.payment_qris_merchant || "";
        $("set-qris-nmid").value = s.payment_qris_nmid || "";
        if (s.payment_qris_image_url) {
            $("set-qris-preview").src = s.payment_qris_image_url;
        }
    }

    async function compressImageForUpload(file, maxWidth = 1000, quality = 0.82) {
        if (!file || !file.type || !file.type.startsWith("image/")) return file;
        // Keep tiny already-optimized images untouched
        if (file.size <= 140 * 1024 && (file.type === "image/jpeg" || file.type === "image/webp" || file.type === "image/png")) {
            return file;
        }
        try {
            const img = await new Promise((resolve, reject) => {
                const url = URL.createObjectURL(file);
                const el = new Image();
                el.onload = () => {
                    URL.revokeObjectURL(url);
                    resolve(el);
                };
                el.onerror = (err) => {
                    URL.revokeObjectURL(url);
                    reject(err);
                };
                el.src = url;
            });

            const origW = img.naturalWidth || img.width;
            const origH = img.naturalHeight || img.height;
            if (!origW || !origH) return file;

            const scale = origW > maxWidth ? maxWidth / origW : 1;
            const targetW = Math.max(1, Math.round(origW * scale));
            const targetH = Math.max(1, Math.round(origH * scale));

            const canvas = document.createElement("canvas");
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext("2d");
            if (!ctx) return file;

            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);

            const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
            if (!blob) return file;

            const baseName = (file.name || "menu-photo").replace(/\.[^.]+$/, "");
            return new File([blob], `${baseName}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
        } catch (_) {
            return file;
        }
    }

    // =========================================================================
    // Event Bindings
    // =========================================================================
    function bindEvents() {
        document.querySelector(".admin-tabs").addEventListener("click", (e) => {
            const btn = e.target.closest("[data-tab]");
            if (btn) switchTab(btn.dataset.tab);
        });

        $("admin-menu-search").addEventListener("input", renderMenuTable);
        $("admin-menu-cat-filter").addEventListener("change", renderMenuTable);
        $("btn-add-menu").addEventListener("click", () => openMenuModal(null));
        $("btn-open-export-modal")?.addEventListener("click", openExportModal);
        $("close-export-modal")?.addEventListener("click", closeExportModal);
        $("btn-close-export-footer")?.addEventListener("click", closeExportModal);
        $("menu-export-modal")?.addEventListener("click", (e) => {
            if (e.target === $("menu-export-modal")) closeExportModal();
            const tabBtn = e.target.closest("[data-preview-cat]");
            if (tabBtn) {
                state.exportPreviewCategory = tabBtn.dataset.previewCat;
                document.querySelectorAll("[data-preview-cat]").forEach((el) => {
                    el.classList.toggle("active", el === tabBtn);
                });
                renderExportPreview();
                return;
            }
            const expBtn = e.target.closest("[data-export-action]");
            if (expBtn) {
                handleExportAction(expBtn);
            }
        });
        $("export-include-unavailable")?.addEventListener("change", () => {
            updateExportCategoryCounts();
            renderExportPreview();
        });
        $("close-menu-modal").addEventListener("click", closeMenuModal);
        $("cancel-menu-modal").addEventListener("click", closeMenuModal);
        $("menu-editor-modal").addEventListener("click", (e) => {
            if (e.target === $("menu-editor-modal")) closeMenuModal();
        });

        $("edit-image-file").addEventListener("change", (e) => {
            const file = e.target.files?.[0];
            if (file) $("edit-image-preview").src = URL.createObjectURL(file);
        });
        $("set-qris-file").addEventListener("change", (e) => {
            const file = e.target.files?.[0];
            if (file) $("set-qris-preview").src = URL.createObjectURL(file);
        });

        $("admin-menu-tbody").addEventListener("click", async (e) => {
            const editBtn = e.target.closest("[data-edit-id]");
            if (editBtn) {
                const item = state.items.find((i) => String(i.id) === editBtn.dataset.editId);
                if (item) openMenuModal(item);
                return;
            }

            const toggleBtn = e.target.closest("[data-toggle-id]");
            if (toggleBtn) {
                try {
                    const id = Number(toggleBtn.dataset.toggleId);
                    await apiFetch(`${ROUTES.menusBase}/${id}/toggle`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            field: toggleBtn.dataset.toggleField,
                            value: Number(toggleBtn.dataset.toggleNext) === 1
                        })
                    });
                    await loadMenu();
                    showToast("Status menu diperbarui");
                } catch (err) {
                    showToast(err.message);
                }
                return;
            }

            const delBtn = e.target.closest("[data-delete-id]");
            if (delBtn) {
                const id = Number(delBtn.dataset.deleteId);
                const item = state.items.find((i) => Number(i.id) === id);
                if (!confirm(`Hapus menu "${item ? item.name : ""}"?`)) return;
                try {
                    await apiFetch(`${ROUTES.menusBase}/${id}`, { method: "DELETE" });
                    await loadMenu();
                    showToast("Menu berhasil dihapus");
                } catch (err) {
                    showToast(err.message);
                }
            }
        });

        $("menu-editor-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = $("btn-submit-menu");
            btn.disabled = true;
            btn.textContent = "Menyimpan...";
            try {
                const id = Number($("edit-id").value || 0);
                const url = id > 0 ? `${ROUTES.menusBase}/${id}` : ROUTES.menusStore;
                const fd = new FormData($("menu-editor-form"));
                const rawFile = $("edit-image-file").files?.[0];
                if (rawFile) {
                    const optimized = await compressImageForUpload(rawFile, 1000, 0.82);
                    fd.set("image_file", optimized, optimized.name || "menu.jpg");
                }
                fd.set("is_available", $("edit-is-available").checked ? "1" : "0");
                fd.set("is_best_seller", $("edit-is-bestseller").checked ? "1" : "0");
                const data = await apiFetch(url, { method: "POST", body: fd });
                closeMenuModal();
                await loadMenu();
                showToast(data.message || "Menu disimpan");
            } catch (err) {
                showToast(err.message);
            } finally {
                btn.disabled = false;
                btn.textContent = "Simpan Menu";
            }
        });

        $("btn-refresh-orders").addEventListener("click", async () => {
            await loadOrders();
            showToast("Daftar pesanan diperbarui");
        });

        $("admin-orders-list").addEventListener("change", async (e) => {
            const sel = e.target.closest("[data-order-status]");
            if (!sel) return;
            try {
                const id = Number(sel.dataset.orderStatus);
                const data = await apiFetch(`${ROUTES.ordersBase}/${id}/status`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status: sel.value })
                });
                await loadOrders();
                showToast(data.message || "Status pesanan diperbarui");
            } catch (err) {
                await loadOrders();
                showToast(err.message);
            }
        });

        $("admin-orders-list").addEventListener("click", async (e) => {
            const decisionBtn = e.target.closest("[data-cancel-decision]");
            if (decisionBtn) {
                const id = Number(decisionBtn.dataset.orderId);
                const decision = decisionBtn.dataset.cancelDecision;
                const markProcessing = decisionBtn.dataset.markProcessing === "1";
                const noteInput = document.querySelector(`[data-cancel-note-for="${id}"]`);
                const note = noteInput ? noteInput.value.trim() : "";

                if (decision === "reject" && note.length < 3) {
                    showToast("Isi alasan penolakan minimal 3 karakter agar jelas bagi pembeli.");
                    if (noteInput) noteInput.focus();
                    return;
                }

                const confirmMsg = decision === "approve"
                    ? "Setujui pengajuan pembatalan ini? Status pesanan akan menjadi Dibatalkan (final)."
                    : (markProcessing
                        ? "Tolak pembatalan dan langsung ubah status ke Diproses? Pembeli tidak akan bisa membatalkan lagi."
                        : "Tolak pengajuan pembatalan ini? Pembeli tidak akan bisa membatalkan pesanan ini lagi.");

                if (!confirm(confirmMsg)) return;

                decisionBtn.disabled = true;
                try {
                    const data = await apiFetch(`${ROUTES.ordersBase}/${id}/cancel-decision`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            decision,
                            note,
                            mark_processing: markProcessing
                        })
                    });
                    await loadOrders();
                    showToast(data.message || "Keputusan pembatalan disimpan");
                } catch (err) {
                    await loadOrders();
                    showToast(err.message);
                } finally {
                    decisionBtn.disabled = false;
                }
                return;
            }

            const delBtn = e.target.closest("[data-delete-order]");
            if (!delBtn) return;
            if (!confirm("Hapus catatan pesanan ini?")) return;
            try {
                const id = Number(delBtn.dataset.deleteOrder);
                await apiFetch(`${ROUTES.ordersBase}/${id}`, { method: "DELETE" });
                await loadOrders();
                showToast("Pesanan dihapus");
            } catch (err) {
                showToast(err.message);
            }
        });

        $("admin-settings-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = $("btn-save-settings");
            btn.disabled = true;
            btn.textContent = "Menyimpan...";
            try {
                const fd = new FormData($("admin-settings-form"));
                const rawQris = $("set-qris-file").files?.[0];
                if (rawQris) {
                    const optimizedQris = await compressImageForUpload(rawQris, 1200, 0.86);
                    fd.set("qris_file", optimizedQris, optimizedQris.name || "qris.jpg");
                }
                const data = await apiFetch(ROUTES.settingsUpdate, { method: "POST", body: fd });
                if (data.settings) {
                    state.settings = data.settings;
                }
                if (data.settings?.payment_qris_image_url) {
                    $("set-qris-preview").src = data.settings.payment_qris_image_url;
                }
                $("set-qris-file").value = "";
                showToast(data.message || "Pengaturan disimpan");
            } catch (err) {
                showToast(err.message);
            } finally {
                btn.disabled = false;
                btn.textContent = "Simpan Semua Pengaturan";
            }
        });

        $("admin-account-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = $("btn-save-account");
            btn.disabled = true;
            btn.textContent = "Menyimpan...";
            try {
                const data = await apiFetch(ROUTES.accountUpdate, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: $("acc-name").value.trim(),
                        username: $("acc-username").value.trim(),
                        email: $("acc-email").value.trim(),
                        current_password: $("acc-current-pw").value,
                        new_password: $("acc-new-pw").value
                    })
                });
                $("acc-current-pw").value = "";
                $("acc-new-pw").value = "";
                if (data.admin?.name) $("topbar-admin-name").textContent = data.admin.name;
                showToast(data.message || "Akun admin diperbarui");
            } catch (err) {
                showToast(err.message);
            } finally {
                btn.disabled = false;
                btn.textContent = "Simpan Perubahan Akun";
            }
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                if (!$("menu-editor-modal").hidden) closeMenuModal();
                if ($("menu-export-modal") && !$("menu-export-modal").hidden) closeExportModal();
            }
        });
    }

    document.addEventListener("DOMContentLoaded", async () => {
        bindEvents();
        try {
            await Promise.all([loadMenu(), loadOrders(), loadSettings()]);
        } catch (err) {
            showToast(err.message || "Gagal memuat data dashboard");
        }
    });
})();

/**
 * SNACKER Restaurant Menu Poster & Multi-Page PDF Exporter
 * Generates publication-ready PNG posters and direct-download PDF 1.4 documents
 * dynamically from live database menu items & store settings.
 * Zero external CDN or server binary dependencies.
 */
(() => {
    "use strict";

    const PAGE_W = 1240; // Crisp A4-ratio width (150 DPI equivalent)
    const A4_H = 1754;
    const MARGIN_X = 72;
    const COL_GAP = 46;
    const COL_W = Math.floor((PAGE_W - MARGIN_X * 2 - COL_GAP) / 2);

    const HEADER_BOTTOM = 352;
    const FOOTER_H = 276;
    const BODY_BOTTOM_PAD = 36;
    const A4_BODY_MAX_H = A4_H - HEADER_BOTTOM - FOOTER_H - BODY_BOTTOM_PAD;

    const CATEGORY_META = {
        makanan: {
            title: "MENU MAKANAN",
            subtitle: "Aneka Olahan Ayam, Iga, Nasi Goreng, Mie & Sop Hangat",
            accent: "#C84B24",
            fileSlug: "Makanan"
        },
        cemilan: {
            title: "MENU CEMILAN",
            subtitle: "Seblak, Bakso, Sosis, Risoles, Pisang & Roti Bakar",
            accent: "#B45309",
            fileSlug: "Cemilan"
        },
        minuman: {
            title: "MENU MINUMAN",
            subtitle: "Jus Buah Segar, Coklat, Kopi, Wedang Jahe & Teh Poci",
            accent: "#1D6B52",
            fileSlug: "Minuman"
        }
    };

    const CATEGORY_ORDER = ["makanan", "cemilan", "minuman"];

    const COLORS = {
        bg: "#FAF4EA",
        bgAccent: "#F3E8D8",
        espresso: "#261810",
        espressoSoft: "#3B261A",
        ink: "#2A1B12",
        inkMuted: "#6B5A4D",
        terracotta: "#C84B24",
        gold: "#C8934A",
        goldLight: "#E4C79B",
        line: "#E6DAC8",
        white: "#FFFFFF"
    };

    const FONT_DISPLAY = '"Fraunces", Georgia, "Times New Roman", serif';
    const FONT_SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

    function formatRupiah(amount) {
        return `Rp${new Intl.NumberFormat("id-ID").format(Number(amount) || 0)}`;
    }

    function formatDateIndo() {
        try {
            return new Intl.DateTimeFormat("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(new Date());
        } catch (_) {
            return new Date().toLocaleDateString("id-ID");
        }
    }

    function loadImageSafe(url) {
        return new Promise((resolve) => {
            if (!url) {
                resolve(null);
                return;
            }
            const img = new Image();
            img.crossOrigin = "anonymous";
            let settled = false;
            const finish = (val) => {
                if (settled) return;
                settled = true;
                resolve(val);
            };
            const timer = setTimeout(() => finish(null), 5000);
            img.onload = () => {
                clearTimeout(timer);
                finish(img);
            };
            img.onerror = () => {
                clearTimeout(timer);
                finish(null);
            };
            img.src = url;
        });
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function wrapTextLines(ctx, text, maxWidth, maxLines = 2) {
        const raw = String(text || "").trim();
        if (!raw) return [];
        const words = raw.split(/\s+/);
        const lines = [];
        let current = "";

        for (let i = 0; i < words.length; i++) {
            const candidate = current ? `${current} ${words[i]}` : words[i];
            if (ctx.measureText(candidate).width <= maxWidth) {
                current = candidate;
            } else {
                if (current) {
                    lines.push(current);
                    if (lines.length >= maxLines) {
                        let last = lines[maxLines - 1];
                        while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
                            last = last.slice(0, -1).trimEnd();
                        }
                        lines[maxLines - 1] = `${last}…`;
                        return lines;
                    }
                    current = words[i];
                } else {
                    let clipped = words[i];
                    while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
                        clipped = clipped.slice(0, -1);
                    }
                    lines.push(`${clipped}…`);
                    if (lines.length >= maxLines) return lines;
                    current = "";
                }
            }
        }
        if (current && lines.length < maxLines) {
            lines.push(current);
        }
        return lines;
    }

    function getBadgeStyle(badge, isSoldOut) {
        if (isSoldOut) {
            return { label: "HABIS", bg: "#E5E7EB", fg: "#4B5563" };
        }
        const raw = String(badge || "").trim();
        if (!raw) return null;
        const lower = raw.toLowerCase();
        if (lower.includes("best")) return { label: "★ BEST SELLER", bg: "#FEF3C7", fg: "#92400E" };
        if (lower.includes("pedas")) return { label: "PEDAS", bg: "#FEE2E2", fg: "#B91C1C" };
        if (lower.includes("baru")) return { label: "BARU", bg: "#DCFCE7", fg: "#166534" };
        return { label: raw.toUpperCase(), bg: "#FFEDD5", fg: "#C2410C" };
    }

    function measureItemLayout(ctx, item, compact) {
        const isSoldOut = Number(item.is_available) === 0;
        const priceStr = formatRupiah(item.price);
        const badge = getBadgeStyle(item.badge, isSoldOut);

        ctx.font = `700 ${compact ? 18 : 19}px ${FONT_SANS}`;
        const priceW = ctx.measureText(priceStr).width;

        let badgeW = 0;
        if (badge) {
            ctx.font = `700 10.5px ${FONT_SANS}`;
            badgeW = ctx.measureText(badge.label).width + 16;
        }

        const reservedRight = priceW + 24;
        const nameMaxW = Math.max(150, COL_W - reservedRight - (badgeW ? badgeW + 10 : 0));

        ctx.font = `700 ${compact ? 18 : 19}px ${FONT_SANS}`;
        const nameLines = wrapTextLines(ctx, item.name || "Menu", nameMaxW, 2);

        const descText = String(item.description || "").trim();
        ctx.font = `400 ${compact ? 13 : 13.5}px ${FONT_SANS}`;
        const descLines = descText ? wrapTextLines(ctx, descText, COL_W - 8, 2) : [];

        const titleLineH = compact ? 22 : 24;
        const descLineH = compact ? 17.5 : 19;
        const topPad = compact ? 8 : 10;
        const bottomPad = compact ? 9 : 12;
        const gapTitleDesc = descLines.length > 0 ? 4 : 0;

        const height =
            topPad +
            Math.max(1, nameLines.length) * titleLineH +
            gapTitleDesc +
            descLines.length * descLineH +
            bottomPad;

        return {
            item,
            isSoldOut,
            priceStr,
            priceW,
            badge,
            badgeW,
            nameLines,
            descLines,
            titleLineH,
            descLineH,
            topPad,
            bottomPad,
            gapTitleDesc,
            height
        };
    }

    function splitIntoBalancedColumns(measuredItems) {
        const totalH = measuredItems.reduce((sum, m) => sum + m.height, 0);
        const half = totalH / 2;
        const left = [];
        const right = [];
        let leftH = 0;

        for (let i = 0; i < measuredItems.length; i++) {
            const m = measuredItems[i];
            if (left.length === 0 || (leftH + m.height * 0.55 <= half && right.length === 0)) {
                left.push(m);
                leftH += m.height;
            } else {
                right.push(m);
            }
        }
        const rightH = right.reduce((sum, m) => sum + m.height, 0);
        return { left, right, maxColH: Math.max(leftH, rightH) };
    }

    function paginateItemsForA4(ctx, items) {
        const compact = items.length > 24;
        const measured = items.map((it) => measureItemLayout(ctx, it, compact));

        // Check if everything comfortably fits on 1 A4 page
        const single = splitIntoBalancedColumns(measured);
        if (single.maxColH <= A4_BODY_MAX_H) {
            return [{ left: single.left, right: single.right, maxColH: single.maxColH, compact }];
        }

        // Otherwise split cleanly across multiple A4 pages
        const pages = [];
        let cursor = 0;
        while (cursor < measured.length) {
            const left = [];
            const right = [];
            let leftH = 0;
            let rightH = 0;

            while (cursor < measured.length) {
                const m = measured[cursor];
                if (leftH + m.height <= A4_BODY_MAX_H || left.length === 0) {
                    left.push(m);
                    leftH += m.height;
                    cursor++;
                } else {
                    break;
                }
            }

            while (cursor < measured.length) {
                const m = measured[cursor];
                if (rightH + m.height <= A4_BODY_MAX_H) {
                    right.push(m);
                    rightH += m.height;
                    cursor++;
                } else {
                    break;
                }
            }

            pages.push({ left, right, maxColH: Math.max(leftH, rightH), compact });
        }

        return pages;
    }

    function drawCornerDiamond(ctx, cx, cy, size, color) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx, cy - size);
        ctx.lineTo(cx + size, cy);
        ctx.lineTo(cx, cy + size);
        ctx.lineTo(cx - size, cy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawFrame(ctx, w, h) {
        // Warm parchment base
        ctx.fillStyle = COLORS.bg;
        ctx.fillRect(0, 0, w, h);

        // Soft top warm glow
        const grad = ctx.createRadialGradient(w / 2, 120, 40, w / 2, 120, 720);
        grad.addColorStop(0, "rgba(200, 75, 36, 0.08)");
        grad.addColorStop(1, "rgba(200, 75, 36, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, 560);

        // Outer terracotta border
        ctx.save();
        ctx.strokeStyle = COLORS.terracotta;
        ctx.lineWidth = 3;
        roundRectPath(ctx, 30, 30, w - 60, h - 60, 22);
        ctx.stroke();

        // Inner muted gold border
        ctx.strokeStyle = COLORS.goldLight;
        ctx.lineWidth = 1.5;
        roundRectPath(ctx, 42, 42, w - 84, h - 84, 15);
        ctx.stroke();

        // Corner diamond accents
        drawCornerDiamond(ctx, 42, 42, 6, COLORS.gold);
        drawCornerDiamond(ctx, w - 42, 42, 6, COLORS.gold);
        drawCornerDiamond(ctx, 42, h - 42, 6, COLORS.gold);
        drawCornerDiamond(ctx, w - 42, h - 42, 6, COLORS.gold);
        ctx.restore();
    }

    function drawHeader(ctx, settings, logoImg, categoryKey, totalItemsCount, pageIndex, totalPages) {
        const meta = CATEGORY_META[categoryKey] || CATEGORY_META.makanan;
        const brandName = (settings.brand_name || "SNACKER").trim();
        const displayBrand = brandName.toUpperCase().includes("WAROENG")
            ? brandName.toUpperCase()
            : `WAROENG ${brandName.toUpperCase()}`;
        const locShort = (settings.location_short || "Kotabaru, Cikampek").trim();
        const hours = (settings.hours || "Setiap Hari · 10.00 – 22.00 WIB").trim();

        const headerCenterY = 148;
        const logoSize = 112;
        const logoX = MARGIN_X + 6;
        const logoY = headerCenterY - logoSize / 2;

        // Logo medallion
        ctx.save();
        ctx.beginPath();
        ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2 + 4, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.white;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = COLORS.gold;
        ctx.stroke();

        if (logoImg) {
            ctx.beginPath();
            ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2 - 2, 0, Math.PI * 2);
            ctx.clip();
            const scale = Math.max(logoSize / logoImg.naturalWidth, logoSize / logoImg.naturalHeight);
            const dw = logoImg.naturalWidth * scale;
            const dh = logoImg.naturalHeight * scale;
            ctx.drawImage(
                logoImg,
                logoX + (logoSize - dw) / 2,
                logoY + (logoSize - dh) / 2,
                dw,
                dh
            );
        } else {
            ctx.fillStyle = COLORS.espresso;
            ctx.font = `700 40px ${FONT_DISPLAY}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("S", logoX + logoSize / 2, logoY + logoSize / 2 + 2);
        }
        ctx.restore();

        // Brand text block
        const textX = logoX + logoSize + 28;
        ctx.save();
        // Eyebrow pill
        const eyebrow = "DAFTAR MENU RESMI";
        ctx.font = `700 12px ${FONT_SANS}`;
        const eyW = ctx.measureText(eyebrow).width + 26;
        roundRectPath(ctx, textX, 82, eyW, 26, 13);
        ctx.fillStyle = COLORS.terracotta;
        ctx.fill();

        ctx.fillStyle = COLORS.white;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(eyebrow, textX + 13, 95);

        // Brand Title
        ctx.fillStyle = COLORS.espresso;
        ctx.font = `700 46px ${FONT_DISPLAY}`;
        ctx.textBaseline = "top";
        ctx.fillText(displayBrand, textX, 118);

        // Location & Hours
        ctx.fillStyle = COLORS.inkMuted;
        ctx.font = `500 16px ${FONT_SANS}`;
        ctx.fillText(`${locShort}  ·  ${hours}`, textX, 174);
        ctx.restore();

        // Right-side decorative stamp
        ctx.save();
        const stampX = PAGE_W - MARGIN_X;
        ctx.textAlign = "right";
        ctx.textBaseline = "top";
        ctx.fillStyle = COLORS.gold;
        ctx.font = `700 13px ${FONT_SANS}`;
        ctx.fillText("FRESH FROM KITCHEN", stampX, 118);
        ctx.fillStyle = COLORS.inkMuted;
        ctx.font = `500 14px ${FONT_SANS}`;
        ctx.fillText("Pesan Antar & Ambil di Tempat", stampX, 140);
        ctx.fillText("Halal · Masak Hangat", stampX, 162);
        ctx.restore();

        // Category Banner Ribbon
        const bannerY = 232;
        const bannerH = 88;
        const bannerW = PAGE_W - MARGIN_X * 2;

        ctx.save();
        roundRectPath(ctx, MARGIN_X, bannerY, bannerW, bannerH, 16);
        ctx.fillStyle = COLORS.espresso;
        ctx.fill();

        // Left vertical accent stripe inside banner
        roundRectPath(ctx, MARGIN_X + 12, bannerY + 14, 7, bannerH - 28, 4);
        ctx.fillStyle = meta.accent;
        ctx.fill();

        // Category Title
        const pageSuffix = totalPages > 1 ? `  (Hal. ${pageIndex + 1}/${totalPages})` : "";
        ctx.fillStyle = COLORS.bg;
        ctx.font = `700 30px ${FONT_DISPLAY}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(`${meta.title}${pageSuffix}`, MARGIN_X + 34, bannerY + 16);

        // Category Subtitle
        ctx.fillStyle = COLORS.goldLight;
        ctx.font = `500 14.5px ${FONT_SANS}`;
        ctx.fillText(meta.subtitle, MARGIN_X + 34, bannerY + 54);

        // Right item count pill
        const countLabel = `${totalItemsCount} Pilihan Menu`;
        ctx.font = `700 14px ${FONT_SANS}`;
        const pillW = ctx.measureText(countLabel).width + 30;
        const pillX = MARGIN_X + bannerW - pillW - 22;
        const pillY = bannerY + (bannerH - 36) / 2;
        roundRectPath(ctx, pillX, pillY, pillW, 36, 18);
        ctx.fillStyle = meta.accent;
        ctx.fill();

        ctx.fillStyle = COLORS.white;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(countLabel, pillX + pillW / 2, pillY + 18);
        ctx.restore();
    }

    function drawMenuColumn(ctx, entries, startX, startY, compact) {
        let y = startY;

        for (let i = 0; i < entries.length; i++) {
            const m = entries[i];
            const rowTop = y;
            let cursorY = rowTop + m.topPad;

            ctx.save();
            if (m.isSoldOut) {
                ctx.globalAlpha = 0.52;
            }

            // First line: Name + Badge + Dotted Leader + Price
            ctx.font = `700 ${compact ? 18 : 19}px ${FONT_SANS}`;
            ctx.fillStyle = COLORS.ink;
            ctx.textAlign = "left";
            ctx.textBaseline = "top";

            const firstLineText = m.nameLines[0] || "";
            ctx.fillText(firstLineText, startX, cursorY);
            const firstLineW = ctx.measureText(firstLineText).width;

            // Price on right
            ctx.fillStyle = m.isSoldOut ? COLORS.inkMuted : COLORS.terracotta;
            ctx.textAlign = "right";
            ctx.fillText(m.priceStr, startX + COL_W, cursorY);

            // Badge right after first line (if single-line name) or after last name line
            let leaderStartX = startX + firstLineW + 10;
            if (m.badge && m.nameLines.length === 1) {
                const bx = startX + firstLineW + 8;
                const by = cursorY + 1;
                const bh = 19;
                roundRectPath(ctx, bx, by, m.badgeW, bh, 9.5);
                ctx.fillStyle = m.badge.bg;
                ctx.fill();

                ctx.fillStyle = m.badge.fg;
                ctx.font = `700 10.5px ${FONT_SANS}`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(m.badge.label, bx + m.badgeW / 2, by + bh / 2 + 0.5);
                leaderStartX = bx + m.badgeW + 10;
            }

            // Dotted price leader
            const leaderEndX = startX + COL_W - m.priceW - 10;
            if (leaderEndX - leaderStartX > 18) {
                ctx.save();
                ctx.strokeStyle = "#CBBBA5";
                ctx.lineWidth = 1.6;
                ctx.setLineDash([2, 6]);
                ctx.beginPath();
                ctx.moveTo(leaderStartX, cursorY + (compact ? 14 : 15));
                ctx.lineTo(leaderEndX, cursorY + (compact ? 14 : 15));
                ctx.stroke();
                ctx.restore();
            }

            cursorY += m.titleLineH;

            // Second line of title if wrapped
            if (m.nameLines.length > 1) {
                ctx.font = `700 ${compact ? 18 : 19}px ${FONT_SANS}`;
                ctx.fillStyle = COLORS.ink;
                ctx.textAlign = "left";
                ctx.textBaseline = "top";
                ctx.fillText(m.nameLines[1], startX, cursorY);

                if (m.badge) {
                    const secondW = ctx.measureText(m.nameLines[1]).width;
                    const bx = startX + secondW + 8;
                    const by = cursorY + 1;
                    const bh = 19;
                    roundRectPath(ctx, bx, by, m.badgeW, bh, 9.5);
                    ctx.fillStyle = m.badge.bg;
                    ctx.fill();

                    ctx.fillStyle = m.badge.fg;
                    ctx.font = `700 10.5px ${FONT_SANS}`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(m.badge.label, bx + m.badgeW / 2, by + bh / 2 + 0.5);
                }

                cursorY += m.titleLineH;
            }

            // Simple description lines
            if (m.descLines.length > 0) {
                cursorY += m.gapTitleDesc;
                ctx.font = `400 ${compact ? 13 : 13.5}px ${FONT_SANS}`;
                ctx.fillStyle = COLORS.inkMuted;
                ctx.textAlign = "left";
                ctx.textBaseline = "top";
                for (const line of m.descLines) {
                    ctx.fillText(line, startX, cursorY);
                    cursorY += m.descLineH;
                }
            }

            ctx.restore();

            y += m.height;

            // Subtle separator between rows
            if (i < entries.length - 1) {
                ctx.save();
                ctx.strokeStyle = COLORS.line;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(startX, y);
                ctx.lineTo(startX + COL_W, y);
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    function drawFooter(ctx, canvasH, settings, qrisImg) {
        const footerW = PAGE_W - MARGIN_X * 2;
        const cardH = 216;
        const cardY = canvasH - FOOTER_H + 14;

        ctx.save();
        roundRectPath(ctx, MARGIN_X, cardY, footerW, cardH, 18);
        ctx.fillStyle = COLORS.espresso;
        ctx.fill();

        ctx.strokeStyle = "#5B4231";
        ctx.lineWidth = 1.4;
        roundRectPath(ctx, MARGIN_X + 6, cardY + 6, footerW - 12, cardH - 12, 13);
        ctx.stroke();

        const hasQrisBox = Boolean(qrisImg);
        const qrisBoxW = hasQrisBox ? 148 : 0;
        const contentW = footerW - 56 - (hasQrisBox ? qrisBoxW + 24 : 0);
        const col1W = Math.floor(contentW * 0.52);
        const col2X = MARGIN_X + 28 + col1W + 24;
        const col2W = contentW - col1W - 24;

        // COLUMN 1: WhatsApp & Lokasi
        const c1X = MARGIN_X + 28;
        let y1 = cardY + 24;

        ctx.fillStyle = COLORS.goldLight;
        ctx.font = `700 12.5px ${FONT_SANS}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("PESAN VIA WHATSAPP & LOKASI", c1X, y1);
        y1 += 24;

        const wa1 = (settings.whatsapp_primary_display || settings.restaurant_whatsapp || "0877-4164-6989").trim();
        const wa2 = (settings.whatsapp_secondary_display || settings.whatsapp_secondary || "0897-7486-801").trim();

        ctx.fillStyle = COLORS.white;
        ctx.font = `700 19px ${FONT_SANS}`;
        ctx.fillText(`WA Admin 1:  ${wa1}`, c1X, y1);
        y1 += 27;

        if (wa2) {
            ctx.fillStyle = "#F5E9D8";
            ctx.font = `600 17px ${FONT_SANS}`;
            ctx.fillText(`WA Admin 2:  ${wa2}`, c1X, y1);
            y1 += 28;
        }

        const locFull = (settings.location_full || "Wancimekar, Kec. Kota Baru, Cikampek, Karawang").trim();
        const hours = (settings.hours || "Setiap Hari · 10.00 – 22.00 WIB").trim();

        ctx.fillStyle = "#D6C5B2";
        ctx.font = `400 13px ${FONT_SANS}`;
        const addrLines = wrapTextLines(ctx, `Alamat: ${locFull}`, col1W, 2);
        for (const l of addrLines) {
            ctx.fillText(l, c1X, y1);
            y1 += 18;
        }
        ctx.fillStyle = COLORS.goldLight;
        ctx.font = `600 13px ${FONT_SANS}`;
        ctx.fillText(`Jam Buka: ${hours}`, c1X, y1 + 4);

        // Vertical divider inside footer
        ctx.strokeStyle = "#4D3728";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(col2X - 14, cardY + 24);
        ctx.lineTo(col2X - 14, cardY + cardH - 24);
        ctx.stroke();

        // COLUMN 2: Metode Pembayaran
        let y2 = cardY + 24;
        ctx.fillStyle = COLORS.goldLight;
        ctx.font = `700 12.5px ${FONT_SANS}`;
        ctx.fillText("METODE PEMBAYARAN", col2X, y2);
        y2 += 24;

        // Payment pills row
        const pills = ["QRIS", "DANA", "SeaBank", "Tunai"];
        let px = col2X;
        for (const p of pills) {
            ctx.font = `700 12px ${FONT_SANS}`;
            const pw = ctx.measureText(p).width + 20;
            roundRectPath(ctx, px, y2, pw, 25, 12.5);
            ctx.fillStyle = p === "QRIS" ? COLORS.terracotta : "#3E291D";
            ctx.fill();
            ctx.strokeStyle = p === "QRIS" ? COLORS.terracotta : "#6A4E3B";
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = COLORS.white;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(p, px + pw / 2, y2 + 13);
            px += pw + 8;
        }
        y2 += 36;

        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        const danaNum = (settings.payment_dana_number || "087741646989").trim();
        const danaName = (settings.payment_dana_name || "").trim();
        const sbNum = (settings.payment_seabank_number || "901100350636").trim();
        const sbName = (settings.payment_seabank_name || "").trim();
        const qrisMerchant = (settings.payment_qris_merchant || "WAROENG SNACKER").trim();

        const payLines = [
            `DANA: ${danaNum}${danaName ? ` (a.n. ${danaName})` : ""}`,
            `SeaBank: ${sbNum}${sbName ? ` (a.n. ${sbName})` : ""}`,
            `QRIS: ${qrisMerchant} · Tunai saat terima`
        ];

        ctx.font = `500 13.5px ${FONT_SANS}`;
        ctx.fillStyle = "#F5E9D8";
        for (const line of payLines) {
            const wrapped = wrapTextLines(ctx, line, col2W, 2);
            for (const wl of wrapped) {
                ctx.fillText(wl, col2X, y2);
                y2 += 20;
            }
            y2 += 3;
        }

        // COLUMN 3: Live QRIS Box
        if (hasQrisBox) {
            const qx = MARGIN_X + footerW - qrisBoxW - 22;
            const qy = cardY + 20;
            const qh = cardH - 40;

            roundRectPath(ctx, qx, qy, qrisBoxW, qh, 12);
            ctx.fillStyle = COLORS.white;
            ctx.fill();

            const imgPad = 10;
            const maxImgW = qrisBoxW - imgPad * 2;
            const maxImgH = qh - 38;
            const scale = Math.min(maxImgW / qrisImg.naturalWidth, maxImgH / qrisImg.naturalHeight);
            const dw = qrisImg.naturalWidth * scale;
            const dh = qrisImg.naturalHeight * scale;
            ctx.drawImage(
                qrisImg,
                qx + (qrisBoxW - dw) / 2,
                qy + imgPad + (maxImgH - dh) / 2,
                dw,
                dh
            );

            ctx.fillStyle = COLORS.espresso;
            ctx.font = `700 11px ${FONT_SANS}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillText("SCAN QRIS", qx + qrisBoxW / 2, qy + qh - 9);
        }

        // Tiny footnote below dark card
        const brandName = (settings.brand_name || "SNACKER").trim();
        ctx.fillStyle = COLORS.inkMuted;
        ctx.font = `500 12px ${FONT_SANS}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(
            `Harga dapat berubah sewaktu-waktu  ·  Menu Resmi ${brandName}  ·  Diperbarui ${formatDateIndo()}`,
            PAGE_W / 2,
            cardY + cardH + 14
        );
        ctx.restore();
    }

    function drawEmptyCategoryState(ctx, yStart, bodyH, categoryKey) {
        const meta = CATEGORY_META[categoryKey] || CATEGORY_META.makanan;
        ctx.save();
        ctx.fillStyle = COLORS.inkMuted;
        ctx.font = `500 22px ${FONT_SANS}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`Belum ada menu pada kategori ${meta.fileSlug}.`, PAGE_W / 2, yStart + bodyH / 2);
        ctx.restore();
    }

    function renderSingleCanvasPage({
        categoryKey,
        pageData,
        totalItemsCount,
        pageIndex,
        totalPages,
        canvasHeight,
        settings,
        logoImg,
        qrisImg
    }) {
        const canvas = document.createElement("canvas");
        canvas.width = PAGE_W;
        canvas.height = canvasHeight;
        const ctx = canvas.getContext("2d");

        drawFrame(ctx, PAGE_W, canvasHeight);
        drawHeader(ctx, settings, logoImg, categoryKey, totalItemsCount, pageIndex, totalPages);

        const bodyH = canvasHeight - HEADER_BOTTOM - FOOTER_H;

        if (!pageData || (pageData.left.length === 0 && pageData.right.length === 0)) {
            drawEmptyCategoryState(ctx, HEADER_BOTTOM, bodyH, categoryKey);
        } else {
            const leftX = MARGIN_X;
            const rightX = MARGIN_X + COL_W + COL_GAP;

            // Vertical center hairline divider
            if (pageData.right.length > 0) {
                const divX = MARGIN_X + COL_W + COL_GAP / 2;
                ctx.save();
                ctx.strokeStyle = COLORS.goldLight;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(divX, HEADER_BOTTOM + 6);
                ctx.lineTo(divX, HEADER_BOTTOM + Math.min(bodyH - 20, pageData.maxColH + 6));
                ctx.stroke();
                ctx.restore();
            }

            drawMenuColumn(ctx, pageData.left, leftX, HEADER_BOTTOM, pageData.compact);
            drawMenuColumn(ctx, pageData.right, rightX, HEADER_BOTTOM, pageData.compact);
        }

        drawFooter(ctx, canvasHeight, settings, qrisImg);
        return canvas;
    }

    async function ensureFontsAndAssets(settings, routes) {
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready.catch(() => {});
        }
        const logoUrl = (routes && routes.logoUrl) || "/images/logo-snacker.png";
        const qrisUrl = (settings && settings.payment_qris_image_url)
            || (routes && routes.qrisFallbackUrl)
            || "/images/qris-snacker.jpg";

        const [logoImg, qrisImg] = await Promise.all([
            loadImageSafe(logoUrl),
            loadImageSafe(qrisUrl)
        ]);
        return { logoImg, qrisImg };
    }

    function filterCategoryItems(allItems, categoryKey, includeUnavailable) {
        return (allItems || [])
            .filter((item) => item.category === categoryKey)
            .filter((item) => includeUnavailable || Number(item.is_available) === 1)
            .sort((a, b) => (Number(a.sort_order) - Number(b.sort_order)) || (Number(a.id) - Number(b.id)));
    }

    /**
     * Render a single category as ONE poster canvas (auto-expanding height if very large)
     * ideal for crisp PNG download & live preview.
     */
    async function renderCategoryPosterCanvas(categoryKey, allItems, settings, routes, includeUnavailable = false) {
        const { logoImg, qrisImg } = await ensureFontsAndAssets(settings, routes);
        const items = filterCategoryItems(allItems, categoryKey, includeUnavailable);

        const measureCanvas = document.createElement("canvas");
        const mCtx = measureCanvas.getContext("2d");
        const compact = items.length > 24;
        const measured = items.map((it) => measureItemLayout(mCtx, it, compact));
        const split = splitIntoBalancedColumns(measured);
        const neededH = HEADER_BOTTOM + split.maxColH + BODY_BOTTOM_PAD + FOOTER_H;
        const canvasHeight = Math.max(A4_H, Math.ceil(neededH));

        return renderSingleCanvasPage({
            categoryKey,
            pageData: { left: split.left, right: split.right, maxColH: split.maxColH, compact },
            totalItemsCount: items.length,
            pageIndex: 0,
            totalPages: 1,
            canvasHeight,
            settings: settings || {},
            logoImg,
            qrisImg
        });
    }

    /**
     * Render one or more categories into A4-paginated canvases for crisp PDF generation.
     */
    async function renderCategoriesPdfCanvases(categoryKeys, allItems, settings, routes, includeUnavailable = false) {
        const { logoImg, qrisImg } = await ensureFontsAndAssets(settings, routes);
        const measureCanvas = document.createElement("canvas");
        const mCtx = measureCanvas.getContext("2d");
        const canvases = [];

        for (const catKey of categoryKeys) {
            const items = filterCategoryItems(allItems, catKey, includeUnavailable);
            const pages = paginateItemsForA4(mCtx, items);
            const effectivePages = pages.length > 0 ? pages : [null];

            effectivePages.forEach((pageData, idx) => {
                canvases.push(renderSingleCanvasPage({
                    categoryKey: catKey,
                    pageData,
                    totalItemsCount: items.length,
                    pageIndex: idx,
                    totalPages: effectivePages.length,
                    canvasHeight: A4_H,
                    settings: settings || {},
                    logoImg,
                    qrisImg
                }));
            });
        }

        return canvases;
    }

    // =========================================================================
    // Pure-JS Zero-Dependency Multi-Page PDF 1.4 Writer (JPEG XObjects)
    // =========================================================================
    function base64ToUint8Array(base64) {
        const binary = atob(base64);
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    function asciiBytes(str) {
        const bytes = new Uint8Array(str.length);
        for (let i = 0; i < str.length; i++) {
            bytes[i] = str.charCodeAt(i) & 0xff;
        }
        return bytes;
    }

    function buildPdfFromCanvases(canvases) {
        // Object layout:
        // 1: Catalog
        // 2: Pages
        // For each page i (0..N-1):
        //   pageObjId    = 3 + i * 3
        //   imageObjId   = 4 + i * 3
        //   contentObjId = 5 + i * 3
        const pageCount = canvases.length;
        const totalObjects = 2 + pageCount * 3;
        const pageIds = [];
        for (let i = 0; i < pageCount; i++) {
            pageIds.push(`${3 + i * 3} 0 R`);
        }

        const chunks = [];
        const offsets = new Array(totalObjects + 1).fill(0);
        let byteLength = 0;

        const pushBytes = (arr) => {
            chunks.push(arr);
            byteLength += arr.length;
        };
        const pushStr = (str) => pushBytes(asciiBytes(str));

        // PDF header with binary comment
        pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

        // 1: Catalog
        offsets[1] = byteLength;
        pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        // 2: Pages
        offsets[2] = byteLength;
        pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.join(" ")}] /Count ${pageCount} >>\nendobj\n`);

        const a4WidthPt = 595.28;

        for (let i = 0; i < pageCount; i++) {
            const canvas = canvases[i];
            const dataUrl = canvas.toDataURL("image/jpeg", 0.93);
            const jpegBytes = base64ToUint8Array(dataUrl.split(",")[1]);

            const wPt = a4WidthPt;
            const hPt = Number(((canvas.height / canvas.width) * a4WidthPt).toFixed(2));

            const pageObjId = 3 + i * 3;
            const imgObjId = 4 + i * 3;
            const contentObjId = 5 + i * 3;

            const contentStream = `q\n${wPt.toFixed(2)} 0 0 ${hPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
            const contentBytes = asciiBytes(contentStream);

            // Page object
            offsets[pageObjId] = byteLength;
            pushStr(
                `${pageObjId} 0 obj\n` +
                `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt.toFixed(2)} ${hPt.toFixed(2)}] ` +
                `/Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\n` +
                `endobj\n`
            );

            // Image XObject
            offsets[imgObjId] = byteLength;
            pushStr(
                `${imgObjId} 0 obj\n` +
                `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} ` +
                `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
            );
            pushBytes(jpegBytes);
            pushStr("\nendstream\nendobj\n");

            // Content Stream
            offsets[contentObjId] = byteLength;
            pushStr(`${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
            pushBytes(contentBytes);
            pushStr("endstream\nendobj\n");
        }

        // Cross-reference table
        const xrefOffset = byteLength;
        pushStr(`xref\n0 ${totalObjects + 1}\n`);
        pushStr("0000000000 65535 f \n");
        for (let objId = 1; objId <= totalObjects; objId++) {
            pushStr(`${String(offsets[objId]).padStart(10, "0")} 00000 n \n`);
        }

        pushStr(
            `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\n` +
            `startxref\n${xrefOffset}\n%%EOF`
        );

        return new Blob(chunks, { type: "application/pdf" });
    }

    function triggerBlobDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    }

    function canvasToPngBlob(canvas) {
        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error("Gagal membuat file gambar PNG."));
            }, "image/png");
        });
    }

    async function downloadCategoryPng(categoryKey, allItems, settings, routes, includeUnavailable = false) {
        const meta = CATEGORY_META[categoryKey] || CATEGORY_META.makanan;
        const canvas = await renderCategoryPosterCanvas(categoryKey, allItems, settings, routes, includeUnavailable);
        const blob = await canvasToPngBlob(canvas);
        triggerBlobDownload(blob, `Daftar-Menu-SNACKER-${meta.fileSlug}.png`);
    }

    async function downloadCategoryPdf(categoryKey, allItems, settings, routes, includeUnavailable = false) {
        const meta = CATEGORY_META[categoryKey] || CATEGORY_META.makanan;
        const canvases = await renderCategoriesPdfCanvases([categoryKey], allItems, settings, routes, includeUnavailable);
        const pdfBlob = buildPdfFromCanvases(canvases);
        triggerBlobDownload(pdfBlob, `Daftar-Menu-SNACKER-${meta.fileSlug}.pdf`);
    }

    async function downloadAllPdf(allItems, settings, routes, includeUnavailable = false) {
        const canvases = await renderCategoriesPdfCanvases(CATEGORY_ORDER, allItems, settings, routes, includeUnavailable);
        const pdfBlob = buildPdfFromCanvases(canvases);
        triggerBlobDownload(pdfBlob, "Daftar-Menu-SNACKER-Lengkap.pdf");
    }

    async function downloadAllPngSeparate(allItems, settings, routes, includeUnavailable = false) {
        for (let i = 0; i < CATEGORY_ORDER.length; i++) {
            const catKey = CATEGORY_ORDER[i];
            await downloadCategoryPng(catKey, allItems, settings, routes, includeUnavailable);
            if (i < CATEGORY_ORDER.length - 1) {
                await new Promise((r) => setTimeout(r, 380));
            }
        }
    }

    window.SnackerMenuExporter = {
        CATEGORY_ORDER,
        CATEGORY_META,
        renderCategoryPosterCanvas,
        renderCategoriesPdfCanvases,
        buildPdfFromCanvases,
        downloadCategoryPng,
        downloadCategoryPdf,
        downloadAllPdf,
        downloadAllPngSeparate
    };
})();

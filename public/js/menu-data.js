/**
 * SNACKER — Structured Digital Menu Catalog & Central Configuration
 * Lokasi: Wancimekar, Kotabaru, Cikampek
 *
 * KONFIGURASI TERPUSAT:
 * - `RESTAURANT_LAT`, `RESTAURANT_LNG`, `RESTAURANT_MAPS_URL`: titik asal restoran SNACKER
 *   (diresolusi dari tautan resmi Google Maps: JF2H+274 Snacker Resto Online, Wancimekar, Kota Baru).
 * - `RESTAURANT_WHATSAPP`: nomor WhatsApp utama tujuan pesanan (format 628xxxxxxxxxx).
 * - `deliveryPricing`: aturan tarif ongkir otomatis berbasis jarak (km).
 */

const RESTAURANT_LAT = -6.399987;
const RESTAURANT_LNG = 107.478203;
const RESTAURANT_MAPS_URL = "https://maps.app.goo.gl/5pHACaWEuvPqSvpy7?g_st=ic";
const RESTAURANT_WHATSAPP = "6287741646989";

window.SNACKER_CONFIG = {
    brandName: "SNACKER",
    tagline: "Dapur Rumahan, Cemilan & Minuman Segar",
    locationShort: "Kotabaru, Cikampek",
    locationFull: "Wancimekar, Kec. Kota Baru, Cikampek, Karawang, Jawa Barat 41374",
    hours: "Setiap Hari · 10.00 – 22.00 WIB",

    // Nomor WhatsApp utama tujuan notifikasi pesanan (format internasional tanpa + atau 0)
    restaurantWhatsApp: RESTAURANT_WHATSAPP,

    // Koordinat & tautan resmi lokasi restoran (titik asal perhitungan jarak & ongkir)
    RESTAURANT_LAT,
    RESTAURANT_LNG,
    RESTAURANT_MAPS_URL,
    restaurantOrigin: {
        name: "SNACKER Resto Online",
        plusCode: "JF2H+274",
        address: "Wancimekar, Kec. Kota Baru, Cikampek, Karawang, Jawa Barat 41374",
        lat: RESTAURANT_LAT,
        lng: RESTAURANT_LNG,
        mapsUrl: RESTAURANT_MAPS_URL
    },

    // Formula tarif ongkir otomatis berbasis jarak
    deliveryPricing: {
        baseKm: 2.0,              // 0 – 2.0 km terkena tarif dasar
        baseFee: 5000,            // Rp5.000 untuk 2 km pertama
        perAdditionalKmFee: 3000, // +Rp3.000 per 1 km tambahan di atas 2 km
        roundingUnit: 1000,       // Dibulatkan ke atas ke kelipatan Rp1.000 terdekat
        roadWindingFactor: 1.25,  // Faktor kelokan jalan untuk fallback Haversine
        maxAutoRadiusKm: 10.0     // Di atas 10 km muncul peringatan konfirmasi admin
    },

    whatsappPrimary: {
        label: "Admin 1 (Utama)",
        display: "0877-4164-6989",
        number: RESTAURANT_WHATSAPP
    },
    whatsappSecondary: {
        label: "Admin 2 (Delivery)",
        display: "0897-7486-801",
        number: "628977486801"
    },
    paymentMethods: ["QRIS", "DANA", "SEABANK", "Tunai"],
    paymentDetails: {
        QRIS: {
            label: "QRIS",
            merchant: "Snacker",
            nmid: "ID1026534147099",
            image: "images/qris-snacker.jpg",
            note: "Scan QRIS Snacker dari aplikasi e-wallet atau m-banking apa saja."
        },
        DANA: {
            label: "DANA",
            number: "087741646989",
            accountName: "Herni Yusnita",
            note: "Transfer ke nomor DANA di atas lalu kirim bukti bayar di WhatsApp."
        },
        SEABANK: {
            label: "SeaBank",
            number: "901100350636",
            accountName: "Herni Yusnita",
            note: "Transfer ke rekening SeaBank di atas lalu kirim bukti bayar di WhatsApp."
        },
        Tunai: {
            label: "Tunai",
            note: "Bayar tunai langsung saat pesanan diterima atau diambil di tempat."
        }
    },

    // Konfigurasi peta lokasi pemesan (default berpusat di SNACKER Resto, Kotabaru, Cikampek)
    map: {
        defaultCenter: {
            lat: RESTAURANT_LAT,
            lng: RESTAURANT_LNG
        },
        defaultZoom: 15,
        defaultLabel: "SNACKER Resto · Wancimekar, Kotabaru",
        searchBias: "Kotabaru Cikampek Karawang"
    },

    /**
     * KONFIGURASI AKSES ADMIN TERSEMBUNYI (DISCREET ADMIN ACCESS)
     * - Shortcut Desktop : Ctrl + Shift + A (Windows/Linux) atau Cmd + Shift + A (macOS)
     * - Gesture Mobile   : Ketuk logo SNACKER di header ATAU teks "© 2026 SNACKER" di footer
     *                      sebanyak 5 kali cepat dalam waktu 2,5 detik (2500 ms).
     * - Autentikasi tetap wajib diverifikasi oleh server/auth guard (tidak pernah melewati password).
     */
    admin: {
        loginUrl: "api/admin-auth.php?action=login",
        dashboardUrl: "admin/index.php",
        sessionCheckUrl: "api/admin-auth.php?action=session",
        shortcut: {
            key: "a",
            requireShift: true,
            requireCtrlOrMeta: true
        },
        secretTap: {
            requiredTaps: 5,
            windowMs: 2500
        }
    },

    api: {
        bootstrapUrl: "api/bootstrap.php",
        ordersUrl: "api/orders.php"
    }
};

window.SNACKER_CATEGORIES = [
    { id: "semua", label: "Semua Menu" },
    { id: "makanan", label: "Makanan" },
    { id: "cemilan", label: "Cemilan" },
    { id: "minuman", label: "Minuman" }
];

window.SNACKER_MENU = [
    // =========================================================================
    // MAKANAN (30 Menu)
    // =========================================================================
    {
        id: "mkn-01",
        name: "Ayam Bakar + Nasi",
        category: "makanan",
        price: 15000,
        badge: "Best Seller",
        description: "Ayam bakar bumbu kecap rempah karamel dengan aroma panggangan smoky, disajikan bersama nasi hangat, sambal, dan lalapan segar.",
        fullDescription: "Potongan ayam pilihan yang diungkep perlahan dengan rempah Nusantara lalu dibakar hingga kecokelatan dengan olesan kecap manis gurih. Disajikan hangat lengkap dengan nasi pulen, sambal racikan dapur, dan lalapan segar.",
        image: "images/ayam-bakar.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-02",
        name: "Ayam Geprek + Nasi",
        category: "makanan",
        price: 15000,
        badge: "Best Seller",
        description: "Ayam goreng tepung renyah digeprek dengan sambal bawang segar yang pedas gurih, lengkap dengan nasi putih hangat.",
        fullDescription: "Ayam goreng krispi berbalut tepung berbumbu yang digeprek langsung bersama sambal bawang ulek dadakan. Nikmat disantap hangat dengan nasi putih pulen dan irisan timun segar.",
        image: "images/ayam-geprek.jpg",
        optionsType: "pedas",
        isBestSeller: true
    },
    {
        id: "mkn-03",
        name: "Ayam Penyet + Nasi",
        category: "makanan",
        price: 15000,
        badge: "Pedas",
        description: "Ayam ungkep goreng gurih yang dipenyet empuk bersama sambal terasi matang, nasi hangat, dan lalapan.",
        fullDescription: "Ayam goreng bumbu kuning tradisional yang empuk hingga ke tulang, dipenyet di atas cobek bersama sambal terasi rumahan yang sedap dan wangi, lengkap dengan nasi hangat.",
        image: "images/ayam-geprek.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-04",
        name: "Ayam Pecak + Nasi",
        category: "makanan",
        price: 15000,
        badge: "Pedas",
        description: "Ayam goreng gurih disiram kuah sambal pecak segar dengan aroma jahe, kencur, cabai, dan perasan jeruk limau.",
        fullDescription: "Sajian khas Betawi-Sunda berupa ayam goreng renyah dengan siraman sambal pecak hangat yang kaya rempah, pedas segar, dan menggugah selera bersama nasi putih.",
        image: "images/ayam-bakar.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-05",
        name: "Pecel Ayam + Nasi",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Ayam goreng bumbu kuning renyah di luar dan lembut di dalam, disajikan bersama sambal tomat khas dan nasi hangat.",
        fullDescription: "Menu klasik favorit semua kalangan: ayam ungkep goreng keemasan, sambal pecel gurih manis-pedas, lalapan segar, dan seporsi nasi hangat.",
        image: "images/ayam-bakar.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-06",
        name: "Ayam Balado + Nasi",
        category: "makanan",
        price: 15000,
        badge: "Pedas",
        description: "Ayam goreng empuk berbalut bumbu balado cabai merah segar yang harum dan gurih, ditemani nasi putih pulen.",
        fullDescription: "Ayam goreng berbumbu yang ditumis singkat dalam sambal balado merah ulek kasar dengan perpaduan pedas, gurih, dan sentuhan segar tomat.",
        image: "images/ayam-geprek.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-07",
        name: "Ayam Geprek + Nasi + Mie",
        category: "makanan",
        price: 25000,
        badge: "Favorit",
        description: "Paket porsi puas: ayam geprek sambal bawang, nasi putih hangat, dan mie goreng gurih dalam satu hidangan.",
        fullDescription: "Pilihan tepat saat lapar maksimal—perpaduan ayam geprek krispi pedas, nasi putih pulen, serta mie goreng berbumbu sedap yang mengenyangkan.",
        image: "images/ayam-geprek.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-08",
        name: "Ayam Geprek + Mie",
        category: "makanan",
        price: 15000,
        badge: "Pedas",
        description: "Kombinasi favorit ayam geprek krispi pedas dengan mie goreng berbumbu gurih yang praktis dan nikmat.",
        fullDescription: "Mie goreng gurih kenyal berpadu dengan potongan ayam geprek renyah dan sambal bawang ulek segar sesuai level pedas pilihan Anda.",
        image: "images/ayam-geprek.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-09",
        name: "Ayam Geprek + Nasi + Jengkol",
        category: "makanan",
        price: 25000,
        badge: "Favorit",
        description: "Ayam geprek pedas dan nasi hangat dipadukan dengan jengkol balado empuk yang legit dan kaya bumbu.",
        fullDescription: "Paket istimewa untuk pencinta cita rasa Nusantara: ayam geprek sambal bawang, nasi putih hangat, ditambah jengkol balado empuk tanpa bau menyengat.",
        image: "images/ayam-geprek.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-10",
        name: "Empal Daging + Nasi",
        category: "makanan",
        price: 25000,
        badge: "Favorit",
        description: "Irisan daging sapi empal empuk berbumbu manis gurih ketumbar, lengkap dengan nasi hangat, sambal, dan taburan bawang goreng.",
        fullDescription: "Daging sapi pilihan dimasak lama bersama rempah ketumbar, lengkuas, dan gula aren hingga serat daging empuk dan meresap sempurna.",
        image: "images/iga-bakar.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-11",
        name: "Iga Bakar + Nasi",
        category: "makanan",
        price: 25000,
        badge: "Best Seller",
        description: "Iga sapi bakar empuk berlapis bumbu kecap rempah karamel, disajikan dengan nasi hangat, sambal, dan jeruk limau.",
        fullDescription: "Iga sapi pilihan direbus hingga empuk lalu dibakar dengan olesan bumbu kecap rempah khas SNACKER hingga harum berkaramel. Dilengkapi nasi pulen, sambal, dan irisan jeruk limau.",
        image: "images/iga-bakar.jpg",
        optionsType: "sambal",
        isBestSeller: true
    },
    {
        id: "mkn-12",
        name: "Ikan Nila Pecak + Nasi",
        category: "makanan",
        price: 25000,
        badge: "Favorit",
        description: "Ikan nila goreng garing disiram sambal pecak rempah hangat nan segar, disajikan bersama nasi putih dan lalapan.",
        fullDescription: "Ikan nila segar digoreng hingga kulitnya renyah keemasan, lalu disiram kuah pecak dengan irisan bawang merah, cabai, jahe, dan perasan jeruk limau yang harum.",
        image: "images/ikan-seafood.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-13",
        name: "Cumi Asin Balado + Nasi",
        category: "makanan",
        price: 15000,
        badge: "Pedas",
        description: "Tumis cumi asin gurih kenyal dimasak dengan sambal balado pedas harum, paling nikmat disantap bersama nasi hangat.",
        fullDescription: "Cumi asin pilihan diolah bersih agar gurihnya pas, lalu ditumis bersama cabai merah, bawang, dan daun jeruk hingga meresap. Disajikan hangat dengan nasi putih.",
        image: "images/ikan-seafood.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-14",
        name: "Pecel Lele + Nasi",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Ikan lele goreng renyah beraroma kunyit ketumbar, lengkap dengan sambal terasi gurih, lalapan, dan nasi hangat.",
        fullDescription: "Lele segar berbumbu kuning digoreng garing hingga bagian siripnya renyah, disajikan dengan sambal pecel ulek, lalapan segar, dan nasi pulen.",
        image: "images/ikan-seafood.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-15",
        name: "Chicken Katsu + Nasi",
        category: "makanan",
        price: 20000,
        badge: "Baru",
        description: "Fillet dada ayam balut tepung roti renyah keemasan, disajikan dengan saus gurih, salad segar, dan nasi putih hangat.",
        fullDescription: "Fillet ayam lembut berlapis tepung panko yang digoreng renyah, dipotong rapi dan disajikan bersama nasi hangat serta saus pendamping yang lezat.",
        image: "images/ayam-geprek.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-16",
        name: "Nasi Goreng Ati Ampela",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Nasi goreng wok smoky dengan potongan ati ampela gurih, telur, sayuran, kerupuk, dan taburan bawang goreng.",
        fullDescription: "Nasi goreng berbumbu rempah rumahan dimasak dengan api besar bersama potongan ati ampela empuk yang sedap dan wangi.",
        image: "images/nasi-goreng.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-17",
        name: "Nasi Goreng Suir Ayam",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Nasi goreng gurih harum dengan suwiran daging ayam berbumbu, telur orak-arik, acar, dan kerupuk renyah.",
        fullDescription: "Perpaduan nasi goreng klasik dengan suwiran ayam goreng yang melimpah, dimasak hangat bersama bumbu bawang dan kecap manis pilihan.",
        image: "images/nasi-goreng.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-18",
        name: "Nasi Goreng Sosis",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Nasi goreng hangat beraroma bawang dengan irisan sosis sapi gurih, telur, dan pelengkap kerupuk.",
        fullDescription: "Nasi goreng favorit yang cocok untuk semua usia—irisan sosis gurih berpadu nasi berbumbu smoky dan pelengkap acar segar.",
        image: "images/nasi-goreng.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-19",
        name: "Nasi Goreng Bakso",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Nasi goreng bumbu spesial dengan irisan bakso sapi kenyal, sayuran segar, dan taburan bawang merah goreng.",
        fullDescription: "Nasi goreng rumahan beraroma sedap dengan potongan bakso sapi yang melimpah, dimasak panas-panas sesuai tingkat kepedasan selera Anda.",
        image: "images/nasi-goreng.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-20",
        name: "Nasi Goreng Cikur",
        category: "makanan",
        price: 15000,
        badge: "Favorit",
        description: "Nasi goreng khas Sunda beraroma kencur (cikur) yang harum dan hangat, gurih khas rempah Nusantara.",
        fullDescription: "Racikan nasi goreng tradisional Sunda dengan bumbu ulek kencur segar, bawang putih, dan cabai yang menghadirkan aroma khas menggugah selera.",
        image: "images/nasi-goreng.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-21",
        name: "Nasi Goreng Teri",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Nasi goreng gurih dengan ikan teri goreng renyah yang asin sedap, cocok dinikmati hangat dengan cabai pilihan.",
        fullDescription: "Nasi goreng berbumbu harum dipadukan ikan teri medan/asin yang digoreng garing sehingga menghadirkan tekstur renyah di setiap suapan.",
        image: "images/nasi-goreng.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-22",
        name: "Nasi Goreng Komplit",
        category: "makanan",
        price: 20000,
        badge: "Best Seller",
        description: "Nasi goreng spesial dengan isian lengkap: suwir ayam, bakso, sosis, telur ceplok, acar segar, dan kerupuk.",
        fullDescription: "Versi terlengkap nasi goreng dapur SNACKER—berlimpah topping suwiran ayam, bakso, sosis, serta telur mata sapi hangat di atasnya.",
        image: "images/nasi-goreng.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-23",
        name: "Kwetiau Komplit",
        category: "makanan",
        price: 17000,
        badge: "",
        description: "Kwetiau kenyal dimasak dengan telur, suwiran ayam, bakso, sosis, dan sayuran segar dalam bumbu gurih smoky.",
        fullDescription: "Kwetiau lembut yang ditumis dengan bumbu kecap manis-gurih beraroma wok, dilengkapi topping komplit dan bawang goreng renyah.",
        image: "images/mie-kwetiau.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-24",
        name: "Mie Tek-Tek Komplit",
        category: "makanan",
        price: 17000,
        badge: "Favorit",
        description: "Mie tek-tek berbumbu kemiri dan bawang yang gurih medok, dilengkapi telur, ayam, bakso, sosis, dan sawi segar.",
        fullDescription: "Tersedia goreng maupun nyemek (tulis di catatan)—mie tek-tek khas rumahan dengan aroma bumbu kemiri autentik dan topping melimpah.",
        image: "images/mie-kwetiau.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-25",
        name: "Makaroni Basah Telor",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Makaroni lembut ditumis hangat bersama telur orak-arik dan bumbu gurih pedas yang nikmat disantap kapan saja.",
        fullDescription: "Sajian makaroni basah kenyal dengan balutan telur orak-arik lembut dan bumbu rempah gurih yang bisa disesuaikan level pedasnya.",
        image: "images/mie-kwetiau.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-26",
        name: "Makaroni Basah Komplit",
        category: "makanan",
        price: 17000,
        badge: "",
        description: "Makaroni basah berbumbu sedap dengan isian ekstra lengkap: telur, sosis, bakso, dan sayuran segar.",
        fullDescription: "Porsi lebih kaya rasa dari makaroni basah—dilengkapi telur, potongan sosis, bakso, serta bumbu gurih pedas yang meresap.",
        image: "images/mie-kwetiau.jpg",
        optionsType: "pedas"
    },
    {
        id: "mkn-27",
        name: "Sop Iga Sapi",
        category: "makanan",
        price: 25000,
        badge: "Favorit",
        description: "Kuah kaldu bening rempah hangat dengan potongan iga sapi empuk, wortel, kentang, seledri, dan bawang goreng.",
        fullDescription: "Sop iga sapi rumahan yang menghangatkan—kuah kaldu gurih alami dari rebusan iga sapi empuk bersama pala, cengkih, wortel, dan kentang lembut.",
        image: "images/sop-iga.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-28",
        name: "Sop Ayam",
        category: "makanan",
        price: 15000,
        badge: "",
        description: "Sup ayam kuah bening gurih dengan daging ayam empuk, sayuran segar, daun bawang, dan taburan bawang goreng.",
        fullDescription: "Hidangan berkuah ringan dan menenangkan dengan kaldu ayam rumahan, potongan wortel dan kentang segar, pas dinikmati saat makan siang maupun malam.",
        image: "images/sop-iga.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-29",
        name: "Udang Krispy",
        category: "makanan",
        price: 15000,
        badge: "Baru",
        description: "Udang segar berbalut tepung berbumbu yang digoreng keemasan hingga garing renyah, gurih untuk lauk maupun santai.",
        fullDescription: "Udang pilihan dibersihkan lalu digoreng dalam balutan tepung renyah berbumbu gurih. Nikmat dipadukan dengan nasi hangat atau cocolan sambal.",
        image: "images/ikan-seafood.jpg",
        optionsType: "sambal"
    },
    {
        id: "mkn-30",
        name: "Jengkol Balado",
        category: "makanan",
        price: 10000,
        badge: "Pedas",
        description: "Jengkol pulen empuk dimasak dengan sambal balado cabai merah yang pedas gurih dan wangi rempah.",
        fullDescription: "Lauk pendamping favorit: jengkol tua pilihan yang diolah empuk dan legit lalu dibalut sambal balado merah yang kaya rasa.",
        image: "images/ikan-seafood.jpg",
        optionsType: "pedas"
    },

    // =========================================================================
    // CEMILAN (24 Menu)
    // =========================================================================
    {
        id: "cml-01",
        name: "Baso Mercon",
        category: "cemilan",
        price: 10000,
        badge: "Pedas",
        description: "Bakso sapi kenyal ditumis dengan sambal cabai rawit mercon yang pedas nampol dan aromatik daun jeruk.",
        fullDescription: "Cemilan pedas favorit pencinta cabai—bakso sapi gurih berbalut bumbu mercon merah menyala dengan aroma daun jeruk segar.",
        image: "images/seblak.jpg",
        optionsType: "pedas"
    },
    {
        id: "cml-02",
        name: "Baso Goreng",
        category: "cemilan",
        price: 10000,
        badge: "",
        description: "Bakso goreng renyah mekar di luar dan kenyal di dalam, disajikan hangat dengan cocolan saus pedas manis.",
        fullDescription: "Potongan bakso yang digoreng hingga garing keemasan, praktis dan gurih untuk teman ngobrol maupun pelengkap makan.",
        image: "images/seblak.jpg",
        optionsType: "sambal"
    },
    {
        id: "cml-03",
        name: "Baso Bakar",
        category: "cemilan",
        price: 10000,
        badge: "Favorit",
        description: "Tusukan bakso bakar berbalut saus kecap mentega gurih manis dengan sentuhan aroma smoky panggangan.",
        fullDescription: "Bakso pilihan yang dibakar perlahan sambil diolesi bumbu kecap manis-pedas hingga berkaramel harum.",
        image: "images/seblak.jpg",
        optionsType: "pedas"
    },
    {
        id: "cml-04",
        name: "Sosis Goreng",
        category: "cemilan",
        price: 10000,
        badge: "",
        description: "Sosis gurih digoreng mekar keemasan, disajikan hangat dengan saus sambal dan mayones.",
        fullDescription: "Cemilan ringan klasik yang selalu disukai—sosis berkualitas digoreng hangat dan renyah di tepiannya.",
        image: "images/seblak.jpg",
        optionsType: "sambal"
    },
    {
        id: "cml-05",
        name: "Sosis Bakar",
        category: "cemilan",
        price: 10000,
        badge: "",
        description: "Sosis bakar olesan bumbu BBQ kecap manis gurih dengan garis panggangan harum dan topping saus pilihan.",
        fullDescription: "Sosis berdaging tebal yang dikerat rapi dan dibakar bersama mentega serta saus bakaran manis-gurih.",
        image: "images/seblak.jpg",
        optionsType: "pedas"
    },
    {
        id: "cml-06",
        name: "Sosis Solo Ayam Isi 5",
        category: "cemilan",
        price: 10000,
        badge: "Favorit",
        description: "5 pcs sosis solo kulit lembut berisi suwiran daging ayam berbumbu gurih manis, digoreng hangat keemasan.",
        fullDescription: "Kudapan khas Solo dengan dadar tipis lembut yang membungkus isian ayam suwir berbumbu rempah halus, disajikan 5 potong hangat.",
        image: "images/risoles-sosis-solo.jpg",
        optionsType: "sambal"
    },
    {
        id: "cml-07",
        name: "Sosis Solo Ayam Isi 10",
        category: "cemilan",
        price: 20000,
        badge: "",
        description: "Paket hemat 10 pcs sosis solo ayam gurih lembut, pas untuk dinikmati bersama keluarga atau teman.",
        fullDescription: "Porsi sharing berisi 10 potong sosis solo isi ayam suwir berbumbu legit, digoreng fresh sebelum dikirim.",
        image: "images/risoles-sosis-solo.jpg",
        optionsType: "sambal"
    },
    {
        id: "cml-08",
        name: "Risoles Roguet Isi 5",
        category: "cemilan",
        price: 10000,
        badge: "Favorit",
        description: "5 pcs risoles balut tepung panir renyah dengan isian ragout ayam dan sayuran creamy yang lembut.",
        fullDescription: "Risoles homemade berkulit garing dengan isian ragout susu gurih, potongan wortel, kentang, dan ayam, lengkap dengan cabai rawit hijau.",
        image: "images/risoles-sosis-solo.jpg",
        optionsType: "sambal"
    },
    {
        id: "cml-09",
        name: "Risoles Roguet Isi 10",
        category: "cemilan",
        price: 20000,
        badge: "",
        description: "Paket sharing 10 pcs risoles ragout creamy berkulit renyah, cocok untuk arisan, rapat, atau kumpul santai.",
        fullDescription: "10 potong risoles ragout hangat yang digoreng keemasan hingga renyah di luar dan lembut creamy di dalam.",
        image: "images/risoles-sosis-solo.jpg",
        optionsType: "sambal"
    },
    {
        id: "cml-10",
        name: "Seblak Ceker",
        category: "cemilan",
        price: 15000,
        badge: "Pedas",
        description: "Seblak kuah kencur pedas gurih dengan ceker ayam empuk, kerupuk kenyal, telur, dan sayuran segar.",
        fullDescription: "Kuah seblak khas Jawa Barat beraroma cikur dan bawang putih yang kuat, berpadu ceker empuk dan kerupuk basah yang nikmat.",
        image: "images/seblak.jpg",
        optionsType: "pedas"
    },
    {
        id: "cml-11",
        name: "Seblak Tulang",
        category: "cemilan",
        price: 15000,
        badge: "Pedas",
        description: "Seblak berkuah gurih pedas dengan tulang ayam rangu berdaging yang meresap bumbu kencur khas.",
        fullDescription: "Sensasi gurih kaldu tulang ayam berpadu kuah seblak pedas kencur, kerupuk, makaroni, dan sawi segar.",
        image: "images/seblak.jpg",
        optionsType: "pedas"
    },
    {
        id: "cml-12",
        name: "Seblak Bakso",
        category: "cemilan",
        price: 15000,
        badge: "Pedas",
        description: "Seblak kuah rempah kencur dengan potongan bakso sapi kenyal, kerupuk lembut, dan telur kocok gurih.",
        fullDescription: "Perpaduan praktis bakso sapi dan kerupuk basah dalam kuah seblak hangat yang bisa diatur tingkat pedasnya.",
        image: "images/seblak.jpg",
        optionsType: "pedas"
    },
    {
        id: "cml-13",
        name: "Seblak Sosis",
        category: "cemilan",
        price: 15000,
        badge: "Pedas",
        description: "Seblak hangat pedas gurih berisi irisan sosis, kerupuk basah, telur, dan sayuran hijau segar.",
        fullDescription: "Seblak rumahan dengan potongan sosis melimpah dan kuah bumbu kencur yang segar serta menghangatkan.",
        image: "images/seblak.jpg",
        optionsType: "pedas"
    },
    {
        id: "cml-14",
        name: "Seblak Komplit",
        category: "cemilan",
        price: 17000,
        badge: "Best Seller",
        description: "Seblak favorit dengan isian paling lengkap: ceker, tulang, bakso, sosis, telur, kerupuk, dan sayuran.",
        fullDescription: "Semangkuk penuh kenikmatan seblak khas SNACKER—kuah kencur medok pedas gurih dengan seluruh topping favorit dalam satu porsi mantap.",
        image: "images/seblak.jpg",
        optionsType: "pedas",
        isBestSeller: true
    },
    {
        id: "cml-15",
        name: "Pisang Goreng",
        category: "cemilan",
        price: 10000,
        badge: "",
        description: "Pisang manis matang pilihan digoreng dalam adonan tepung renyah hangat, teman pas untuk teh atau kopi.",
        fullDescription: "Pisang goreng rumahan yang manis legit di dalam dan garing keemasan di luar, digoreng segar saat dipesan.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },
    {
        id: "cml-16",
        name: "Pisang Krispi Coklat Keju",
        category: "cemilan",
        price: 15000,
        badge: "Favorit",
        description: "Pisang goreng krispi renyah dengan siraman cokelat leleh, susu kental manis, dan parutan keju melimpah.",
        fullDescription: "Perpaduan tekstur garing krispi dari pisang goreng hangat dengan topping cokelat manis dan keju cheddar gurih yang lumer.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },
    {
        id: "cml-17",
        name: "Paket Tahu Tempe",
        category: "cemilan",
        price: 5000,
        badge: "",
        description: "Tahu dan tempe goreng bumbu ketumbar bawang putih yang gurih hangat, pas sebagai camilan atau tambahan lauk.",
        fullDescription: "Tahu lembut dan tempe gurih yang dimarinasi bumbu bawang ketumbar lalu digoreng hangat keemasan.",
        image: "images/risoles-sosis-solo.jpg",
        optionsType: "sambal"
    },
    {
        id: "cml-18",
        name: "Pisang Bakar Coklat Keju",
        category: "cemilan",
        price: 13000,
        badge: "",
        description: "Pisang kepok bakar mentega yang harum karamel dengan taburan meses cokelat, keju parut, dan susu manis.",
        fullDescription: "Pisang manis dipanggang dengan margarin hingga harum lembut, lalu diberi topping cokelat dan keju parut yang seimbang.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },
    {
        id: "cml-19",
        name: "Pisang Bakar Full Keju",
        category: "cemilan",
        price: 15000,
        badge: "",
        description: "Pisang bakar mentega hangat dengan taburan keju parut ekstra melimpah dan siraman susu kental manis.",
        fullDescription: "Khusus pencinta keju: pisang bakar karamel lembut diselimuti gunungan keju cheddar parut yang gurih creamy.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },
    {
        id: "cml-20",
        name: "Pisang Bakar Full Coklat",
        category: "cemilan",
        price: 15000,
        badge: "",
        description: "Pisang bakar lembut harum mentega dengan balutan cokelat pekat manis yang meleleh di setiap potongan.",
        fullDescription: "Sajian manis hangat berisi pisang bakar karamel dengan ekstra topping cokelat leleh yang rich dan memanjakan lidah.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },
    {
        id: "cml-21",
        name: "Roti Bakar Coklat Keju",
        category: "cemilan",
        price: 13000,
        badge: "Best Seller",
        description: "Roti tebal panggang mentega garing di luar lembut di dalam, diisi cokelat leleh dan keju parut gurih.",
        fullDescription: "Roti bakar klasik favorit sepanjang masa—dipanggang dengan olesan mentega harum hingga renyah keemasan, berpadu isian cokelat dan keju cheddar melimpah.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none",
        isBestSeller: true
    },
    {
        id: "cml-22",
        name: "Roti Bakar Full Keju",
        category: "cemilan",
        price: 15000,
        badge: "",
        description: "Roti bakar mentega hangat dengan isian dan taburan keju cheddar parut penuh serta susu kental manis.",
        fullDescription: "Roti tebal panggang garing yang dibanjiri parutan keju gurih creamy, cocok disantap hangat di sore maupun malam hari.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },
    {
        id: "cml-23",
        name: "Roti Bakar Full Coklat",
        category: "cemilan",
        price: 15000,
        badge: "",
        description: "Roti bakar lembut beraroma butter dengan isian cokelat ekstra tebal yang lumer saat disajikan hangat.",
        fullDescription: "Sajian roti bakar dengan lapisan cokelat ganda yang lumer dan harum, manis pas untuk teman santai.",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },
    {
        id: "cml-24",
        name: "Roti Bakar Pisang Coklat Keju",
        category: "cemilan",
        price: 15000,
        badge: "Favorit",
        description: "Kombinasi istimewa roti bakar mentega, irisan pisang manis, cokelat leleh, dan parutan keju gurih.",
        fullDescription: "Tiga rasa favorit dalam satu gigitan: pisang manis hangat, cokelat lumer, dan keju parut gurih di dalam roti bakar renyah (Roti Bakar Pisang CkltKju).",
        image: "images/pisang-roti-bakar.jpg",
        optionsType: "none"
    },

    // =========================================================================
    // MINUMAN (13 Menu)
    // =========================================================================
    {
        id: "mnm-01",
        name: "Wedang Jahe Susu",
        category: "minuman",
        price: 10000,
        badge: "Favorit",
        description: "Seduhan jahe rempah hangat dipadukan susu creamy lembut yang menenangkan tenggorokan dan menghangatkan badan.",
        fullDescription: "Minuman tradisional modern dari jahe segar yang diseduh hangat bersama susu manis gurih, cocok dinikmati saat hujan atau malam hari.",
        image: "images/minuman-coklat-kopi.jpg",
        optionsType: "suhu"
    },
    {
        id: "mnm-02",
        name: "Choco Drink",
        category: "minuman",
        price: 10000,
        badge: "Favorit",
        description: "Minuman cokelat pekat creamy dengan rasa manis seimbang, nikmat disajikan dingin ber-es maupun hangat.",
        fullDescription: "Racikan bubuk kakao berkualitas dengan susu lembut yang menghasilkan tekstur cokelat kaya rasa dan menyegarkan.",
        image: "images/minuman-coklat-kopi.jpg",
        optionsType: "suhu"
    },
    {
        id: "mnm-03",
        name: "Cappucino",
        category: "minuman",
        price: 10000,
        badge: "",
        description: "Perpaduan kopi aromatik dan susu creamy lembut dengan sentuhan buih ringan, tersedia dingin atau hangat.",
        fullDescription: "Cappucino nikmat dengan keseimbangan rasa kopi dan susu yang pas untuk menemani cemilan roti bakar atau santap siang.",
        image: "images/minuman-coklat-kopi.jpg",
        optionsType: "suhu"
    },
    {
        id: "mnm-04",
        name: "TiraMisu",
        category: "minuman",
        price: 10000,
        badge: "Baru",
        description: "Minuman dessert creamy dengan aroma khas kopi tiramisu, krim lembut, dan sentuhan kakao manis.",
        fullDescription: "Terinspirasi dari dessert Italia klasik—rasa manis lembut tiramisu berpadu aroma kopi halus yang menyegarkan.",
        image: "images/minuman-coklat-kopi.jpg",
        optionsType: "suhu"
    },
    {
        id: "mnm-05",
        name: "Jus Mangga",
        category: "minuman",
        price: 10000,
        badge: "Favorit",
        description: "Jus buah mangga matang segar bertekstur kental manis alami, diblender dingin saat dipesan.",
        fullDescription: "Terbuat dari potongan buah mangga harum manis segar tanpa pemanis buatan berlebih, menyegarkan di cuaca panas.",
        image: "images/teh-poci.jpg",
        optionsType: "gula"
    },
    {
        id: "mnm-06",
        name: "Jus Melon",
        category: "minuman",
        price: 10000,
        badge: "",
        description: "Jus melon segar berwarna hijau lembut dengan rasa manis ringan dan aroma buah yang menyejukkan.",
        fullDescription: "Buah melon pilihan diblender halus bersama es batu segar, menghasilkan minuman ringan yang cepat melepas dahaga.",
        image: "images/teh-poci.jpg",
        optionsType: "gula"
    },
    {
        id: "mnm-07",
        name: "Jus Alpukat",
        category: "minuman",
        price: 10000,
        badge: "Best Seller",
        description: "Jus alpukat mentega kental dan creamy dengan sentuhan susu cokelat, kaya rasa dan mengenyangkan.",
        fullDescription: "Alpukat matang berkualitas diblender lembut hingga creamy sempurna, disajikan dingin dengan swirl susu cokelat klasik.",
        image: "images/teh-poci.jpg",
        optionsType: "gula"
    },
    {
        id: "mnm-08",
        name: "Jus Strawberry",
        category: "minuman",
        price: 10000,
        badge: "",
        description: "Jus stroberi segar dengan perpaduan rasa manis dan asam menyegarkan, kaya vitamin.",
        fullDescription: "Stroberi merah segar diblender dingin menghasilkan rasa asam-manis cerah yang pas dipadukan dengan menu pedas.",
        image: "images/teh-poci.jpg",
        optionsType: "gula"
    },
    {
        id: "mnm-09",
        name: "Jus Jambu",
        category: "minuman",
        price: 10000,
        badge: "",
        description: "Jus jambu biji merah segar yang lembut, manis alami, dan disaring halus untuk kenikmatan maksimal.",
        fullDescription: "Jambu merah matang pilihan diblender dingin dan disaring bersih, segar sekaligus kaya manfaat vitamin C.",
        image: "images/teh-poci.jpg",
        optionsType: "gula"
    },
    {
        id: "mnm-10",
        name: "Jus Naga",
        category: "minuman",
        price: 10000,
        badge: "",
        description: "Jus buah naga merah segar berwarna cerah alami dengan tekstur lembut dan rasa manis menyegarkan.",
        fullDescription: "Buah naga merah segar diblender dingin tanpa pewarna buatan, menghasilkan kesegaran tropis yang ringan dan menyehatkan.",
        image: "images/teh-poci.jpg",
        optionsType: "gula"
    },
    {
        id: "mnm-11",
        name: "Teh Poci Jumbo",
        category: "minuman",
        price: 5000,
        badge: "Favorit",
        description: "Teh melati seduhan poci beraroma wangi khas dalam gelas ukuran jumbo, segar dan hemat.",
        fullDescription: "Seduhan teh wangi melati khas poci dengan rasa sepat manis yang pas, disajikan dalam porsi jumbo menyegarkan.",
        image: "images/teh-poci.jpg",
        optionsType: "suhu"
    },
    {
        id: "mnm-12",
        name: "Le Mineraal 600 Ml",
        category: "minuman",
        price: 5000,
        badge: "",
        description: "Air mineral botol 600 ml yang jernih dan segar, tersedia dingin maupun suhu ruang.",
        fullDescription: "Air mineral kemasan tersegel 600 ml praktis untuk menemani santapan Anda.",
        image: "images/teh-poci.jpg",
        optionsType: "suhu_botol"
    },
    {
        id: "mnm-13",
        name: "Le Mineraal 1,5 Ltr",
        category: "minuman",
        price: 9000,
        badge: "",
        description: "Air mineral kemasan botol besar 1,5 liter, cocok untuk dinikmati bersama keluarga atau teman.",
        fullDescription: "Kemasan ekonomis 1,5 liter air mineral segar tersegel, tersedia dalam kondisi dingin maupun biasa.",
        image: "images/teh-poci.jpg",
        optionsType: "suhu_botol"
    }
];

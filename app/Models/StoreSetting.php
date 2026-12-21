<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class StoreSetting extends Model
{
    protected $primaryKey = 'setting_key';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'setting_key',
        'setting_value',
    ];

    /**
     * Default setting key => value map derived from config/snacker.php.
     */
    public static function defaults(): array
    {
        return [
            'brand_name' => (string) config('snacker.brand_name'),
            'location_short' => (string) config('snacker.location_short'),
            'location_full' => (string) config('snacker.location_full'),
            'hours' => (string) config('snacker.hours'),
            'restaurant_whatsapp' => (string) config('snacker.whatsapp.primary'),
            'whatsapp_primary_display' => (string) config('snacker.whatsapp.primary_display'),
            'whatsapp_secondary' => (string) config('snacker.whatsapp.secondary'),
            'whatsapp_secondary_display' => (string) config('snacker.whatsapp.secondary_display'),
            'restaurant_lat' => (string) config('snacker.origin.lat'),
            'restaurant_lng' => (string) config('snacker.origin.lng'),
            'restaurant_maps_url' => (string) config('snacker.origin.maps_url'),
            'delivery_base_km' => (string) config('snacker.delivery.base_km'),
            'delivery_base_fee' => (string) config('snacker.delivery.base_fee'),
            'delivery_extra_fee' => (string) config('snacker.delivery.per_additional_km_fee'),
            'delivery_rounding_unit' => (string) config('snacker.delivery.rounding_unit'),
            'delivery_max_radius_km' => (string) config('snacker.delivery.max_auto_radius_km'),
            'payment_qris_merchant' => (string) config('snacker.payment.qris_merchant'),
            'payment_qris_nmid' => (string) config('snacker.payment.qris_nmid'),
            'payment_qris_image' => (string) config('snacker.payment.qris_image'),
            'payment_dana_number' => (string) config('snacker.payment.dana_number'),
            'payment_dana_name' => (string) config('snacker.payment.dana_name'),
            'payment_seabank_number' => (string) config('snacker.payment.seabank_number'),
            'payment_seabank_name' => (string) config('snacker.payment.seabank_name'),
        ];
    }

    /**
     * Merged key => value map of defaults + database overrides.
     */
    public static function allMap(): array
    {
        try {
            $stored = static::query()->pluck('setting_value', 'setting_key')->toArray();
        } catch (\Throwable) {
            $stored = [];
        }

        return array_merge(static::defaults(), $stored);
    }

    public static function setMany(array $pairs): void
    {
        foreach ($pairs as $key => $value) {
            static::query()->updateOrCreate(
                ['setting_key' => $key],
                ['setting_value' => (string) $value]
            );
        }
    }

    public static function resolveAssetUrl(string $path, string $fallback = 'images/qris-snacker.jpg'): string
    {
        $normalized = ltrim(trim($path), '/');
        if ($normalized === '') {
            return asset($fallback);
        }
        if (str_starts_with($normalized, 'http://') || str_starts_with($normalized, 'https://')) {
            return $normalized;
        }
        if (str_starts_with($normalized, 'media/')) {
            return asset($normalized);
        }
        if (str_starts_with($normalized, 'storage/')) {
            $diskPath = substr($normalized, strlen('storage/'));
            return Storage::disk('public')->exists($diskPath) ? asset($normalized) : asset($fallback);
        }
        if (str_starts_with($normalized, 'qris/') || str_starts_with($normalized, 'menus/')) {
            return Storage::disk('public')->exists($normalized) ? asset('storage/' . $normalized) : asset($fallback);
        }
        return is_file(public_path($normalized)) ? asset($normalized) : asset($fallback);
    }

    /**
     * Build the exact frontend SNACKER_CONFIG object expected by public/js/main.js.
     */
    public static function resolvedFrontendConfig(): array
    {
        $s = static::allMap();
        $lat = (float) $s['restaurant_lat'];
        $lng = (float) $s['restaurant_lng'];
        $waPrimary = $s['restaurant_whatsapp'];
        $waSecondary = $s['whatsapp_secondary'];
        $qrisUrl = static::resolveAssetUrl($s['payment_qris_image'], 'images/qris-snacker.jpg');

        return [
            'brandName' => $s['brand_name'],
            'tagline' => (string) config('snacker.tagline'),
            'locationShort' => $s['location_short'],
            'locationFull' => $s['location_full'],
            'hours' => $s['hours'],
            'restaurantWhatsApp' => $waPrimary,
            'RESTAURANT_LAT' => $lat,
            'RESTAURANT_LNG' => $lng,
            'RESTAURANT_MAPS_URL' => $s['restaurant_maps_url'],
            'placeholderImage' => asset(config('snacker.placeholder_image', 'images/menu-placeholder.svg')),
            'logoUrl' => asset('images/logo-snacker.png'),
            'restaurantOrigin' => [
                'name' => (string) config('snacker.origin.name', 'SNACKER Resto Online'),
                'plusCode' => (string) config('snacker.origin.plus_code', 'JF2H+274'),
                'address' => $s['location_full'],
                'lat' => $lat,
                'lng' => $lng,
                'mapsUrl' => $s['restaurant_maps_url'],
            ],
            'deliveryPricing' => [
                'baseKm' => (float) $s['delivery_base_km'],
                'baseFee' => (int) $s['delivery_base_fee'],
                'perAdditionalKmFee' => (int) $s['delivery_extra_fee'],
                'roundingUnit' => (int) $s['delivery_rounding_unit'],
                'roadWindingFactor' => (float) config('snacker.delivery.road_winding_factor', 1.25),
                'maxAutoRadiusKm' => (float) $s['delivery_max_radius_km'],
            ],
            'whatsappPrimary' => [
                'label' => 'Admin 1 (Utama)',
                'display' => $s['whatsapp_primary_display'],
                'number' => $waPrimary,
            ],
            'whatsappSecondary' => [
                'label' => 'Admin 2 (Delivery)',
                'display' => $s['whatsapp_secondary_display'],
                'number' => $waSecondary,
            ],
            'paymentMethods' => ['QRIS', 'DANA', 'SEABANK', 'Tunai'],
            'paymentDetails' => [
                'QRIS' => [
                    'label' => 'QRIS',
                    'merchant' => $s['payment_qris_merchant'],
                    'nmid' => $s['payment_qris_nmid'],
                    'image' => $qrisUrl,
                    'note' => 'Scan QRIS Snacker dari aplikasi e-wallet atau m-banking apa saja.',
                ],
                'DANA' => [
                    'label' => 'DANA',
                    'number' => $s['payment_dana_number'],
                    'accountName' => $s['payment_dana_name'],
                    'note' => 'Transfer ke nomor DANA di atas lalu kirim bukti bayar di WhatsApp.',
                ],
                'SEABANK' => [
                    'label' => 'SeaBank',
                    'number' => $s['payment_seabank_number'],
                    'accountName' => $s['payment_seabank_name'],
                    'note' => 'Transfer ke rekening SeaBank di atas lalu kirim bukti bayar di WhatsApp.',
                ],
                'Tunai' => [
                    'label' => 'Tunai',
                    'note' => 'Bayar tunai langsung saat pesanan diterima atau diambil di tempat.',
                ],
            ],
            'map' => [
                'defaultCenter' => [
                    'lat' => $lat,
                    'lng' => $lng,
                ],
                'defaultZoom' => (int) config('snacker.origin.default_zoom', 15),
                'defaultLabel' => 'SNACKER Resto · Wancimekar, Kotabaru',
                'searchBias' => (string) config('snacker.origin.search_bias', 'Kotabaru Cikampek Karawang'),
            ],
            'admin' => [
                'loginUrl' => route('admin.login.submit', [], false),
                'dashboardUrl' => route('admin.dashboard', [], false),
                'sessionCheckUrl' => route('admin.session', [], false),
                'shortcut' => [
                    'key' => 'a',
                    'requireShift' => true,
                    'requireCtrlOrMeta' => true,
                ],
                'secretTap' => [
                    'requiredTaps' => 5,
                    'windowMs' => 2500,
                ],
            ],
            'api' => [
                'bootstrapUrl' => route('storefront.bootstrap', [], false),
                'ordersUrl' => route('orders.store', [], false),
            ],
        ];
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MediaFile;
use App\Models\StoreSetting;
use App\Services\DatabaseBootstrapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function index(): JsonResponse
    {
        $settings = StoreSetting::allMap();
        $settings['payment_qris_image_url'] = StoreSetting::resolveAssetUrl(
            $settings['payment_qris_image'] ?? '',
            'images/qris-snacker.jpg'
        );

        return response()->json([
            'ok' => true,
            'settings' => $settings,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand_name' => ['nullable', 'string', 'max:100'],
            'location_short' => ['nullable', 'string', 'max:150'],
            'location_full' => ['nullable', 'string', 'max:255'],
            'hours' => ['nullable', 'string', 'max:150'],
            'restaurant_whatsapp' => ['nullable', 'string', 'max:30'],
            'whatsapp_primary_display' => ['nullable', 'string', 'max:40'],
            'whatsapp_secondary' => ['nullable', 'string', 'max:30'],
            'whatsapp_secondary_display' => ['nullable', 'string', 'max:40'],
            'restaurant_lat' => ['nullable', 'numeric', 'between:-90,90'],
            'restaurant_lng' => ['nullable', 'numeric', 'between:-180,180'],
            'restaurant_maps_url' => ['nullable', 'url', 'max:500'],
            'delivery_base_km' => ['nullable', 'numeric', 'min:0', 'max:50'],
            'delivery_base_fee' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'delivery_extra_fee' => ['nullable', 'integer', 'min:0', 'max:500000'],
            'delivery_rounding_unit' => ['nullable', 'integer', 'min:100', 'max:10000'],
            'delivery_max_radius_km' => ['nullable', 'numeric', 'min:1', 'max:100'],
            'payment_qris_merchant' => ['nullable', 'string', 'max:100'],
            'payment_qris_nmid' => ['nullable', 'string', 'max:80'],
            'payment_dana_number' => ['nullable', 'string', 'max:40'],
            'payment_dana_name' => ['nullable', 'string', 'max:120'],
            'payment_seabank_number' => ['nullable', 'string', 'max:40'],
            'payment_seabank_name' => ['nullable', 'string', 'max:120'],
            'qris_file' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $pairs = [];
        foreach ($validated as $key => $value) {
            if ($key === 'qris_file' || $value === null) {
                continue;
            }
            $strVal = trim((string) $value);
            if ($key === 'restaurant_whatsapp' || $key === 'whatsapp_secondary') {
                $strVal = preg_replace('/[^0-9]/', '', $strVal) ?: '';
            }
            $pairs[$key] = $strVal;
        }

        if ($request->hasFile('qris_file')) {
            DatabaseBootstrapService::ensureInitialized();
            $previousQris = (string) (StoreSetting::allMap()['payment_qris_image'] ?? '');
            $media = MediaFile::storeUploadedFile($request->file('qris_file'), 'qris');
            MediaFile::deleteByStoredPath($previousQris);
            $pairs['payment_qris_image'] = 'media/' . $media->slug;
        }

        StoreSetting::setMany($pairs);

        $settings = StoreSetting::allMap();
        $settings['payment_qris_image_url'] = StoreSetting::resolveAssetUrl(
            $settings['payment_qris_image'] ?? '',
            'images/qris-snacker.jpg'
        );

        return response()->json([
            'ok' => true,
            'message' => 'Pengaturan resto, ongkir, dan pembayaran berhasil disimpan.',
            'settings' => $settings,
        ]);
    }
}

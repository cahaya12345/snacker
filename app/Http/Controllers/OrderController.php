<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_code' => ['nullable', 'string', 'max:40'],
            'order_type' => ['required', 'in:delivery,pickup'],
            'customer_name' => ['required', 'string', 'max:150'],
            'customer_address' => ['nullable', 'string', 'max:1000'],
            'customer_note' => ['nullable', 'string', 'max:500'],
            'customer_lat' => ['nullable', 'numeric', 'between:-90,90'],
            'customer_lng' => ['nullable', 'numeric', 'between:-180,180'],
            'customer_maps_url' => ['nullable', 'string', 'max:500'],
            'distance_km' => ['nullable', 'numeric', 'min:0', 'max:500'],
            'subtotal' => ['required', 'integer', 'min:0'],
            'delivery_fee' => ['required', 'integer', 'min:0'],
            'grand_total' => ['required', 'integer', 'min:0'],
            'payment_method' => ['required', 'string', 'max:50'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.name' => ['required', 'string', 'max:150'],
            'items.*.price' => ['required', 'integer', 'min:0'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.option' => ['nullable', 'string', 'max:100'],
            'items.*.note' => ['nullable', 'string', 'max:200'],
        ]);

        $orderCode = trim((string) ($validated['order_code'] ?? ''));
        if ($orderCode === '') {
            $orderCode = 'SNK-' . now('Asia/Jakarta')->format('ymd') . '-' . random_int(1000, 9999);
        }

        $order = Order::query()->firstOrCreate(
            ['order_code' => $orderCode],
            [
                'order_type' => $validated['order_type'],
                'customer_name' => trim($validated['customer_name']),
                'customer_address' => trim((string) ($validated['customer_address'] ?? '')),
                'customer_note' => trim((string) ($validated['customer_note'] ?? '')),
                'customer_lat' => $validated['customer_lat'] ?? null,
                'customer_lng' => $validated['customer_lng'] ?? null,
                'customer_maps_url' => trim((string) ($validated['customer_maps_url'] ?? '')),
                'distance_km' => $validated['distance_km'] ?? null,
                'subtotal' => (int) $validated['subtotal'],
                'delivery_fee' => (int) $validated['delivery_fee'],
                'grand_total' => (int) $validated['grand_total'],
                'payment_method' => trim($validated['payment_method']),
                'items' => $validated['items'],
                'status' => 'baru',
            ]
        );

        return response()->json([
            'ok' => true,
            'order_code' => $order->order_code,
        ], 201);
    }
}

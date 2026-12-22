<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\DatabaseBootstrapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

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
        if ($orderCode === '' || Order::query()->where('order_code', $orderCode)->exists()) {
            do {
                $orderCode = 'SNK-' . now('Asia/Jakarta')->format('ymd') . '-' . random_int(1000, 9999);
            } while (Order::query()->where('order_code', $orderCode)->exists());
        }

        $customerToken = bin2hex(random_bytes(24));

        $order = Order::query()->create([
            'order_code' => $orderCode,
            'customer_token' => $customerToken,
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
            'status' => Order::STATUS_BARU,
            'cancel_status' => Order::CANCEL_NONE,
        ]);

        return response()->json([
            'ok' => true,
            'order_code' => $order->order_code,
            'customer_token' => $customerToken,
            'order' => $order->toCustomerStatusArray(),
        ], 201);
    }

    public function status(Request $request, string $orderCode): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        $token = trim((string) ($request->header('X-Order-Token') ?: $request->query('token', '')));
        $order = Order::query()->where('order_code', trim($orderCode))->first();

        if (! $order || ! $order->verifyCustomerToken($token)) {
            return response()->json([
                'ok' => false,
                'message' => 'Pesanan tidak ditemukan atau token akses tidak valid.',
            ], 403);
        }

        return response()->json([
            'ok' => true,
            'order' => $order->toCustomerStatusArray(),
        ]);
    }

    public function requestCancel(Request $request, string $orderCode): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        $validated = $request->validate([
            'token' => ['nullable', 'string', 'max:128'],
            'reason' => ['required', 'string', 'min:5', 'max:250'],
        ], [
            'reason.required' => 'Mohon tuliskan alasan pengajuan pembatalan.',
            'reason.min' => 'Alasan pembatalan minimal 5 karakter agar jelas bagi pihak resto.',
            'reason.max' => 'Alasan pembatalan maksimal 250 karakter.',
        ]);

        $token = trim((string) ($request->header('X-Order-Token') ?: ($validated['token'] ?? '')));
        $reason = trim($validated['reason']);

        $result = DB::transaction(function () use ($orderCode, $token, $reason): array {
            /** @var Order|null $order */
            $order = Order::query()
                ->where('order_code', trim($orderCode))
                ->lockForUpdate()
                ->first();

            if (! $order || ! $order->verifyCustomerToken($token)) {
                return [
                    'status' => 403,
                    'payload' => [
                        'ok' => false,
                        'message' => 'Pesanan tidak ditemukan atau Anda tidak memiliki akses untuk pesanan ini.',
                    ],
                ];
            }

            if (! $order->canCustomerRequestCancel()) {
                return [
                    'status' => 422,
                    'payload' => [
                        'ok' => false,
                        'message' => $order->customerCancelBlockReason() ?? 'Pesanan tidak dapat dibatalkan.',
                        'order' => $order->toCustomerStatusArray(),
                    ],
                ];
            }

            $order->update([
                'cancel_status' => Order::CANCEL_PENDING,
                'cancel_reason' => $reason,
                'cancel_requested_at' => now(),
            ]);

            return [
                'status' => 200,
                'payload' => [
                    'ok' => true,
                    'message' => 'Pengajuan pembatalan berhasil dikirim. Menunggu persetujuan pihak resto.',
                    'order' => $order->fresh()->toCustomerStatusArray(),
                ],
            ];
        });

        return response()->json($result['payload'], $result['status']);
    }
}

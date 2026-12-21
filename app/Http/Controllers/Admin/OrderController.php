<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function index(): JsonResponse
    {
        $orders = Order::query()
            ->latest('id')
            ->limit(200)
            ->get()
            ->map(fn (Order $order) => $order->toAdminArray())
            ->values();

        return response()->json([
            'ok' => true,
            'orders' => $orders,
        ]);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:baru,diproses,selesai,dibatalkan'],
        ]);

        $order->update(['status' => $validated['status']]);

        return response()->json([
            'ok' => true,
            'message' => 'Status pesanan diperbarui.',
            'order' => $order->toAdminArray(),
        ]);
    }

    public function destroy(Order $order): JsonResponse
    {
        $order->delete();

        return response()->json([
            'ok' => true,
            'message' => 'Pesanan berhasil dihapus.',
        ]);
    }
}

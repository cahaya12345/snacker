<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\DatabaseBootstrapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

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
        DatabaseBootstrapService::ensureInitialized();

        $validated = $request->validate([
            'status' => ['required', 'in:baru,diproses,selesai,dibatalkan'],
        ]);

        $nextStatus = $validated['status'];

        $result = DB::transaction(function () use ($order, $nextStatus): array {
            /** @var Order $locked */
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->status === $nextStatus) {
                return [
                    'status' => 200,
                    'payload' => [
                        'ok' => true,
                        'message' => 'Status pesanan tidak berubah.',
                        'order' => $locked->toAdminArray(),
                    ],
                ];
            }

            if ($locked->isTerminal()) {
                return [
                    'status' => 422,
                    'payload' => [
                        'ok' => false,
                        'message' => 'Pesanan yang sudah selesai atau dibatalkan bersifat final dan tidak dapat diubah lagi.',
                        'order' => $locked->toAdminArray(),
                    ],
                ];
            }

            if ($locked->effectiveCancelStatus() === Order::CANCEL_PENDING) {
                if ($nextStatus === Order::STATUS_DIBATALKAN) {
                    $locked->update([
                        'status' => Order::STATUS_DIBATALKAN,
                        'cancel_status' => Order::CANCEL_APPROVED,
                        'cancel_decided_at' => now(),
                        'cancel_decision_note' => 'Pembatalan disetujui oleh resto.',
                    ]);

                    return [
                        'status' => 200,
                        'payload' => [
                            'ok' => true,
                            'message' => 'Pembatalan disetujui dan status pesanan diubah menjadi dibatalkan.',
                            'order' => $locked->fresh()->toAdminArray(),
                        ],
                    ];
                }

                return [
                    'status' => 422,
                    'payload' => [
                        'ok' => false,
                        'message' => 'Ada pengajuan pembatalan dari pembeli yang menunggu keputusan. Harap setujui atau tolak pengajuan pembatalan terlebih dahulu.',
                        'order' => $locked->toAdminArray(),
                    ],
                ];
            }

            $locked->update(['status' => $nextStatus]);

            return [
                'status' => 200,
                'payload' => [
                    'ok' => true,
                    'message' => 'Status pesanan diperbarui.',
                    'order' => $locked->fresh()->toAdminArray(),
                ],
            ];
        });

        return response()->json($result['payload'], $result['status']);
    }

    public function decideCancellation(Request $request, Order $order): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        $validated = $request->validate([
            'decision' => ['required', 'in:approve,reject'],
            'note' => ['nullable', 'string', 'max:250'],
            'mark_processing' => ['nullable', 'boolean'],
        ]);

        $decision = $validated['decision'];
        $note = trim((string) ($validated['note'] ?? ''));

        if ($decision === 'reject' && mb_strlen($note) < 3) {
            return response()->json([
                'ok' => false,
                'message' => 'Mohon isi alasan penolakan pembatalan (minimal 3 karakter) agar jelas bagi pembeli.',
            ], 422);
        }

        $markProcessing = $request->boolean('mark_processing');

        $result = DB::transaction(function () use ($order, $decision, $note, $markProcessing): array {
            /** @var Order $locked */
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->isTerminal()) {
                return [
                    'status' => 422,
                    'payload' => [
                        'ok' => false,
                        'message' => 'Pesanan ini sudah selesai atau dibatalkan.',
                        'order' => $locked->toAdminArray(),
                    ],
                ];
            }

            if ($locked->effectiveCancelStatus() !== Order::CANCEL_PENDING) {
                return [
                    'status' => 422,
                    'payload' => [
                        'ok' => false,
                        'message' => 'Tidak ada pengajuan pembatalan yang sedang menunggu keputusan pada pesanan ini.',
                        'order' => $locked->toAdminArray(),
                    ],
                ];
            }

            if ($decision === 'approve') {
                $locked->update([
                    'status' => Order::STATUS_DIBATALKAN,
                    'cancel_status' => Order::CANCEL_APPROVED,
                    'cancel_decided_at' => now(),
                    'cancel_decision_note' => $note !== '' ? $note : 'Pembatalan disetujui oleh pihak resto.',
                ]);

                return [
                    'status' => 200,
                    'payload' => [
                        'ok' => true,
                        'message' => 'Pengajuan pembatalan disetujui. Pesanan telah dibatalkan.',
                        'order' => $locked->fresh()->toAdminArray(),
                    ],
                ];
            }

            $updates = [
                'cancel_status' => Order::CANCEL_REJECTED,
                'cancel_decided_at' => now(),
                'cancel_decision_note' => $note,
            ];

            if ($markProcessing && $locked->status === Order::STATUS_BARU) {
                $updates['status'] = Order::STATUS_DIPROSES;
            }

            $locked->update($updates);

            return [
                'status' => 200,
                'payload' => [
                    'ok' => true,
                    'message' => $markProcessing
                        ? 'Pengajuan pembatalan ditolak dan pesanan langsung diproses.'
                        : 'Pengajuan pembatalan ditolak. Pembeli tidak dapat membatalkan pesanan ini lagi.',
                    'order' => $locked->fresh()->toAdminArray(),
                ],
            ];
        });

        return response()->json($result['payload'], $result['status']);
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

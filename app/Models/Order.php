<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    public const STATUS_BARU = 'baru';
    public const STATUS_DIPROSES = 'diproses';
    public const STATUS_SELESAI = 'selesai';
    public const STATUS_DIBATALKAN = 'dibatalkan';

    public const CANCEL_NONE = 'none';
    public const CANCEL_PENDING = 'pending';
    public const CANCEL_APPROVED = 'approved';
    public const CANCEL_REJECTED = 'rejected';

    protected $fillable = [
        'order_code',
        'customer_token',
        'order_type',
        'customer_name',
        'customer_address',
        'customer_note',
        'customer_lat',
        'customer_lng',
        'customer_maps_url',
        'distance_km',
        'subtotal',
        'delivery_fee',
        'grand_total',
        'payment_method',
        'items',
        'status',
        'cancel_status',
        'cancel_reason',
        'cancel_requested_at',
        'cancel_decided_at',
        'cancel_decision_note',
    ];

    protected $hidden = [
        'customer_token',
    ];

    protected function casts(): array
    {
        return [
            'items' => 'array',
            'customer_lat' => 'float',
            'customer_lng' => 'float',
            'distance_km' => 'float',
            'subtotal' => 'integer',
            'delivery_fee' => 'integer',
            'grand_total' => 'integer',
            'cancel_requested_at' => 'datetime',
            'cancel_decided_at' => 'datetime',
        ];
    }

    public function verifyCustomerToken(?string $token): bool
    {
        if (! is_string($token) || $token === '' || ! is_string($this->customer_token) || $this->customer_token === '') {
            return false;
        }

        return hash_equals($this->customer_token, $token);
    }

    public function effectiveCancelStatus(): string
    {
        $val = (string) ($this->cancel_status ?? self::CANCEL_NONE);

        return in_array($val, [self::CANCEL_NONE, self::CANCEL_PENDING, self::CANCEL_APPROVED, self::CANCEL_REJECTED], true)
            ? $val
            : self::CANCEL_NONE;
    }

    public function isTerminal(): bool
    {
        return in_array($this->status, [self::STATUS_SELESAI, self::STATUS_DIBATALKAN], true);
    }

    /**
     * Buyer may request cancellation ONLY while order is still `baru`
     * AND no cancellation has been requested/rejected yet.
     */
    public function canCustomerRequestCancel(): bool
    {
        return $this->status === self::STATUS_BARU
            && $this->effectiveCancelStatus() === self::CANCEL_NONE;
    }

    public function customerCancelBlockReason(): ?string
    {
        if ($this->status === self::STATUS_DIBATALKAN) {
            return 'Pesanan ini sudah dibatalkan.';
        }

        if ($this->status === self::STATUS_SELESAI) {
            return 'Pesanan sudah selesai sehingga tidak dapat dibatalkan.';
        }

        if ($this->status === self::STATUS_DIPROSES) {
            return 'Pesanan sudah dalam proses oleh resto sehingga tidak dapat dibatalkan.';
        }

        $cancelStatus = $this->effectiveCancelStatus();
        if ($cancelStatus === self::CANCEL_REJECTED) {
            return 'Pengajuan pembatalan ditolak oleh pihak resto sehingga pesanan tidak dapat dibatalkan lagi.';
        }

        if ($cancelStatus === self::CANCEL_PENDING) {
            return 'Pengajuan pembatalan Anda sedang menunggu konfirmasi dari pihak resto.';
        }

        if ($cancelStatus === self::CANCEL_APPROVED) {
            return 'Pembatalan pesanan telah disetujui.';
        }

        return null;
    }

    public function toCustomerStatusArray(): array
    {
        return [
            'order_code' => $this->order_code,
            'status' => $this->status,
            'cancel_status' => $this->effectiveCancelStatus(),
            'cancel_reason' => (string) ($this->cancel_reason ?? ''),
            'cancel_requested_at' => $this->cancel_requested_at
                ? $this->cancel_requested_at->timezone('Asia/Jakarta')->format('d M Y, H:i') . ' WIB'
                : '',
            'cancel_decided_at' => $this->cancel_decided_at
                ? $this->cancel_decided_at->timezone('Asia/Jakarta')->format('d M Y, H:i') . ' WIB'
                : '',
            'cancel_decision_note' => (string) ($this->cancel_decision_note ?? ''),
            'can_request_cancel' => $this->canCustomerRequestCancel(),
            'cancel_block_reason' => $this->customerCancelBlockReason(),
            'updated_at' => $this->updated_at
                ? $this->updated_at->timezone('Asia/Jakarta')->format('d M Y, H:i') . ' WIB'
                : '',
        ];
    }

    public function toAdminArray(): array
    {
        return [
            'id' => $this->id,
            'order_code' => $this->order_code,
            'order_type' => $this->order_type,
            'customer_name' => $this->customer_name,
            'customer_address' => (string) ($this->customer_address ?? ''),
            'customer_note' => (string) ($this->customer_note ?? ''),
            'customer_lat' => $this->customer_lat,
            'customer_lng' => $this->customer_lng,
            'customer_maps_url' => (string) ($this->customer_maps_url ?? ''),
            'distance_km' => $this->distance_km,
            'subtotal' => (int) $this->subtotal,
            'delivery_fee' => (int) $this->delivery_fee,
            'grand_total' => (int) $this->grand_total,
            'payment_method' => $this->payment_method,
            'items' => is_array($this->items) ? $this->items : [],
            'status' => $this->status,
            'cancel_status' => $this->effectiveCancelStatus(),
            'cancel_reason' => (string) ($this->cancel_reason ?? ''),
            'cancel_requested_at' => $this->cancel_requested_at
                ? $this->cancel_requested_at->timezone('Asia/Jakarta')->format('d M Y, H:i') . ' WIB'
                : '',
            'cancel_decided_at' => $this->cancel_decided_at
                ? $this->cancel_decided_at->timezone('Asia/Jakarta')->format('d M Y, H:i') . ' WIB'
                : '',
            'cancel_decision_note' => (string) ($this->cancel_decision_note ?? ''),
            'created_at' => $this->created_at?->timezone('Asia/Jakarta')->format('d M Y, H:i') . ' WIB',
        ];
    }
}

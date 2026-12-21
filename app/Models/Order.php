<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = [
        'order_code',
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
            'created_at' => $this->created_at?->timezone('Asia/Jakarta')->format('d M Y, H:i') . ' WIB',
        ];
    }
}

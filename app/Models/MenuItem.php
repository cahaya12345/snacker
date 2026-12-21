<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class MenuItem extends Model
{
    protected $fillable = [
        'code',
        'name',
        'category',
        'price',
        'badge',
        'description',
        'full_description',
        'image',
        'options_type',
        'is_best_seller',
        'is_available',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'is_best_seller' => 'boolean',
            'is_available' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('is_available', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('id');
    }

    /**
     * Resolve a safe public URL for the menu image with placeholder fallback.
     * Supports both seeded public assets (`images/...`) and uploaded Laravel Storage files (`storage/menus/...` or `menus/...`).
     */
    public function getImageUrlAttribute(): string
    {
        $path = trim((string) $this->image);
        $placeholder = asset(config('snacker.placeholder_image', 'images/menu-placeholder.svg'));

        if ($path === '') {
            return $placeholder;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        $normalized = ltrim($path, '/');

        // Database-backed persistent media upload (stored as `media/<slug>`)
        if (str_starts_with($normalized, 'media/')) {
            return asset($normalized);
        }

        // Uploaded via Laravel public storage disk (stored as `menus/xxx.jpg` or `storage/menus/xxx.jpg`)
        if (str_starts_with($normalized, 'storage/')) {
            $diskPath = substr($normalized, strlen('storage/'));
            if (Storage::disk('public')->exists($diskPath)) {
                return asset($normalized);
            }
            return $placeholder;
        }

        if (str_starts_with($normalized, 'menus/') || str_starts_with($normalized, 'qris/')) {
            if (Storage::disk('public')->exists($normalized)) {
                return asset('storage/' . $normalized);
            }
            return $placeholder;
        }

        // Seeded public/images/* asset
        if (is_file(public_path($normalized))) {
            return asset($normalized);
        }

        return $placeholder;
    }

    public function toStorefrontArray(): array
    {
        return [
            'id' => $this->code,
            'name' => $this->name,
            'category' => $this->category,
            'price' => (int) $this->price,
            'badge' => (string) ($this->badge ?? ''),
            'description' => (string) ($this->description ?? ''),
            'fullDescription' => (string) ($this->full_description ?: $this->description ?: ''),
            'image' => $this->image_url,
            'optionsType' => (string) ($this->options_type ?: 'none'),
            'isBestSeller' => (bool) $this->is_best_seller,
        ];
    }

    public function toAdminArray(): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'category' => $this->category,
            'price' => (int) $this->price,
            'badge' => (string) ($this->badge ?? ''),
            'description' => (string) ($this->description ?? ''),
            'full_description' => (string) ($this->full_description ?? ''),
            'image' => (string) ($this->image ?? ''),
            'image_url' => $this->image_url,
            'options_type' => (string) ($this->options_type ?: 'none'),
            'is_best_seller' => $this->is_best_seller ? 1 : 0,
            'is_available' => $this->is_available ? 1 : 0,
            'sort_order' => (int) $this->sort_order,
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}

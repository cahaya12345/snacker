<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MediaFile;
use App\Models\MenuItem;
use App\Services\DatabaseBootstrapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MenuItemController extends Controller
{
    public function index(): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        $items = MenuItem::query()
            ->ordered()
            ->get()
            ->map(fn (MenuItem $item) => $item->toAdminArray())
            ->values();

        return response()->json([
            'ok' => true,
            'items' => $items,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateMenuRequest($request);
        $imagePath = $this->resolveUploadedOrDefaultImage($request, $validated['category'], $validated['image'] ?? '');

        $sortOrder = (int) ($validated['sort_order'] ?? 0);
        if ($sortOrder <= 0) {
            $sortOrder = ((int) MenuItem::query()->max('sort_order')) + 1;
        }

        $prefix = match ($validated['category']) {
            'makanan' => 'mkn',
            'cemilan' => 'cml',
            default => 'mnm',
        };
        $code = $prefix . '-' . strtolower(Str::random(6));

        $item = MenuItem::query()->create([
            'code' => $code,
            'name' => trim($validated['name']),
            'category' => $validated['category'],
            'price' => (int) $validated['price'],
            'badge' => trim((string) ($validated['badge'] ?? '')),
            'description' => trim((string) ($validated['description'] ?? '')),
            'full_description' => trim((string) ($validated['full_description'] ?? ($validated['description'] ?? ''))),
            'image' => $imagePath,
            'options_type' => $validated['options_type'] ?? 'none',
            'is_best_seller' => $request->boolean('is_best_seller'),
            'is_available' => $request->has('is_available') ? $request->boolean('is_available') : true,
            'sort_order' => $sortOrder,
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'Menu baru berhasil ditambahkan.',
            'item' => $item->toAdminArray(),
        ], 201);
    }

    public function update(Request $request, MenuItem $menuItem): JsonResponse
    {
        $validated = $this->validateMenuRequest($request);
        $previousImage = (string) $menuItem->image;
        $imagePath = $this->resolveUploadedOrDefaultImage(
            $request,
            $validated['category'],
            $validated['image'] ?? $previousImage
        );

        // Clean up replaced uploaded image (database media or legacy storage file)
        if ($request->hasFile('image_file')) {
            MediaFile::deleteByStoredPath($previousImage);
            if (str_starts_with($previousImage, 'storage/menus/')) {
                $oldDiskPath = substr($previousImage, strlen('storage/'));
                if (Storage::disk('public')->exists($oldDiskPath)) {
                    Storage::disk('public')->delete($oldDiskPath);
                }
            }
        }

        $menuItem->update([
            'name' => trim($validated['name']),
            'category' => $validated['category'],
            'price' => (int) $validated['price'],
            'badge' => trim((string) ($validated['badge'] ?? '')),
            'description' => trim((string) ($validated['description'] ?? '')),
            'full_description' => trim((string) ($validated['full_description'] ?? ($validated['description'] ?? ''))),
            'image' => $imagePath,
            'options_type' => $validated['options_type'] ?? 'none',
            'is_best_seller' => $request->boolean('is_best_seller'),
            'is_available' => $request->has('is_available') ? $request->boolean('is_available') : true,
            'sort_order' => (int) ($validated['sort_order'] ?? $menuItem->sort_order),
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'Menu berhasil diperbarui.',
            'item' => $menuItem->fresh()->toAdminArray(),
        ]);
    }

    public function toggle(Request $request, MenuItem $menuItem): JsonResponse
    {
        $validated = $request->validate([
            'field' => ['required', 'in:is_available,is_best_seller'],
            'value' => ['required', 'boolean'],
        ]);

        $menuItem->{$validated['field']} = (bool) $validated['value'];
        $menuItem->save();

        return response()->json([
            'ok' => true,
            'message' => 'Status menu diperbarui.',
            'item' => $menuItem->toAdminArray(),
        ]);
    }

    public function destroy(MenuItem $menuItem): JsonResponse
    {
        $img = (string) $menuItem->image;
        MediaFile::deleteByStoredPath($img);
        if (str_starts_with($img, 'storage/menus/')) {
            $diskPath = substr($img, strlen('storage/'));
            if (Storage::disk('public')->exists($diskPath)) {
                Storage::disk('public')->delete($diskPath);
            }
        }

        $menuItem->delete();

        return response()->json([
            'ok' => true,
            'message' => 'Menu berhasil dihapus.',
        ]);
    }

    private function validateMenuRequest(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'in:makanan,cemilan,minuman'],
            'price' => ['required', 'integer', 'min:0', 'max:10000000'],
            'badge' => ['nullable', 'string', 'max:40'],
            'description' => ['nullable', 'string', 'max:600'],
            'full_description' => ['nullable', 'string', 'max:1200'],
            'options_type' => ['nullable', 'in:none,pedas,sambal,suhu,gula,suhu_botol'],
            'image' => ['nullable', 'string', 'max:255'],
            'image_file' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);
    }

    private function resolveUploadedOrDefaultImage(Request $request, string $category, string $fallbackPath): string
    {
        if ($request->hasFile('image_file')) {
            DatabaseBootstrapService::ensureInitialized();
            $media = MediaFile::storeUploadedFile($request->file('image_file'), 'menus');
            return 'media/' . $media->slug;
        }

        $trimmed = trim($fallbackPath);
        if ($trimmed !== '') {
            return $trimmed;
        }

        return match ($category) {
            'makanan' => 'images/ayam-bakar.jpg',
            'cemilan' => 'images/seblak.jpg',
            'minuman' => 'images/teh-poci.jpg',
            default => config('snacker.placeholder_image', 'images/menu-placeholder.svg'),
        };
    }
}

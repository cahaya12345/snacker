<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class MediaFile extends Model
{
    protected $fillable = [
        'slug',
        'disk_group',
        'mime_type',
        'size_bytes',
        'data_base64',
    ];

    protected function casts(): array
    {
        return [
            'size_bytes' => 'integer',
        ];
    }

    /**
     * Persist an uploaded image directly in the database so uploads survive
     * serverless restarts / ephemeral filesystems (such as Wasmer Edge).
     */
    public static function storeUploadedFile(UploadedFile $file, string $group = 'menus'): self
    {
        $raw = (string) file_get_contents($file->getRealPath());
        $mime = strtolower((string) ($file->getMimeType() ?: 'image/jpeg'));

        if (! in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            $mime = 'image/jpeg';
        }

        // Server-side safety resize if GD is available and image is still large
        if (strlen($raw) > 350 * 1024 && function_exists('imagecreatefromstring') && function_exists('imagejpeg')) {
            [$raw, $mime] = self::downscaleWithGd($raw, $mime, $group === 'qris' ? 1200 : 1000);
        }

        $ext = match ($mime) {
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => 'jpg',
        };

        $prefix = preg_replace('/[^a-z0-9_-]/', '', strtolower($group)) ?: 'media';
        $slug = $prefix . '-' . strtolower(Str::random(14)) . '.' . $ext;

        return static::query()->create([
            'slug' => $slug,
            'disk_group' => $prefix,
            'mime_type' => $mime,
            'size_bytes' => strlen($raw),
            'data_base64' => base64_encode($raw),
        ]);
    }

    /**
     * Delete a previously stored database image referenced as `media/<slug>`.
     */
    public static function deleteByStoredPath(?string $path): void
    {
        $normalized = ltrim(trim((string) $path), '/');
        if (! str_starts_with($normalized, 'media/')) {
            return;
        }

        $slug = substr($normalized, strlen('media/'));
        if ($slug !== '') {
            static::query()->where('slug', $slug)->delete();
        }
    }

    /**
     * @return array{0: string, 1: string}
     */
    private static function downscaleWithGd(string $raw, string $mime, int $maxWidth): array
    {
        $src = @imagecreatefromstring($raw);
        if (! $src) {
            return [$raw, $mime];
        }

        $w = imagesx($src);
        $h = imagesy($src);
        if ($w <= 0 || $h <= 0) {
            imagedestroy($src);
            return [$raw, $mime];
        }

        $targetW = $w > $maxWidth ? $maxWidth : $w;
        $targetH = $w > $maxWidth ? (int) round($h * ($maxWidth / $w)) : $h;

        $dst = imagecreatetruecolor($targetW, $targetH);
        $white = imagecolorallocate($dst, 255, 255, 255);
        imagefill($dst, 0, 0, $white);
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $targetW, $targetH, $w, $h);

        ob_start();
        imagejpeg($dst, null, 82);
        $encoded = (string) ob_get_clean();

        imagedestroy($src);
        imagedestroy($dst);

        if ($encoded !== '' && strlen($encoded) < strlen($raw)) {
            return [$encoded, 'image/jpeg'];
        }

        return [$raw, $mime];
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\MediaFile;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class MediaController extends Controller
{
    public function show(Request $request, string $slug): Response
    {
        $media = MediaFile::query()
            ->where('slug', $slug)
            ->firstOrFail();

        $etag = '"' . md5($media->slug . ':' . $media->size_bytes . ':' . $media->updated_at?->timestamp) . '"';

        if ($request->header('If-None-Match') === $etag) {
            return response('', 304, [
                'ETag' => $etag,
                'Cache-Control' => 'public, max-age=31536000, immutable',
            ]);
        }

        $binary = base64_decode($media->data_base64, true);
        if ($binary === false) {
            abort(404);
        }

        return response($binary, 200, [
            'Content-Type' => $media->mime_type ?: 'image/jpeg',
            'Content-Length' => (string) strlen($binary),
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'ETag' => $etag,
        ]);
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $user = $request->user();
        if (!$user || !$user->is_admin) {
            abort(403, 'Akses khusus admin SNACKER.');
        }

        $settings = StoreSetting::allMap();

        return view('admin.dashboard', [
            'admin' => $user,
            'qrisPreviewUrl' => StoreSetting::resolveAssetUrl($settings['payment_qris_image'] ?? '', 'images/qris-snacker.jpg'),
        ]);
    }
}

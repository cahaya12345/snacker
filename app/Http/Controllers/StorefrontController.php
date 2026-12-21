<?php

namespace App\Http\Controllers;

use App\Models\MenuItem;
use App\Models\StoreSetting;
use App\Services\DatabaseBootstrapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\View\View;

class StorefrontController extends Controller
{
    public function index(): View
    {
        DatabaseBootstrapService::ensureInitialized();

        $config = StoreSetting::resolvedFrontendConfig();
        $menuItems = MenuItem::query()
            ->available()
            ->ordered()
            ->get()
            ->map(fn (MenuItem $item) => $item->toStorefrontArray())
            ->values()
            ->all();

        $categories = [
            ['id' => 'semua', 'label' => 'Semua Menu'],
            ['id' => 'makanan', 'label' => 'Makanan'],
            ['id' => 'cemilan', 'label' => 'Cemilan'],
            ['id' => 'minuman', 'label' => 'Minuman'],
        ];

        return view('storefront.index', [
            'config' => $config,
            'menuItems' => $menuItems,
            'categories' => $categories,
            'isAdminAuthenticated' => Auth::check() && (bool) Auth::user()?->is_admin,
        ]);
    }

    public function bootstrap(): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        $config = StoreSetting::resolvedFrontendConfig();
        $menuItems = MenuItem::query()
            ->available()
            ->ordered()
            ->get()
            ->map(fn (MenuItem $item) => $item->toStorefrontArray())
            ->values()
            ->all();

        return response()->json([
            'ok' => true,
            'authenticated' => Auth::check() && (bool) Auth::user()?->is_admin,
            'config' => $config,
            'menu' => $menuItems,
        ]);
    }
}

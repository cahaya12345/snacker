<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\MenuItemController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\StorefrontController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public SNACKER Storefront & Ordering Routes
|--------------------------------------------------------------------------
*/
Route::get('/', [StorefrontController::class, 'index'])->name('storefront.index');
Route::get('/api/bootstrap', [StorefrontController::class, 'bootstrap'])->name('storefront.bootstrap');
Route::post('/api/orders', [OrderController::class, 'store'])->name('orders.store');
Route::get('/media/{slug}', [MediaController::class, 'show'])
    ->where('slug', '[A-Za-z0-9._-]+')
    ->name('media.show');

/*
|--------------------------------------------------------------------------
| Discreet Admin Authentication Routes
| (Triggered via Ctrl+Shift+A / Cmd+Shift+A or 5 rapid taps on logo/footer)
|--------------------------------------------------------------------------
*/
Route::prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/session', [AuthController::class, 'session'])->name('session');
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.submit');

    /*
    |--------------------------------------------------------------------------
    | Protected Admin Dashboard & Management Routes (Laravel Auth Middleware)
    |--------------------------------------------------------------------------
    */
    Route::middleware('auth')->group(function (): void {
        Route::get('/', fn () => redirect()->route('admin.dashboard'))->name('home');
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::post('/account', [AuthController::class, 'updateAccount'])->name('account.update');

        // Menu CRUD (Makanan, Cemilan, Minuman + Storage photo upload)
        Route::get('/menus', [MenuItemController::class, 'index'])->name('menus.index');
        Route::post('/menus', [MenuItemController::class, 'store'])->name('menus.store');
        Route::post('/menus/{menuItem}', [MenuItemController::class, 'update'])->name('menus.update');
        Route::patch('/menus/{menuItem}/toggle', [MenuItemController::class, 'toggle'])->name('menus.toggle');
        Route::delete('/menus/{menuItem}', [MenuItemController::class, 'destroy'])->name('menus.destroy');

        // Store, Shipping & Payment Settings
        Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
        Route::post('/settings', [SettingController::class, 'update'])->name('settings.update');

        // Incoming Orders
        Route::get('/orders', [AdminOrderController::class, 'index'])->name('orders.index');
        Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus'])->name('orders.status');
        Route::delete('/orders/{order}', [AdminOrderController::class, 'destroy'])->name('orders.destroy');
    });
});

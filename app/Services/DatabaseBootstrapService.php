<?php

namespace App\Services;

use App\Models\MenuItem;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\MenuItemSeeder;
use Database\Seeders\StoreSettingSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;

class DatabaseBootstrapService
{
    private static bool $checked = false;

    /**
     * Automatically run pending migrations and one-time initial seeders
     * on fresh serverless/cloud databases (e.g. newly provisioned Wasmer MySQL).
     * Never overwrites existing admin edits once `snacker_db_seeded` is set.
     */
    public static function ensureInitialized(): void
    {
        if (self::$checked) {
            return;
        }
        self::$checked = true;

        try {
            $missingCoreTables = ! Schema::hasTable('users')
                || ! Schema::hasTable('menu_items')
                || ! Schema::hasTable('store_settings')
                || ! Schema::hasTable('orders')
                || ! Schema::hasTable('media_files');

            if ($missingCoreTables) {
                Artisan::call('migrate', ['--force' => true]);
            }

            $alreadySeeded = StoreSetting::query()
                ->where('setting_key', 'snacker_db_seeded')
                ->exists();

            if (! $alreadySeeded) {
                if (User::query()->where('is_admin', true)->doesntExist()) {
                    Artisan::call('db:seed', ['--class' => AdminUserSeeder::class, '--force' => true]);
                }

                if (StoreSetting::query()->count() === 0) {
                    Artisan::call('db:seed', ['--class' => StoreSettingSeeder::class, '--force' => true]);
                }

                if (MenuItem::query()->count() === 0) {
                    Artisan::call('db:seed', ['--class' => MenuItemSeeder::class, '--force' => true]);
                }

                StoreSetting::query()->updateOrCreate(
                    ['setting_key' => 'snacker_db_seeded'],
                    ['setting_value' => '1']
                );
            }
        } catch (\Throwable $e) {
            // Allow retry on next request if database is still warming up
            self::$checked = false;
            report($e);
        }
    }
}

<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Seeds the initial SNACKER admin account if no admin user exists yet.
 *
 * Initial local credentials (override via .env SNACKER_ADMIN_* before seeding,
 * and change immediately via Admin Dashboard -> Akun Admin in production):
 *   Username : admin (or admin@snacker.local)
 *   Password : snacker2026
 */
class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        if (User::query()->where('is_admin', true)->exists()) {
            return;
        }

        User::query()->updateOrCreate(
            ['email' => (string) config('snacker.seed_admin.email', 'admin@snacker.local')],
            [
                'name' => (string) config('snacker.seed_admin.name', 'Admin SNACKER'),
                'username' => (string) config('snacker.seed_admin.username', 'admin'),
                'password' => (string) config('snacker.seed_admin.password', 'snacker2026'),
                'is_admin' => true,
            ]
        );
    }
}

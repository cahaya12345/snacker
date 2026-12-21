<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use Illuminate\Database\Seeder;

class MenuItemSeeder extends Seeder
{
    public function run(): void
    {
        $seedPath = database_path('data/seed-menu.json');
        if (!is_file($seedPath)) {
            return;
        }

        $items = json_decode((string) file_get_contents($seedPath), true);
        if (!is_array($items)) {
            return;
        }

        foreach ($items as $index => $item) {
            $code = (string) ($item['id'] ?? ('menu-' . ($index + 1)));

            MenuItem::query()->firstOrCreate(
                ['code' => $code],
                [
                    'name' => (string) ($item['name'] ?? ''),
                    'category' => (string) ($item['category'] ?? 'makanan'),
                    'price' => (int) ($item['price'] ?? 0),
                    'badge' => (string) ($item['badge'] ?? ''),
                    'description' => (string) ($item['description'] ?? ''),
                    'full_description' => (string) ($item['fullDescription'] ?? ($item['description'] ?? '')),
                    'image' => (string) ($item['image'] ?? 'images/ayam-bakar.jpg'),
                    'options_type' => (string) ($item['optionsType'] ?? 'none'),
                    'is_best_seller' => !empty($item['isBestSeller']),
                    'is_available' => true,
                    'sort_order' => $index + 1,
                ]
            );
        }
    }
}

<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SnackerMigrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_public_storefront_renders_cleanly_without_exposing_credentials(): void
    {
        $response = $this->get('/');

        $response->assertOk();
        $response->assertSee('MENU DIGITAL SNACKER');
        $response->assertSee('Pilihan lezat untuk', false);
        $response->assertSee('Kotabaru, Cikampek');
        $response->assertSee('Ayam Geprek + Nasi');
        $response->assertDontSee('snacker2026');
    }

    public function test_bootstrap_endpoint_returns_67_menus_and_config(): void
    {
        $response = $this->getJson('/api/bootstrap');

        $response->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('authenticated', false)
            ->assertJsonPath('config.restaurantWhatsApp', '6287741646989')
            ->assertJsonPath('config.RESTAURANT_LAT', -6.399987)
            ->assertJsonPath('config.RESTAURANT_LNG', 107.478203)
            ->assertJsonPath('config.paymentDetails.DANA.number', '087741646989')
            ->assertJsonPath('config.paymentDetails.SEABANK.number', '901100350636')
            ->assertJsonCount(67, 'menu');
    }

    public function test_public_order_submission_stores_order_in_database(): void
    {
        $payload = [
            'order_code' => 'SNK-261221-9001',
            'order_type' => 'delivery',
            'customer_name' => 'Budi Santoso',
            'customer_address' => 'Perum Kotabaru Blok B No. 12',
            'customer_note' => 'Sambal pisah',
            'customer_lat' => -6.405000,
            'customer_lng' => 107.470000,
            'customer_maps_url' => 'https://www.google.com/maps?q=-6.405000,107.470000',
            'distance_km' => 2.4,
            'subtotal' => 30000,
            'delivery_fee' => 7000,
            'grand_total' => 37000,
            'payment_method' => 'QRIS',
            'items' => [
                ['name' => 'Ayam Bakar + Nasi', 'price' => 15000, 'qty' => 2, 'option' => 'Sambal Pisah', 'note' => ''],
            ],
        ];

        $this->postJson('/api/orders', $payload)
            ->assertCreated()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('order_code', 'SNK-261221-9001');

        $this->assertDatabaseHas('orders', [
            'order_code' => 'SNK-261221-9001',
            'customer_name' => 'Budi Santoso',
            'delivery_fee' => 7000,
            'grand_total' => 37000,
        ]);
    }

    public function test_admin_routes_enforce_authentication(): void
    {
        $this->get('/admin/dashboard')->assertRedirect('/admin/login');
        $this->getJson('/admin/menus')->assertUnauthorized();
        $this->postJson('/admin/login', [
            'username' => 'admin',
            'password' => 'wrong-password',
        ])->assertUnauthorized();
    }

    public function test_admin_login_menu_crud_photo_upload_settings_and_logout(): void
    {
        Storage::fake('public');

        // Login with seeded admin
        $this->postJson('/admin/login', [
            'username' => 'admin',
            'password' => 'snacker2026',
        ])->assertOk()->assertJsonPath('ok', true);

        $this->getJson('/admin/session')
            ->assertOk()
            ->assertJsonPath('authenticated', true);

        $this->get('/admin/dashboard')->assertOk()->assertSee('SNACKER Admin');

        // Create menu with photo stored via Laravel Storage (storage/app/public/menus)
        $fakePhoto = UploadedFile::fake()->image('es-kopi.jpg', 400, 300);
        $createRes = $this->post('/admin/menus', [
            'name' => 'Es Kopi Susu Gula Aren',
            'category' => 'minuman',
            'price' => 14000,
            'badge' => 'Baru',
            'description' => 'Kopi susu dingin creamy dengan gula aren asli.',
            'options_type' => 'suhu',
            'is_available' => '1',
            'is_best_seller' => '0',
            'image_file' => $fakePhoto,
        ], ['Accept' => 'application/json']);

        $createRes->assertCreated()->assertJsonPath('ok', true);
        $itemId = $createRes->json('item.id');
        $storedPath = $createRes->json('item.image');
        $this->assertStringStartsWith('storage/menus/', $storedPath);
        Storage::disk('public')->assertExists(substr($storedPath, strlen('storage/')));

        // Toggle availability
        $this->patchJson("/admin/menus/{$itemId}/toggle", [
            'field' => 'is_available',
            'value' => false,
        ])->assertOk();
        $this->assertFalse(MenuItem::find($itemId)->is_available);

        // Update store settings
        $this->postJson('/admin/settings', [
            'delivery_base_fee' => 6000,
            'payment_dana_number' => '087741646989',
        ])->assertOk()->assertJsonPath('settings.delivery_base_fee', '6000');

        // Delete created menu item
        $this->deleteJson("/admin/menus/{$itemId}")->assertOk();
        $this->assertDatabaseMissing('menu_items', ['id' => $itemId]);

        // Logout
        $this->postJson('/admin/logout')->assertOk();
        $this->getJson('/admin/session')->assertJsonPath('authenticated', false);
    }
}

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table): void {
            $table->id();
            $table->string('order_code', 40)->unique();
            $table->string('order_type', 20)->default('delivery'); // delivery | pickup
            $table->string('customer_name', 150);
            $table->text('customer_address')->nullable();
            $table->text('customer_note')->nullable();
            $table->decimal('customer_lat', 10, 6)->nullable();
            $table->decimal('customer_lng', 10, 6)->nullable();
            $table->string('customer_maps_url', 500)->nullable();
            $table->decimal('distance_km', 8, 2)->nullable();
            $table->unsignedInteger('subtotal')->default(0);
            $table->unsignedInteger('delivery_fee')->default(0);
            $table->unsignedInteger('grand_total')->default(0);
            $table->string('payment_method', 50)->default('QRIS');
            $table->json('items');
            $table->string('status', 30)->default('baru')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};

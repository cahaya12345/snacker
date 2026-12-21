<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_items', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name', 150);
            $table->string('category', 30)->index(); // makanan | cemilan | minuman
            $table->unsignedInteger('price')->default(0);
            $table->string('badge', 40)->default('');
            $table->text('description')->nullable();
            $table->text('full_description')->nullable();
            $table->string('image', 255)->default('images/ayam-bakar.jpg');
            $table->string('options_type', 30)->default('none');
            $table->boolean('is_best_seller')->default(false);
            $table->boolean('is_available')->default(true)->index();
            $table->unsignedInteger('sort_order')->default(0)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_items');
    }
};

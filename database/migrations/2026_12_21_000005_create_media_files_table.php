<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_files', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 80)->unique();
            $table->string('disk_group', 30)->default('menus')->index();
            $table->string('mime_type', 60)->default('image/jpeg');
            $table->unsignedInteger('size_bytes')->default(0);
            $table->longText('data_base64');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media_files');
    }
};

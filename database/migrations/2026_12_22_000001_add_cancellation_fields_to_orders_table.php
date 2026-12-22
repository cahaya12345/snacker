<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            if (! Schema::hasColumn('orders', 'customer_token')) {
                $table->string('customer_token', 64)->nullable()->index()->after('order_code');
            }
            if (! Schema::hasColumn('orders', 'cancel_status')) {
                $table->string('cancel_status', 20)->default('none')->index()->after('status');
            }
            if (! Schema::hasColumn('orders', 'cancel_reason')) {
                $table->string('cancel_reason', 300)->nullable()->after('cancel_status');
            }
            if (! Schema::hasColumn('orders', 'cancel_requested_at')) {
                $table->timestamp('cancel_requested_at')->nullable()->after('cancel_reason');
            }
            if (! Schema::hasColumn('orders', 'cancel_decided_at')) {
                $table->timestamp('cancel_decided_at')->nullable()->after('cancel_requested_at');
            }
            if (! Schema::hasColumn('orders', 'cancel_decision_note')) {
                $table->string('cancel_decision_note', 300)->nullable()->after('cancel_decided_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $cols = array_values(array_filter([
                'customer_token',
                'cancel_status',
                'cancel_reason',
                'cancel_requested_at',
                'cancel_decided_at',
                'cancel_decision_note',
            ], fn (string $col) => Schema::hasColumn('orders', $col)));

            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('linkedin_posts', function (Blueprint $table) {
            $table->id();
            $table->string('topic')->nullable();
            $table->text('content');
            $table->string('status', 32)->default('draft'); // draft, scheduled, published, failed
            $table->timestamp('scheduled_for')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->string('linkedin_post_urn')->nullable();
            $table->text('error_message')->nullable();
            $table->boolean('is_ai_generated')->default(false);
            $table->timestamps();

            $table->index(['status', 'scheduled_for']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('linkedin_posts');
    }
};

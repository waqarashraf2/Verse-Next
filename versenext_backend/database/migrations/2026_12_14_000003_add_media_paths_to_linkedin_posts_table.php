<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('linkedin_posts', function (Blueprint $table) {
            $table->string('media_type', 16)->nullable()->after('image_path'); // image, multi_image, video
            $table->json('media_paths')->nullable()->after('media_type');
            $table->json('linkedin_media_urns')->nullable()->after('linkedin_image_urn');
        });
    }

    public function down(): void
    {
        Schema::table('linkedin_posts', function (Blueprint $table) {
            $table->dropColumn(['media_type', 'media_paths', 'linkedin_media_urns']);
        });
    }
};

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class LinkedInPost extends Model
{
    protected $table = 'linkedin_posts';

    protected $fillable = [
        'topic',
        'content',
        'image_path',
        'media_type',
        'media_paths',
        'status',
        'scheduled_for',
        'published_at',
        'linkedin_post_urn',
        'linkedin_image_urn',
        'linkedin_media_urns',
        'error_message',
        'is_ai_generated',
    ];

    protected $casts = [
        'scheduled_for' => 'datetime',
        'published_at' => 'datetime',
        'is_ai_generated' => 'boolean',
        'media_paths' => 'array',
        'linkedin_media_urns' => 'array',
    ];

    protected $appends = ['image_url', 'media_urls'];

    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image_path) {
            return null;
        }

        return Storage::disk('public')->url($this->image_path);
    }

    public function getMediaUrlsAttribute(): array
    {
        $paths = is_array($this->media_paths) && !empty($this->media_paths)
            ? $this->media_paths
            : ($this->image_path ? [$this->image_path] : []);

        return array_values(array_map(
            fn (string $path) => Storage::disk('public')->url($path),
            $paths
        ));
    }
}

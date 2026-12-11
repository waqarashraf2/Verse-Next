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
        'status',
        'scheduled_for',
        'published_at',
        'linkedin_post_urn',
        'linkedin_image_urn',
        'error_message',
        'is_ai_generated',
    ];

    protected $casts = [
        'scheduled_for' => 'datetime',
        'published_at' => 'datetime',
        'is_ai_generated' => 'boolean',
    ];

    protected $appends = ['image_url'];

    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image_path) {
            return null;
        }

        return Storage::disk('public')->url($this->image_path);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LinkedInPost extends Model
{
    protected $table = 'linkedin_posts';

    protected $fillable = [
        'topic',
        'content',
        'status',
        'scheduled_for',
        'published_at',
        'linkedin_post_urn',
        'error_message',
        'is_ai_generated',
    ];

    protected $casts = [
        'scheduled_for' => 'datetime',
        'published_at' => 'datetime',
        'is_ai_generated' => 'boolean',
    ];
}

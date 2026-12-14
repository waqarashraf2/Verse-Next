<?php

namespace App\Services;

use App\Models\LinkedInPost;
use App\Models\SiteSetting;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LinkedInAutomationService
{
    private const SETTING_GROUP = 'linkedin';
    private const SETTING_KEY = 'automation_config';

    public function getRawSettings(): array
    {
        $setting = SiteSetting::where('group', self::SETTING_GROUP)
            ->where('key', self::SETTING_KEY)
            ->first();

        $defaults = [
            'access_token' => '',
            'person_urn' => '',
            'profile_name' => '',
            'profile_email' => '',
            'auto_post_enabled' => false,
            'daily_post_time' => '09:00',
            'timezone' => 'Asia/Karachi',
            'tone' => 'Professional, insightful, and practical',
            'default_topics' => "AI Agents & Business Automation\nCustom Web & Mobile App Engineering\nTechnical SEO & Organic Growth\nSoftware Architecture & Scalability",
            'last_auto_posted_date' => null,
            'cron_secret' => '',
        ];

        $stored = is_array($setting?->value) ? $setting->value : [];
        $merged = array_merge($defaults, $stored);

        if (empty($merged['access_token']) && config('services.linkedin.access_token')) {
            $merged['access_token'] = (string) config('services.linkedin.access_token');
        }
        if (empty($merged['person_urn']) && config('services.linkedin.person_urn')) {
            $merged['person_urn'] = (string) config('services.linkedin.person_urn');
        }

        return $merged;
    }

    public function getPublicAdminSettings(): array
    {
        $raw = $this->getRawSettings();
        $token = (string) ($raw['access_token'] ?? '');
        $cronSecret = (string) ($raw['cron_secret'] ?: config('services.linkedin.cron_secret') ?: '');

        if ($cronSecret === '') {
            $cronSecret = Str::random(32);
            $this->saveSettings(['cron_secret' => $cronSecret]);
        }

        return [
            'has_token' => $token !== '',
            'masked_token' => $token !== '' ? str_repeat('•', 12) . substr($token, -6) : '',
            'person_urn' => $raw['person_urn'],
            'profile_name' => $raw['profile_name'],
            'profile_email' => $raw['profile_email'],
            'auto_post_enabled' => (bool) $raw['auto_post_enabled'],
            'daily_post_time' => $raw['daily_post_time'],
            'timezone' => $raw['timezone'],
            'tone' => $raw['tone'],
            'default_topics' => $raw['default_topics'],
            'last_auto_posted_date' => $raw['last_auto_posted_date'],
            'cron_secret' => $cronSecret,
        ];
    }

    public function saveSettings(array $updates): array
    {
        $current = $this->getRawSettings();
        $merged = array_merge($current, $updates);

        SiteSetting::updateOrCreate(
            ['group' => self::SETTING_GROUP, 'key' => self::SETTING_KEY],
            ['value' => $merged, 'is_public' => false]
        );

        return $merged;
    }

    public function verifyAndFetchProfile(?string $accessToken = null): array
    {
        $settings = $this->getRawSettings();
        $token = trim((string) ($accessToken ?: $settings['access_token']));

        if ($token === '') {
            return ['ok' => false, 'error' => 'No LinkedIn access token configured.'];
        }

        try {
            $response = Http::withToken($token)
                ->timeout(15)
                ->acceptJson()
                ->get('https://api.linkedin.com/v2/userinfo');

            if (!$response->successful()) {
                return [
                    'ok' => false,
                    'error' => 'LinkedIn API error (' . $response->status() . '): ' . ($response->json('message') ?? $response->body()),
                ];
            }

            $data = $response->json();
            $sub = $data['sub'] ?? null;

            if (!$sub) {
                return ['ok' => false, 'error' => 'LinkedIn userinfo response did not include a sub ID. Ensure openid and profile scopes are granted.'];
            }

            $personUrn = str_starts_with($sub, 'urn:li:person:') ? $sub : "urn:li:person:{$sub}";
            $name = $data['name'] ?? trim(($data['given_name'] ?? '') . ' ' . ($data['family_name'] ?? ''));

            $this->saveSettings([
                'access_token' => $token,
                'person_urn' => $personUrn,
                'profile_name' => $name,
                'profile_email' => $data['email'] ?? '',
            ]);

            return [
                'ok' => true,
                'person_urn' => $personUrn,
                'name' => $name,
                'email' => $data['email'] ?? '',
            ];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    public function generateAiPost(?string $topic = null, ?string $tone = null): array
    {
        $settings = $this->getRawSettings();
        $apiKey = config('services.gemini.key');

        if (!$apiKey) {
            return ['ok' => false, 'error' => 'GEMINI_API_KEY is not configured on the server.'];
        }

        $chosenTopic = trim((string) $topic);
        if ($chosenTopic === '') {
            $topics = array_values(array_filter(array_map('trim', preg_split('/[\r\n,]+/', (string) $settings['default_topics']))));
            $chosenTopic = !empty($topics)
                ? $topics[array_rand($topics)]
                : 'Building scalable web platforms and AI automation for modern businesses';
        }

        $chosenTone = trim((string) ($tone ?: $settings['tone']));

        $prompt = <<<PROMPT
Write a high-engaging LinkedIn post for Verse Next (a software engineering, AI agents, web & mobile development, and technical SEO agency).

Topic: {$chosenTopic}
Tone: {$chosenTone}

Rules:
- Start with a strong, curiosity-driven 1-2 line hook.
- Use short, scannable paragraphs with line breaks.
- Share 1-2 concrete, practical insights (no generic fluff).
- End with an engaging question or subtle call-to-action.
- Include 3 to 5 relevant hashtags at the bottom.
- Plain text ONLY (do NOT use Markdown syntax like **bold** or *italic* or # headings, because LinkedIn does not render Markdown).
- Keep total length under 1,600 characters.
- Return ONLY the final LinkedIn post text, with no intro or explanation.
PROMPT;

        $models = array_unique(array_filter([
            config('services.gemini.model', 'gemini-3.6-flash'),
            'gemini-3.5-flash-lite',
            'gemini-flash-lite-latest',
            'gemini-2.5-flash',
        ]));

        $lastError = 'Unknown Gemini error.';

        foreach ($models as $model) {
            try {
                $response = Http::timeout(25)
                    ->withOptions([
                        'curl' => [
                            CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
                        ],
                    ])
                    ->withHeaders([
                        'Content-Type' => 'application/json',
                        'x-goog-api-key' => $apiKey,
                    ])
                    ->acceptJson()
                    ->post(
                        "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent",
                        [
                            'contents' => [
                                [
                                    'role' => 'user',
                                    'parts' => [['text' => $prompt]],
                                ],
                            ],
                            'generationConfig' => [
                                'temperature' => 0.75,
                                'maxOutputTokens' => 700,
                            ],
                        ]
                    );

                if ($response->successful()) {
                    $text = trim((string) data_get($response->json(), 'candidates.0.content.parts.0.text', ''));
                    if ($text !== '') {
                        return [
                            'ok' => true,
                            'topic' => $chosenTopic,
                            'content' => $text,
                            'model' => $model,
                        ];
                    }
                    $lastError = "Empty response from {$model}.";
                } else {
                    $lastError = "Model {$model} returned HTTP {$response->status()}: " . ($response->json('error.message') ?? $response->body());
                    Log::warning('LinkedIn AI generation failed on model.', [
                        'model' => $model,
                        'status' => $response->status(),
                        'error' => $lastError,
                    ]);
                }
            } catch (\Throwable $e) {
                $lastError = "Model {$model} exception: " . $e->getMessage();
                Log::warning("LinkedIn AI generation failed on {$model}: " . $e->getMessage());
            }
        }

        return ['ok' => false, 'error' => 'Failed to generate post content: ' . Str::limit($lastError, 240)];
    }

    public function publishPost(LinkedInPost $post): array
    {
        $settings = $this->getRawSettings();
        $token = trim((string) ($settings['access_token'] ?? ''));
        $personUrn = trim((string) ($settings['person_urn'] ?? ''));

        if ($token === '' || $personUrn === '') {
            $msg = 'LinkedIn access token or Person URN is missing.';
            $post->update(['status' => 'failed', 'error_message' => $msg]);
            return ['ok' => false, 'error' => $msg, 'post' => $post->fresh()];
        }

        $configuredVersion = (string) config('services.linkedin.api_version', '');
        $versionsToTry = array_values(array_unique(array_filter([
            now()->subMonth()->format('Ym'),
            now()->subMonths(2)->format('Ym'),
            now()->format('Ym'),
            $configuredVersion,
        ])));

        try {
            $mediaPaths = is_array($post->media_paths) && !empty($post->media_paths)
                ? $post->media_paths
                : ($post->image_path ? [$post->image_path] : []);

            $mediaUrns = is_array($post->linkedin_media_urns) && !empty($post->linkedin_media_urns)
                ? $post->linkedin_media_urns
                : ($post->linkedin_image_urn ? [$post->linkedin_image_urn] : []);

            if (!empty($mediaPaths) && empty($mediaUrns)) {
                if ($post->media_type === 'video') {
                    $videoPath = $mediaPaths[0];
                    if (!Storage::disk('public')->exists($videoPath)) {
                        $msg = 'Attached video file was not found on the server.';
                        $post->update(['status' => 'failed', 'error_message' => $msg]);
                        return ['ok' => false, 'error' => $msg, 'post' => $post->fresh()];
                    }

                    $upload = $this->uploadVideo(
                        $token,
                        $personUrn,
                        Storage::disk('public')->path($videoPath),
                        $versionsToTry
                    );

                    if (!$upload['ok']) {
                        $post->update([
                            'status' => 'failed',
                            'error_message' => Str::limit($upload['error'], 1000),
                        ]);
                        return ['ok' => false, 'error' => $upload['error'], 'post' => $post->fresh()];
                    }

                    $mediaUrns = [$upload['video_urn']];
                } else {
                    foreach ($mediaPaths as $path) {
                        if (!Storage::disk('public')->exists($path)) {
                            $msg = 'Attached image file was not found on the server.';
                            $post->update(['status' => 'failed', 'error_message' => $msg]);
                            return ['ok' => false, 'error' => $msg, 'post' => $post->fresh()];
                        }

                        $upload = $this->uploadImage(
                            $token,
                            $personUrn,
                            Storage::disk('public')->path($path),
                            $versionsToTry
                        );

                        if (!$upload['ok']) {
                            $post->update([
                                'status' => 'failed',
                                'error_message' => Str::limit($upload['error'], 1000),
                            ]);
                            return ['ok' => false, 'error' => $upload['error'], 'post' => $post->fresh()];
                        }

                        $mediaUrns[] = $upload['image_urn'];
                    }
                }

                $post->update([
                    'linkedin_media_urns' => $mediaUrns,
                    'linkedin_image_urn' => $mediaUrns[0] ?? null,
                ]);
            }

            $postBody = [
                'author' => $personUrn,
                'commentary' => $post->content,
                'visibility' => 'PUBLIC',
                'distribution' => [
                    'feedDistribution' => 'MAIN_FEED',
                    'targetEntities' => [],
                    'thirdPartyDistributionChannels' => [],
                ],
                'lifecycleState' => 'PUBLISHED',
                'isReshareDisabledByAuthor' => false,
            ];

            if (count($mediaUrns) > 1) {
                $postBody['content'] = [
                    'multiImage' => [
                        'images' => array_map(fn (string $id) => ['id' => $id], $mediaUrns),
                    ],
                ];
            } elseif (count($mediaUrns) === 1) {
                if ($post->media_type === 'video') {
                    $postBody['content'] = [
                        'media' => [
                            'id' => $mediaUrns[0],
                            'title' => Str::limit($post->topic ?: 'Verse Next Video', 100),
                        ],
                    ];
                } else {
                    $postBody['content'] = [
                        'media' => [
                            'id' => $mediaUrns[0],
                        ],
                    ];
                }
            }

            $lastError = 'Unknown LinkedIn API error.';

            foreach ($versionsToTry as $apiVersion) {
                $response = Http::withToken($token)
                    ->timeout(20)
                    ->withHeaders([
                        'X-Restli-Protocol-Version' => '2.0.0',
                        'Linkedin-Version' => $apiVersion,
                    ])
                    ->acceptJson()
                    ->post('https://api.linkedin.com/rest/posts', $postBody);

                if ($response->successful()) {
                    $urn = $response->header('x-restli-id') ?: $response->header('X-RestLi-Id');
                    $post->update([
                        'status' => 'published',
                        'published_at' => now(),
                        'linkedin_post_urn' => $urn,
                        'error_message' => null,
                    ]);

                    return ['ok' => true, 'post' => $post->fresh()];
                }

                $lastError = 'LinkedIn API (' . $response->status() . '): ' . ($response->json('message') ?? $response->body());

                // Only retry other versions on 426 (version not active)
                if ($response->status() !== 426) {
                    break;
                }
            }

            $post->update([
                'status' => 'failed',
                'error_message' => Str::limit($lastError, 1000),
            ]);

            Log::warning('LinkedIn post publish failed', ['post_id' => $post->id, 'error' => $lastError]);

            return ['ok' => false, 'error' => $lastError, 'post' => $post->fresh()];
        } catch (\Throwable $e) {
            $post->update([
                'status' => 'failed',
                'error_message' => Str::limit($e->getMessage(), 1000),
            ]);

            return ['ok' => false, 'error' => $e->getMessage(), 'post' => $post->fresh()];
        }
    }

    public function runDueAutomation(): array
    {
        $summary = [
            'scheduled_processed' => 0,
            'daily_auto_posted' => false,
            'errors' => [],
        ];

        // 1. Publish any due manually-scheduled posts
        $duePosts = LinkedInPost::where('status', 'scheduled')
            ->whereNotNull('scheduled_for')
            ->where('scheduled_for', '<=', now())
            ->orderBy('scheduled_for')
            ->get();

        foreach ($duePosts as $post) {
            $result = $this->publishPost($post);
            $summary['scheduled_processed']++;
            if (!$result['ok']) {
                $summary['errors'][] = "Scheduled post #{$post->id}: " . $result['error'];
            }
        }

        // 2. Check daily AI auto-pilot
        $settings = $this->getRawSettings();
        if (!($settings['auto_post_enabled'] ?? false)) {
            return $summary;
        }

        $tz = $settings['timezone'] ?: 'Asia/Karachi';
        $nowInTz = Carbon::now($tz);
        $todayStr = $nowInTz->toDateString();

        if (($settings['last_auto_posted_date'] ?? null) === $todayStr) {
            return $summary;
        }

        $targetTime = $settings['daily_post_time'] ?: '09:00';
        if ($nowInTz->format('H:i') < $targetTime) {
            return $summary;
        }

        // Mark today as attempted before publishing to avoid duplicate runs on retry
        $this->saveSettings(['last_auto_posted_date' => $todayStr]);

        $generated = $this->generateAiPost();
        if (!$generated['ok']) {
            $summary['errors'][] = 'Daily AI generation failed: ' . $generated['error'];
            return $summary;
        }

        $post = LinkedInPost::create([
            'topic' => $generated['topic'],
            'content' => $generated['content'],
            'status' => 'draft',
            'is_ai_generated' => true,
        ]);

        $published = $this->publishPost($post);
        $summary['daily_auto_posted'] = $published['ok'];
        if (!$published['ok']) {
            $summary['errors'][] = 'Daily auto-post publish failed: ' . $published['error'];
        }

        return $summary;
    }

    private function uploadImage(string $token, string $personUrn, string $absolutePath, array $versionsToTry): array
    {
        $lastError = 'Unknown LinkedIn image upload error.';
        $uploadUrl = null;
        $imageUrn = null;

        foreach ($versionsToTry as $apiVersion) {
            $initResponse = Http::withToken($token)
                ->timeout(20)
                ->withHeaders([
                    'X-Restli-Protocol-Version' => '2.0.0',
                    'Linkedin-Version' => $apiVersion,
                ])
                ->acceptJson()
                ->post('https://api.linkedin.com/rest/images?action=initializeUpload', [
                    'initializeUploadRequest' => [
                        'owner' => $personUrn,
                    ],
                ]);

            if ($initResponse->successful()) {
                $uploadUrl = data_get($initResponse->json(), 'value.uploadUrl');
                $imageUrn = data_get($initResponse->json(), 'value.image');
                break;
            }

            $lastError = 'LinkedIn Image Init (' . $initResponse->status() . '): ' . ($initResponse->json('message') ?? $initResponse->body());
            if ($initResponse->status() !== 426) {
                return ['ok' => false, 'error' => $lastError];
            }
        }

        if (!$uploadUrl || !$imageUrn) {
            return ['ok' => false, 'error' => $lastError];
        }

        $binary = @file_get_contents($absolutePath);
        if ($binary === false) {
            return ['ok' => false, 'error' => 'Could not read image file for LinkedIn upload.'];
        }

        $mimeType = mime_content_type($absolutePath) ?: 'image/png';

        $putResponse = Http::withToken($token)
            ->timeout(45)
            ->withBody($binary, $mimeType)
            ->put($uploadUrl);

        if (!$putResponse->successful()) {
            return [
                'ok' => false,
                'error' => 'LinkedIn Image Binary Upload (' . $putResponse->status() . '): ' . $putResponse->body(),
            ];
        }

        return [
            'ok' => true,
            'image_urn' => $imageUrn,
        ];
    }

    private function uploadVideo(string $token, string $personUrn, string $absolutePath, array $versionsToTry): array
    {
        $fileSize = @filesize($absolutePath);
        if (!$fileSize) {
            return ['ok' => false, 'error' => 'Could not determine video file size.'];
        }

        $lastError = 'Unknown LinkedIn video upload error.';
        $videoUrn = null;
        $uploadInstructions = [];
        $workingVersion = $versionsToTry[0] ?? '202611';

        foreach ($versionsToTry as $apiVersion) {
            $initResponse = Http::withToken($token)
                ->timeout(20)
                ->withHeaders([
                    'X-Restli-Protocol-Version' => '2.0.0',
                    'Linkedin-Version' => $apiVersion,
                ])
                ->acceptJson()
                ->post('https://api.linkedin.com/rest/videos?action=initializeUpload', [
                    'initializeUploadRequest' => [
                        'owner' => $personUrn,
                        'fileSizeBytes' => $fileSize,
                        'uploadCaptions' => false,
                        'uploadThumbnail' => false,
                    ],
                ]);

            if ($initResponse->successful()) {
                $videoUrn = data_get($initResponse->json(), 'value.video');
                $uploadInstructions = data_get($initResponse->json(), 'value.uploadInstructions', []);
                $workingVersion = $apiVersion;
                break;
            }

            $lastError = 'LinkedIn Video Init (' . $initResponse->status() . '): ' . ($initResponse->json('message') ?? $initResponse->body());
            if ($initResponse->status() !== 426) {
                return ['ok' => false, 'error' => $lastError];
            }
        }

        if (!$videoUrn || empty($uploadInstructions)) {
            return ['ok' => false, 'error' => $lastError];
        }

        $handle = @fopen($absolutePath, 'rb');
        if (!$handle) {
            return ['ok' => false, 'error' => 'Could not open video file for upload.'];
        }

        $uploadedPartIds = [];
        try {
            foreach ($uploadInstructions as $instruction) {
                $firstByte = (int) ($instruction['firstByte'] ?? 0);
                $lastByte = (int) ($instruction['lastByte'] ?? ($fileSize - 1));
                $uploadUrl = (string) ($instruction['uploadUrl'] ?? '');
                $length = max(1, $lastByte - $firstByte + 1);

                fseek($handle, $firstByte);
                $chunk = fread($handle, $length);

                $putResponse = Http::withToken($token)
                    ->timeout(120)
                    ->withBody($chunk, 'application/octet-stream')
                    ->put($uploadUrl);

                if (!$putResponse->successful()) {
                    return [
                        'ok' => false,
                        'error' => 'LinkedIn Video Chunk Upload (' . $putResponse->status() . '): ' . $putResponse->body(),
                    ];
                }

                $etag = trim((string) ($putResponse->header('ETag') ?: $putResponse->header('etag') ?: ''), '"');
                if ($etag !== '') {
                    $uploadedPartIds[] = $etag;
                }
            }
        } finally {
            fclose($handle);
        }

        $finalizeResponse = Http::withToken($token)
            ->timeout(20)
            ->withHeaders([
                'X-Restli-Protocol-Version' => '2.0.0',
                'Linkedin-Version' => $workingVersion,
            ])
            ->acceptJson()
            ->post('https://api.linkedin.com/rest/videos?action=finalizeUpload', [
                'finalizeUploadRequest' => [
                    'video' => $videoUrn,
                    'uploadToken' => '',
                    'uploadedPartIds' => $uploadedPartIds,
                ],
            ]);

        if (!$finalizeResponse->successful()) {
            return [
                'ok' => false,
                'error' => 'LinkedIn Video Finalize (' . $finalizeResponse->status() . '): ' . ($finalizeResponse->json('message') ?? $finalizeResponse->body()),
            ];
        }

        return [
            'ok' => true,
            'video_urn' => $videoUrn,
        ];
    }
}

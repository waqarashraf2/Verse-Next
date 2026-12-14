<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\LinkedInPost;
use App\Services\LinkedInAutomationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AdminLinkedInController extends Controller
{
    public function __construct(private readonly LinkedInAutomationService $linkedIn)
    {
    }

    public function index()
    {
        return response()->json([
            'status' => true,
            'data' => [
                'settings' => $this->linkedIn->getPublicAdminSettings(),
                'posts' => LinkedInPost::latest()->limit(50)->get(),
            ],
        ]);
    }

    public function saveSettings(Request $request)
    {
        $validated = $request->validate([
            'access_token' => ['nullable', 'string', 'max:4096'],
            'person_urn' => ['nullable', 'string', 'max:255'],
            'auto_post_enabled' => ['required', 'boolean'],
            'daily_post_time' => ['required', 'regex:/^\d{2}:\d{2}$/'],
            'timezone' => ['required', 'string', 'max:64'],
            'tone' => ['nullable', 'string', 'max:255'],
            'default_topics' => ['nullable', 'string', 'max:4000'],
        ]);

        $updates = [
            'auto_post_enabled' => (bool) $validated['auto_post_enabled'],
            'daily_post_time' => $validated['daily_post_time'],
            'timezone' => $validated['timezone'],
            'tone' => $validated['tone'] ?? '',
            'default_topics' => $validated['default_topics'] ?? '',
        ];

        if (!empty($validated['person_urn'])) {
            $updates['person_urn'] = trim($validated['person_urn']);
        }

        $newToken = trim((string) ($validated['access_token'] ?? ''));
        if ($newToken !== '') {
            $updates['access_token'] = $newToken;
        }

        $this->linkedIn->saveSettings($updates);

        $verification = null;
        if ($newToken !== '') {
            $verification = $this->linkedIn->verifyAndFetchProfile($newToken);
            if (!$verification['ok']) {
                return response()->json([
                    'status' => false,
                    'message' => 'Settings saved, but LinkedIn token verification failed: ' . $verification['error'],
                    'data' => ['settings' => $this->linkedIn->getPublicAdminSettings()],
                ], 422);
            }
        }

        return response()->json([
            'status' => true,
            'message' => $verification
                ? 'Settings saved & connected as ' . ($verification['name'] ?: $verification['person_urn'])
                : 'LinkedIn automation settings saved.',
            'data' => [
                'settings' => $this->linkedIn->getPublicAdminSettings(),
            ],
        ]);
    }

    public function testConnection()
    {
        $result = $this->linkedIn->verifyAndFetchProfile();

        if (!$result['ok']) {
            return response()->json([
                'status' => false,
                'message' => $result['error'],
            ], 422);
        }

        return response()->json([
            'status' => true,
            'message' => 'Connected to LinkedIn as ' . ($result['name'] ?: $result['person_urn']),
            'data' => [
                'settings' => $this->linkedIn->getPublicAdminSettings(),
            ],
        ]);
    }

    public function generateAi(Request $request)
    {
        $validated = $request->validate([
            'topic' => ['nullable', 'string', 'max:500'],
            'tone' => ['nullable', 'string', 'max:255'],
        ]);

        $result = $this->linkedIn->generateAiPost(
            $validated['topic'] ?? null,
            $validated['tone'] ?? null
        );

        if (!$result['ok']) {
            return response()->json([
                'status' => false,
                'message' => $result['error'],
            ], 422);
        }

        return response()->json([
            'status' => true,
            'data' => $result,
        ]);
    }

    public function storePost(Request $request)
    {
        $validated = $request->validate([
            'topic' => ['nullable', 'string', 'max:500'],
            'content' => ['required', 'string', 'max:3000'],
            'action' => ['required', 'in:draft,schedule,publish_now'],
            'scheduled_for' => ['nullable', 'date'],
            'timezone' => ['nullable', 'string', 'max:64'],
            'is_ai_generated' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:10240'],
            'media' => ['nullable', 'array', 'max:9'],
            'media.*' => ['file', 'mimes:jpg,jpeg,png,webp,gif,mp4,mov,webm', 'max:51200'],
        ]);

        $scheduledForUtc = null;
        if ($validated['action'] === 'schedule') {
            if (empty($validated['scheduled_for'])) {
                return response()->json([
                    'status' => false,
                    'message' => 'Please select a date and time to schedule this post.',
                ], 422);
            }
            $tz = $validated['timezone'] ?: ($this->linkedIn->getRawSettings()['timezone'] ?? 'UTC');
            $scheduledForUtc = Carbon::parse($validated['scheduled_for'], $tz)->utc();
        }

        $files = $request->file('media', []);
        if (!is_array($files)) {
            $files = $files ? [$files] : [];
        }
        if ($request->hasFile('image')) {
            $files[] = $request->file('image');
        }

        $videoCount = 0;
        $imageCount = 0;
        foreach ($files as $file) {
            $mime = (string) $file->getMimeType();
            if (str_starts_with($mime, 'video/')) {
                $videoCount++;
            } else {
                $imageCount++;
            }
        }

        if ($videoCount > 0 && $imageCount > 0) {
            return response()->json([
                'status' => false,
                'message' => 'LinkedIn does not allow mixing video and images in the same post. Upload either 1 video or up to 9 images.',
            ], 422);
        }

        if ($videoCount > 1) {
            return response()->json([
                'status' => false,
                'message' => 'LinkedIn allows only 1 video per post.',
            ], 422);
        }

        $mediaPaths = [];
        foreach ($files as $file) {
            $mediaPaths[] = $file->store('linkedin-posts', 'public');
        }

        $mediaType = null;
        if ($videoCount === 1) {
            $mediaType = 'video';
        } elseif ($imageCount > 1) {
            $mediaType = 'multi_image';
        } elseif ($imageCount === 1) {
            $mediaType = 'image';
        }

        $post = LinkedInPost::create([
            'topic' => $validated['topic'] ?? null,
            'content' => $validated['content'],
            'image_path' => $mediaType !== 'video' ? ($mediaPaths[0] ?? null) : null,
            'media_type' => $mediaType,
            'media_paths' => !empty($mediaPaths) ? $mediaPaths : null,
            'status' => $validated['action'] === 'schedule' ? 'scheduled' : 'draft',
            'scheduled_for' => $scheduledForUtc,
            'is_ai_generated' => filter_var($validated['is_ai_generated'] ?? false, FILTER_VALIDATE_BOOLEAN),
        ]);

        if ($validated['action'] === 'publish_now') {
            $result = $this->linkedIn->publishPost($post);
            if (!$result['ok']) {
                return response()->json([
                    'status' => false,
                    'message' => $result['error'],
                    'data' => $result['post'],
                ], 422);
            }

            return response()->json([
                'status' => true,
                'message' => 'Published to LinkedIn!',
                'data' => $result['post'],
            ], 201);
        }

        return response()->json([
            'status' => true,
            'message' => $validated['action'] === 'schedule' ? 'Post scheduled!' : 'Saved as draft.',
            'data' => $post,
        ], 201);
    }

    public function publishPost(LinkedInPost $post)
    {
        $result = $this->linkedIn->publishPost($post);

        if (!$result['ok']) {
            return response()->json([
                'status' => false,
                'message' => $result['error'],
                'data' => $result['post'],
            ], 422);
        }

        return response()->json([
            'status' => true,
            'message' => 'Published to LinkedIn!',
            'data' => $result['post'],
        ]);
    }

    public function destroyPost(LinkedInPost $post)
    {
        $paths = is_array($post->media_paths) ? $post->media_paths : [];
        if ($post->image_path) {
            $paths[] = $post->image_path;
        }

        foreach (array_unique($paths) as $path) {
            if ($path && Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }
        }

        $post->delete();

        return response()->json([
            'status' => true,
            'message' => 'Post deleted.',
        ]);
    }

    public function runCron(Request $request)
    {
        $raw = $this->linkedIn->getRawSettings();
        $expected = (string) ($raw['cron_secret'] ?: config('services.linkedin.cron_secret') ?: '');
        $provided = (string) ($request->query('secret') ?: $request->header('X-Cron-Secret', ''));

        if ($expected === '' || $provided === '' || !hash_equals($expected, $provided)) {
            return response()->json(['status' => false, 'message' => 'Unauthorized cron secret.'], 403);
        }

        $summary = $this->linkedIn->runDueAutomation();

        return response()->json([
            'status' => true,
            'data' => $summary,
        ]);
    }

    public function oauthUrl()
    {
        $clientId = config('services.linkedin.client_id');
        $redirectUri = config('services.linkedin.redirect_uri') ?: url('/api/linkedin/oauth/callback');

        if (!$clientId) {
            return response()->json([
                'status' => false,
                'message' => 'LINKEDIN_CLIENT_ID is not set in backend .env.',
            ], 422);
        }

        $state = Str::random(40);
        Cache::put("linkedin_oauth_state_{$state}", true, now()->addMinutes(15));

        $query = http_build_query([
            'response_type' => 'code',
            'client_id' => $clientId,
            'redirect_uri' => $redirectUri,
            'state' => $state,
            'scope' => 'openid profile email w_member_social',
        ]);

        return response()->json([
            'status' => true,
            'data' => [
                'url' => 'https://www.linkedin.com/oauth/v2/authorization?' . $query,
                'redirect_uri' => $redirectUri,
            ],
        ]);
    }

    public function oauthCallback(Request $request)
    {
        $frontendAdmin = rtrim((string) env('FRONTEND_URL', 'https://versenext.com'), '/') . '/admin';

        if ($request->filled('error')) {
            return redirect()->away($frontendAdmin . '?linkedin_error=' . urlencode((string) $request->query('error_description', $request->query('error'))));
        }

        $state = (string) $request->query('state', '');
        $code = (string) $request->query('code', '');

        if ($state === '' || !Cache::pull("linkedin_oauth_state_{$state}") || $code === '') {
            return redirect()->away($frontendAdmin . '?linkedin_error=' . urlencode('Invalid or expired OAuth state. Please try connecting again.'));
        }

        $clientId = config('services.linkedin.client_id');
        $clientSecret = config('services.linkedin.client_secret');
        $redirectUri = config('services.linkedin.redirect_uri') ?: url('/api/linkedin/oauth/callback');

        if (!$clientId || !$clientSecret) {
            return redirect()->away($frontendAdmin . '?linkedin_error=' . urlencode('LINKEDIN_CLIENT_ID or LINKEDIN_CLIENT_SECRET is missing on the server.'));
        }

        $tokenResponse = Http::asForm()
            ->timeout(20)
            ->post('https://www.linkedin.com/oauth/v2/accessToken', [
                'grant_type' => 'authorization_code',
                'code' => $code,
                'redirect_uri' => $redirectUri,
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
            ]);

        if (!$tokenResponse->successful() || !$tokenResponse->json('access_token')) {
            $err = $tokenResponse->json('error_description') ?? $tokenResponse->body();
            return redirect()->away($frontendAdmin . '?linkedin_error=' . urlencode('Token exchange failed: ' . $err));
        }

        $verified = $this->linkedIn->verifyAndFetchProfile((string) $tokenResponse->json('access_token'));
        if (!$verified['ok']) {
            return redirect()->away($frontendAdmin . '?linkedin_error=' . urlencode($verified['error']));
        }

        return redirect()->away($frontendAdmin . '?linkedin=connected');
    }
}

<?php

use App\Http\Controllers\Api\Admin\AdminInquiryController;
use App\Http\Controllers\Api\Admin\AdminLinkedInController;
use App\Http\Controllers\Api\Admin\AdminPlatformController;
use App\Http\Controllers\Api\ArticleController;
use App\Http\Controllers\Api\ChatbotController;
use App\Http\Controllers\Api\ConsultationController;
use App\Http\Controllers\Api\KnowledgeBaseController;
use App\Http\Controllers\Api\LeadController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ProjectInquiryController;
use App\Http\Controllers\Api\Admin\AdminAuthController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\VoiceAgentController;



Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/me', [AuthController::class, 'me'])->middleware('auth:sanctum');

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'service' => 'Verse Next API',
    ]);
});

Route::get('/seed-admin', function () {
    try {
        // Run migrations with force
        \Illuminate\Support\Facades\Artisan::call('migrate', ['--force' => true]);
        
        // Run database seeders with force
        \Illuminate\Support\Facades\Artisan::call('db:seed', ['--force' => true]);
        
        $output = \Illuminate\Support\Facades\Artisan::output();
        
        return response()->json([
            'status' => 'success',
            'message' => 'Migrations and seeders executed successfully!',
            'output' => $output
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'status' => 'error',
            'message' => $e->getMessage()
        ], 500);
    }
});



Route::middleware(['throttle:20,1'])->group(function () {
    Route::post('/project-inquiry', [ProjectInquiryController::class, 'store']);
    Route::post('/leads', [LeadController::class, 'store']);
    Route::post('/consultations', [ConsultationController::class, 'store']);
    Route::post('/chatbot/respond', [ChatbotController::class, 'respond']);
    Route::post('/voice-agent/start', [VoiceAgentController::class, 'start']);
    Route::post('/voice-agent/respond', [VoiceAgentController::class, 'respond']);
});

Route::get('/knowledge-base', [KnowledgeBaseController::class, 'index']);
Route::get('/site-settings', [KnowledgeBaseController::class, 'settings']);
Route::get('/articles', [ArticleController::class, 'index']);
Route::get('/articles/{slug}', [ArticleController::class, 'show']);


// Admin login route (no auth middleware)
Route::post('/admin/login', [AdminAuthController::class, 'login']);


Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
    Route::get('/inquiries', [AdminInquiryController::class, 'index']);
    Route::get('/inquiries/{id}', [AdminInquiryController::class, 'show']);
    Route::patch('/inquiries/{id}/status', [AdminInquiryController::class, 'updateStatus']);
    Route::post('/inquiries/{id}/message', [AdminInquiryController::class, 'sendMessage']);

    Route::get('/dashboard', [AdminPlatformController::class, 'dashboard']);
    Route::get('/chat/presence', [AdminPlatformController::class, 'chatPresence']);
    Route::patch('/chat/presence', [AdminPlatformController::class, 'updateChatPresence']);
    Route::get('/leads', [AdminPlatformController::class, 'leads']);
    Route::patch('/leads/{lead}', [AdminPlatformController::class, 'updateLead']);
    Route::get('/consultations', [AdminPlatformController::class, 'consultations']);
    Route::patch('/consultations/{consultation}', [AdminPlatformController::class, 'updateConsultation']);

    Route::get('/articles', [AdminPlatformController::class, 'articles']);
    Route::post('/articles', [AdminPlatformController::class, 'storeArticle']);
    Route::patch('/articles/{article}', [AdminPlatformController::class, 'updateArticle']);
    Route::delete('/articles/{article}', [AdminPlatformController::class, 'destroyArticle']);

    Route::get('/knowledge-base', [AdminPlatformController::class, 'knowledge']);
    Route::post('/knowledge-base', [AdminPlatformController::class, 'storeKnowledge']);
    Route::patch('/knowledge-base/{entry}', [AdminPlatformController::class, 'updateKnowledge']);
    Route::delete('/knowledge-base/{entry}', [AdminPlatformController::class, 'destroyKnowledge']);
    Route::get('/chatbot-training', [AdminPlatformController::class, 'chatbotTraining']);

    Route::get('/site-settings', [AdminPlatformController::class, 'settings']);
    Route::post('/site-settings', [AdminPlatformController::class, 'upsertSetting']);

    Route::get('/linkedin', [AdminLinkedInController::class, 'index']);
    Route::get('/linkedin/oauth-url', [AdminLinkedInController::class, 'oauthUrl']);
    Route::post('/linkedin/settings', [AdminLinkedInController::class, 'saveSettings']);
    Route::post('/linkedin/test-connection', [AdminLinkedInController::class, 'testConnection']);
    Route::post('/linkedin/generate', [AdminLinkedInController::class, 'generateAi']);
    Route::post('/linkedin/posts', [AdminLinkedInController::class, 'storePost']);
    Route::post('/linkedin/posts/{post}/publish', [AdminLinkedInController::class, 'publishPost']);
    Route::delete('/linkedin/posts/{post}', [AdminLinkedInController::class, 'destroyPost']);
});

Route::get('/linkedin/oauth/callback', [AdminLinkedInController::class, 'oauthCallback']);
Route::get('/cron/linkedin', [AdminLinkedInController::class, 'runCron']);

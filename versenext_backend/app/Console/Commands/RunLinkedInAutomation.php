<?php

namespace App\Console\Commands;

use App\Services\LinkedInAutomationService;
use Illuminate\Console\Command;

class RunLinkedInAutomation extends Command
{
    protected $signature = 'linkedin:run';

    protected $description = 'Publish scheduled LinkedIn posts and run daily AI auto-posting if due';

    public function handle(LinkedInAutomationService $service): int
    {
        $summary = $service->runDueAutomation();

        $this->info(sprintf(
            'LinkedIn automation complete. Scheduled processed: %d, Daily auto-posted: %s',
            $summary['scheduled_processed'],
            $summary['daily_auto_posted'] ? 'yes' : 'no'
        ));

        foreach ($summary['errors'] as $error) {
            $this->error($error);
        }

        return empty($summary['errors']) ? self::SUCCESS : self::FAILURE;
    }
}

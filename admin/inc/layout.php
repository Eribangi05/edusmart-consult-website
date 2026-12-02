<?php
if (!defined('EDU_CMS')) { exit; }

const STATUS_LABELS = [
    'new' => 'New', 'under_review' => 'Under review', 'contacted' => 'Contacted', 'proposal_requested' => 'Proposal requested',
    'proposal_submitted' => 'Proposal submitted', 'won' => 'Won', 'lost' => 'Lost', 'archived' => 'Archived',
];

function page_head(string $title, ?array $admin = null): void {
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
       . '<meta name="robots" content="noindex, nofollow"><title>' . h($title) . ' | EduSmart admin</title>'
       . '<link rel="stylesheet" href="admin.css"></head><body>';
    echo '<header class="top"><a class="brand" href="index.php">EduSmart Consult <span>admin</span></a>';
    if ($admin) {
        echo '<nav><a href="index.php">Enquiries</a><a href="password.php">Password</a>'
           . '<form method="post" action="logout.php" class="inline">' . csrf_field() . '<button class="link" type="submit">Sign out (' . h($admin['name']) . ')</button></form></nav>';
    }
    echo '</header><main>';
}
function page_foot(): void { echo '</main></body></html>'; }
function status_badge(string $s): string { return '<span class="badge st-' . h($s) . '">' . h(STATUS_LABELS[$s] ?? $s) . '</span>'; }

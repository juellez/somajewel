<?php
/**
 * Tarot Spider's own data, for signed-in players: stats, settings and
 * readings, saved as one record per person in {wp_prefix}usp_ts_data.
 * (The game in progress stays in the browser.)
 *
 *   GET  api.php           → { data: {stats, settings, readings} | null }
 *   POST api.php { data }  → { ok: true }   (needs the X-USP-Nonce header)
 *
 * Practices done in the game go to SomaJewel separately, as Interstitials
 * (assets/games/hub.js). SomaJewel knows nothing about this table.
 */

require __DIR__ . '/../../bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function ts_json(array $data, int $status = 200): never
{
    http_response_code($status);
    echo wp_json_encode($data);
    exit;
}

const TS_DB_VERSION = 1;
const TS_MAX_BYTES  = 1048576; // 1 MB of saved data per person

/** Creates or updates this game's tables. */
function ts_maybe_migrate(): void
{
    global $wpdb;
    if ((int) get_option('usp_ts_db_version', 0) >= TS_DB_VERSION) {
        return;
    }
    $ok = $wpdb->query('CREATE TABLE IF NOT EXISTS ' . usp_game_table('ts', 'data') . ' (
        user_id BIGINT UNSIGNED NOT NULL,
        data MEDIUMTEXT NOT NULL,
        updated_at DATETIME NOT NULL,
        PRIMARY KEY (user_id)
    ) ' . $wpdb->get_charset_collate());
    if ($ok !== false) {
        update_option('usp_ts_db_version', TS_DB_VERSION, true);
    }
}

$user_id = usp_game_user(); // 401 if signed out
ts_maybe_migrate();

global $wpdb;
$table = usp_game_table('ts', 'data');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $raw = $wpdb->get_var($wpdb->prepare("SELECT data FROM $table WHERE user_id = %d", $user_id));
    ts_json(['data' => $raw ? json_decode($raw, true) : null]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!wp_verify_nonce($_SERVER['HTTP_X_USP_NONCE'] ?? '', 'usp_api')) {
        ts_json(['error' => 'bad_nonce'], 403);
    }
    $body = file_get_contents('php://input') ?: '';
    if (strlen($body) > TS_MAX_BYTES) {
        ts_json(['error' => 'too_big'], 413);
    }
    $in   = json_decode($body, true);
    $data = is_array($in['data'] ?? null) ? $in['data'] : null;
    if (!$data) {
        ts_json(['error' => 'empty'], 400);
    }
    // Only what the game keeps; anything else is dropped.
    $keep = [
        'stats'    => is_array($data['stats'] ?? null) ? $data['stats'] : new stdClass(),
        'settings' => is_array($data['settings'] ?? null) ? $data['settings'] : new stdClass(),
        'readings' => is_array($data['readings'] ?? null) ? array_values($data['readings']) : [],
    ];
    $ok = $wpdb->replace(
        $table,
        ['user_id' => $user_id, 'data' => wp_json_encode($keep), 'updated_at' => gmdate('Y-m-d H:i:s')],
        ['%d', '%s', '%s']
    );
    $ok === false ? ts_json(['error' => 'save_failed'], 500) : ts_json(['ok' => true]);
}

ts_json(['error' => 'method'], 405);

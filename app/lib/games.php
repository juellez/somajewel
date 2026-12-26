<?php
/**
 * Games: "expansion packs" that live in app/games/<folder>/ and run on top of
 * SomaJewel. Each has a game.json describing it:
 *
 *   { "name": "Tarot Spider", "description": "…", "table_prefix": "ts" }
 *
 * A game is its own web app. It signs in with your SomaJewel account (the
 * same WordPress login, since it's on the same site), keeps its own data in
 * its own tables ({wp_prefix}usp_<table_prefix>_<name>, created by the game),
 * and tells SomaJewel only one thing: when you did a somatic practice in it,
 * as it happened. That's logged as an "Interstitial" practice.
 *
 * What the hub offers games (see api.php):
 *   GET  api.php?action=session        → who's signed in, a nonce, the moods
 *   POST api.php?action=interstitial   → log a practice done just now
 * and, for a game's own PHP: require app/bootstrap.php, then usp_game_user()
 * and usp_game_table().
 */

const USP_INTERSTITIAL_SKILL = 'interstitial';
const USP_INTERSTITIAL_MAX_AGE = 172800; // 48 hours // a queued one can arrive up to 48 hours late

/** The games installed in app/games, by folder name. */
function usp_games(): array
{
    static $games = null;
    if ($games !== null) {
        return $games;
    }
    $games = [];
    foreach (glob(dirname(__DIR__) . '/games/*/game.json') ?: [] as $file) {
        $id   = basename(dirname($file));
        $meta = json_decode((string) file_get_contents($file), true);
        if (!preg_match('/^[a-z0-9-]{1,40}$/', $id) || !is_array($meta) || empty($meta['name'])) {
            continue;
        }
        $games[$id] = [
            'id'           => $id,
            'name'         => (string) $meta['name'],
            'description'  => (string) ($meta['description'] ?? ''),
            'table_prefix' => preg_replace('/[^a-z0-9]/', '', (string) ($meta['table_prefix'] ?? '')),
            'icon'         => preg_replace('/[^a-z0-9-]/', '', (string) ($meta['icon'] ?? '')) ?: 'sparkle', // from assets/icons.svg
        ];
    }
    return $games;
}

/** For a game's own PHP: the signed-in user's id, or a JSON 401 and exit. */
function usp_game_user(): int
{
    if (!is_user_logged_in()) {
        http_response_code(401);
        header('Content-Type: application/json; charset=utf-8');
        echo wp_json_encode(['error' => 'not_logged_in']);
        exit;
    }
    usp_renew_login();
    return get_current_user_id();
}

/** A game's own table name: usp_game_table('ts', 'stats') → wp_usp_ts_stats. */
function usp_game_table(string $prefix, string $name): string
{
    global $wpdb;
    return $wpdb->prefix . 'usp_' . preg_replace('/[^a-z0-9]/', '', $prefix) . '_' . preg_replace('/[^a-z0-9_]/', '', $name);
}

/**
 * What a game needs to start: whether you're signed in (and as whom), a
 * nonce for its POSTs, where to sign in, and the moods for the mood check.
 */
function usp_game_session(): array
{
    $content = usp_content();
    $out = [
        'logged_in' => is_user_logged_in(),
        'login_url' => wp_login_url((string) ($_GET['return'] ?? '')),
        'moods'     => $content['moods'],
        'mood_prompt' => (string) (usp_ui('practice.mood') ?: ''),
        'app_name'  => usp_app_name(),
    ];
    if ($out['logged_in']) {
        $user_id = get_current_user_id();
        $icons   = usp_variant_icons($user_id);
        $out['moods'] = array_map(fn ($m) => isset($icons[$m['key']]) ? ['icon' => $icons[$m['key']]] + $m : $m, $content['moods']);
        $out['name']  = wp_get_current_user()->display_name;
        $out['nonce'] = wp_create_nonce('usp_api');
        usp_renew_login();
    }
    return $out;
}

/**
 * Logs an Interstitial: a somatic practice done in a game, just now.
 * $in: source (the game's folder), at (when it happened, ISO 8601),
 * id (the game's unique id for it), mood, note?.
 *
 * It counts for the practice day it happened on, by your device's time zone
 * and the 3am day start. It's never logged after the fact: a queued one is
 * accepted up to 48 hours late, still for its own day. Sending the same id
 * twice logs it once.
 * Returns ['error' => code] or ['date' => Y-m-d, 'duplicate' => bool, 'first_of_day' => bool].
 */
function usp_log_interstitial(int $user_id, array $in): array
{
    global $wpdb;

    $source = (string) ($in['source'] ?? '');
    if (!isset(usp_games()[$source])) {
        return ['error' => 'bad_source'];
    }

    $client_id = (string) ($in['id'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{8,64}$/', $client_id)) {
        return ['error' => 'bad_id'];
    }

    $mood = (string) ($in['mood'] ?? '');
    if (!isset(usp_moods_by_key()[$mood])) {
        return ['error' => 'mood_required'];
    }

    try {
        $at = new DateTimeImmutable((string) ($in['at'] ?? ''));
    } catch (Exception $e) {
        return ['error' => 'bad_time'];
    }
    $age = time() - $at->getTimestamp();
    if ($age > USP_INTERSTITIAL_MAX_AGE || $age < -300) {
        return ['error' => 'too_late'];
    }

    $existing = $wpdb->get_var($wpdb->prepare(
        'SELECT entry_date FROM ' . usp_table('entries') . ' WHERE user_id = %d AND client_id = %s',
        $user_id,
        $client_id
    ));
    if ($existing) {
        return ['date' => $existing, 'duplicate' => true, 'first_of_day' => false];
    }

    $profile = usp_get_profile($user_id);
    $date    = usp_today($profile['timezone'], $at->setTimezone(usp_zone($profile['timezone'])))->format('Y-m-d');
    $first   = !$wpdb->get_var($wpdb->prepare(
        'SELECT 1 FROM ' . usp_table('entries') . ' WHERE user_id = %d AND entry_date = %s LIMIT 1',
        $user_id,
        $date
    ));
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 5000);

    $saved = $wpdb->insert(
        usp_table('entries'),
        [
            'user_id'    => $user_id,
            'entry_date' => $date,
            'type'       => 'practice',
            'skill_key'  => USP_INTERSTITIAL_SKILL,
            'mood'       => $mood,
            'note'       => $note !== '' ? $note : null,
            'source'     => $source,
            'client_id'  => $client_id,
            'created_at' => $at->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s'), // when it happened, UTC
        ],
        ['%d', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s']
    );
    if (!$saved) {
        return ['error' => 'save_failed'];
    }
    usp_streak_stats($user_id); // refresh the cached streak on the profile
    return ['date' => $date, 'duplicate' => false, 'first_of_day' => $first];
}

/**
 * The games, for Settings: name, description, icon, link, and when you last
 * practiced there (your latest Interstitial from it), or null.
 */
function usp_games_for(int $user_id): array
{
    global $wpdb;

    $last = [];
    foreach ($wpdb->get_results($wpdb->prepare(
        'SELECT source, MAX(entry_date) AS last FROM ' . usp_table('entries') . '
         WHERE user_id = %d AND source IS NOT NULL GROUP BY source',
        $user_id
    ), ARRAY_A) ?: [] as $row) {
        $last[$row['source']] = $row['last'];
    }

    return array_values(array_map(fn ($g) => [
        'id'          => $g['id'],
        'name'        => $g['name'],
        'description' => $g['description'],
        'icon'        => $g['icon'],
        // ?v= changes with each deploy, so the game's page is fetched fresh.
        'url'         => 'games/' . $g['id'] . '/?v=' . rawurlencode(usp_build()['commit']),
        'last'        => $last[$g['id']] ?? null,
    ], usp_games()));
}

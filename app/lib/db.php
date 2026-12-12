<?php
/**
 * Database helpers. Uses WordPress's $wpdb connection, so no separate
 * credentials are needed. App tables are named {wp_prefix}usp_{name},
 * e.g. wp_usp_checkins.
 */

function usp_table(string $name): string
{
    global $wpdb;
    return $wpdb->prefix . 'usp_' . $name;
}

/**
 * Creates or updates the app's tables when USP_DB_VERSION increases.
 * The installed version is stored in the WordPress option usp_db_version.
 * To change the schema later: add a new numbered entry and bump USP_DB_VERSION.
 */
function usp_maybe_migrate(): void
{
    global $wpdb;

    $installed = (int) get_option('usp_db_version', 0);
    if ($installed >= USP_DB_VERSION) {
        return;
    }

    $charset = $wpdb->get_charset_collate();

    $migrations = [
        1 => [
            "CREATE TABLE IF NOT EXISTS " . usp_table('profiles') . " (
                user_id BIGINT UNSIGNED NOT NULL,
                timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
                current_streak INT UNSIGNED NOT NULL DEFAULT 0,
                longest_streak INT UNSIGNED NOT NULL DEFAULT 0,
                last_checkin_date DATE NULL,
                streak_freezes TINYINT UNSIGNED NOT NULL DEFAULT 0,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id)
            ) $charset",

            "CREATE TABLE IF NOT EXISTS " . usp_table('checkins') . " (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                user_id BIGINT UNSIGNED NOT NULL,
                checkin_date DATE NOT NULL,
                practice_key VARCHAR(64) NULL,
                note TEXT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY user_day (user_id, checkin_date)
            ) $charset",

            "CREATE TABLE IF NOT EXISTS " . usp_table('weekly_responses') . " (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                user_id BIGINT UNSIGNED NOT NULL,
                week_start DATE NOT NULL,
                prompt_key VARCHAR(64) NOT NULL,
                response MEDIUMTEXT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY user_week_prompt (user_id, week_start, prompt_key)
            ) $charset",

            "CREATE TABLE IF NOT EXISTS " . usp_table('friendships') . " (
                user_id BIGINT UNSIGNED NOT NULL,
                friend_id BIGINT UNSIGNED NOT NULL,
                status ENUM('pending','accepted') NOT NULL DEFAULT 'pending',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (user_id, friend_id),
                KEY friend (friend_id)
            ) $charset",
        ],

        // v0.2: declarations and a general entries log (clearing, practice,
        // gratitude, rest). Replaces the v0.1 checkins table.
        2 => [
            "CREATE TABLE IF NOT EXISTS " . usp_table('declarations') . " (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                user_id BIGINT UNSIGNED NOT NULL,
                text VARCHAR(500) NOT NULL,
                status ENUM('active','archived') NOT NULL DEFAULT 'active',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY user_status (user_id, status)
            ) $charset",

            "CREATE TABLE IF NOT EXISTS " . usp_table('declaration_versions') . " (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                declaration_id BIGINT UNSIGNED NOT NULL,
                text VARCHAR(500) NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY declaration (declaration_id)
            ) $charset",

            "CREATE TABLE IF NOT EXISTS " . usp_table('entries') . " (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                user_id BIGINT UNSIGNED NOT NULL,
                entry_date DATE NOT NULL,
                type VARCHAR(20) NOT NULL,
                declaration_id BIGINT UNSIGNED NULL,
                skill_key VARCHAR(64) NULL,
                mood VARCHAR(32) NULL,
                answers MEDIUMTEXT NULL,
                note TEXT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY user_date (user_id, entry_date),
                KEY user_type (user_id, type)
            ) $charset",

            "DROP TABLE IF EXISTS " . usp_table('checkins'),
        ],

        // Conscious rest becomes a practice skill instead of its own entry type.
        3 => [
            "UPDATE " . usp_table('entries') . " SET type = 'practice', skill_key = 'rest' WHERE type = 'rest'",
        ],

        // Remember whether the timezone came from the person (or their device),
        // rather than the site default.
        4 => [
            "ALTER TABLE " . usp_table('profiles') . " ADD COLUMN timezone_set TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER timezone",
        ],

        // Each person's first day of the week: 0 = Sunday, 1 = Monday.
        5 => [
            "ALTER TABLE " . usp_table('profiles') . " ADD COLUMN week_start TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER timezone_set",
        ],

        // Weekly reflections are tagged by their week's Thursday, the way ISO
        // assigns weeks: the same tag whether a week starts Sunday or Monday.
        // Existing tags (each a Sunday or Monday) move to that week's Thursday.
        6 => [
            "ALTER TABLE " . usp_table('weekly_responses') . " CHANGE week_start week_key DATE NOT NULL",
            "UPDATE IGNORE " . usp_table('weekly_responses') . " SET week_key = DATE_ADD(week_key, INTERVAL ((5 - DAYOFWEEK(week_key) + 7) % 7) DAY)",
            // Only if one week was saved under both a Sunday and a Monday tag (test data).
            "DELETE FROM " . usp_table('weekly_responses') . " WHERE DAYOFWEEK(week_key) <> 5",
        ],

        // Feedback from testers (Settings → Share Feedback), read in WordPress admin.
        7 => [
            "CREATE TABLE IF NOT EXISTS " . usp_table('feedback') . " (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                user_id BIGINT UNSIGNED NOT NULL,
                kind VARCHAR(16) NOT NULL,
                message TEXT NULL,
                name_vote VARCHAR(64) NULL,
                name_other VARCHAR(100) NULL,
                screen VARCHAR(32) NULL,
                device VARCHAR(255) NULL,
                version VARCHAR(40) NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY user_id (user_id)
            ) $charset",
        ],

        // Each person's practice list: what's on their card, their own names
        // for practices, and practices they added for themselves.
        8 => [
            "CREATE TABLE IF NOT EXISTS " . usp_table('practice_prefs') . " (
                user_id BIGINT UNSIGNED NOT NULL,
                skill_key VARCHAR(64) NOT NULL,
                hidden TINYINT UNSIGNED NOT NULL DEFAULT 0,
                label VARCHAR(60) NULL,
                PRIMARY KEY (user_id, skill_key)
            ) $charset",
            "CREATE TABLE IF NOT EXISTS " . usp_table('user_practices') . " (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                user_id BIGINT UNSIGNED NOT NULL,
                title VARCHAR(60) NOT NULL,
                description VARCHAR(300) NULL,
                deleted TINYINT UNSIGNED NOT NULL DEFAULT 0,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY user_id (user_id)
            ) $charset",
        ],

        // Community: what each person shares (both off until they choose),
        // and the name others see.
        9 => [
            "ALTER TABLE " . usp_table('profiles') . "
                ADD COLUMN share_progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
                ADD COLUMN share_declarations TINYINT UNSIGNED NOT NULL DEFAULT 0,
                ADD COLUMN display_name VARCHAR(40) NULL",
        ],

        // A short name for each declaration, shown beside practices where the
        // full declaration is too long (e.g. "Voice").
        10 => [
            "ALTER TABLE " . usp_table('declarations') . " ADD COLUMN short_name VARCHAR(16) NULL AFTER text",
        ],

        // Games: an entry can come from a game (source = its folder name, e.g.
        // "tarot-spider"), with the game's own id for it so a resend is
        // never counted twice.
        11 => [
            "ALTER TABLE " . usp_table('entries') . "
                ADD COLUMN source VARCHAR(40) NULL,
                ADD COLUMN client_id VARCHAR(64) NULL,
                ADD UNIQUE KEY user_client (user_id, client_id)",
        ],
    ];

    foreach ($migrations as $version => $queries) {
        if ($version <= $installed) {
            continue;
        }
        foreach ($queries as $sql) {
            if ($wpdb->query($sql) === false) {
                error_log("[usp] Migration $version failed: " . $wpdb->last_error);
                return; // stop; will retry on next request
            }
        }
        update_option('usp_db_version', $version, true);
    }
}

/**
 * The time zone this request's device is in (sent by the app as X-USP-Timezone),
 * or null if missing or unknown. Older alias names browsers still use
 * (e.g. America/Cordoba) are accepted.
 */
function usp_request_timezone(): ?string
{
    static $zone = false;
    if ($zone === false) {
        $sent = trim((string) ($_SERVER['HTTP_X_USP_TIMEZONE'] ?? ''));
        $zone = $sent !== '' && in_array($sent, DateTimeZone::listIdentifiers(DateTimeZone::ALL_WITH_BC), true) ? $sent : null;
    }
    return $zone;
}

/**
 * Returns the user's app profile, creating it on first visit.
 *
 * Practice days follow the device you're on: for the signed-in person, the
 * zone their device sends with each request is used, and saved as their
 * last-seen zone whenever it changes (shown read-only in Settings; useful for
 * troubleshooting). Entries keep the date they were logged for, so a change
 * never moves anything already logged.
 */
function usp_get_profile(int $user_id): array
{
    global $wpdb, $usp_config;

    $table = usp_table('profiles');
    $query = $wpdb->prepare("SELECT * FROM $table WHERE user_id = %d", $user_id);
    $row   = $wpdb->get_row($query, ARRAY_A);

    if (!$row) {
        $wpdb->insert(
            $table,
            ['user_id' => $user_id, 'timezone' => $usp_config['default_timezone']],
            ['%d', '%s']
        );
        $row = $wpdb->get_row($query, ARRAY_A);
    }

    $device = usp_request_timezone();
    if ($row && $device && $user_id === get_current_user_id() && $row['timezone'] !== $device) {
        $wpdb->update($table, ['timezone' => $device, 'timezone_set' => 1], ['user_id' => $user_id], ['%s', '%d'], ['%d']);
        $row['timezone']     = $device;
        $row['timezone_set'] = 1;
    }

    return $row ?: [];
}

/**
 * Saves settings: 'week_start' (0 = Sunday, 1 = Monday). Returns an error code,
 * or null. (The time zone follows the device; see usp_get_profile.)
 */
function usp_save_settings(int $user_id, array $in): ?string
{
    global $wpdb;

    $data = [];
    // The time zone isn't set here: it follows the device (see usp_get_profile).
    if (isset($in['week_start'])) {
        if (!in_array((int) $in['week_start'], [0, 1], true)) {
            return 'bad_week_start';
        }
        $data['week_start'] = (int) $in['week_start'];
    }
    if (!$data) {
        return 'empty';
    }

    usp_get_profile($user_id); // make sure the profile exists
    $ok = $wpdb->update(usp_table('profiles'), $data, ['user_id' => $user_id]);
    return $ok === false ? 'save_failed' : null;
}

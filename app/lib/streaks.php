<?php
/**
 * Days, streaks, and the grace window.
 *
 * All dates are in each user's own timezone, and a practice day starts at
 * 3am (USP_DAY_START_HOUR), not midnight: 2:30am Wednesday is still Tuesday
 * night, the way people actually live it. A day counts when it has at least one daily
 * entry: a clearing, a practice (conscious rest included), or gratitude.
 *
 * Streaks are recalculated from the days actually logged, rather than nudged
 * along entry by entry, so an entry logged for yesterday (see the grace window
 * below) fills its gap and the streak comes out right.
 *
 * Grace window: for the first 12 hours of a practice day (3am to 2:59pm),
 * entries can also be logged for yesterday. Late nights happen; practice
 * includes being kind to yourself about that. From 3pm until the day ends at
 * 3am, only today can be logged: at 1am you're still in today, so there's no
 * "yesterday" to offer.
 */

const USP_DAY_START_HOUR = 3;  // a new practice day starts at this local hour (0 = midnight)
const USP_GRACE_HOURS    = 12; // for this many hours after the day starts, yesterday can be logged too

function usp_zone(string $timezone): DateTimeZone
{
    try {
        return new DateTimeZone($timezone);
    } catch (Exception $e) {
        return new DateTimeZone('UTC');
    }
}

/** This person's practice day, as midnight of that date. Before 3am it's still yesterday. */
function usp_today(string $timezone, ?DateTimeImmutable $now = null): DateTimeImmutable
{
    $now ??= new DateTimeImmutable('now', usp_zone($timezone));
    return $now->modify('-' . USP_DAY_START_HOUR . ' hours')->setTime(0, 0);
}

/** Whole days from $from to $to (both Y-m-d). 0 = same day, 1 = next day. */
function usp_days_between(string $from, string $to): int
{
    $a = new DateTimeImmutable($from);
    $b = new DateTimeImmutable($to);
    return (int) $a->diff($b)->format('%r%a');
}

/** True while the grace window for logging yesterday is open: the first USP_GRACE_HOURS of the practice day. */
function usp_can_log_yesterday(string $timezone, ?DateTimeImmutable $now = null): bool
{
    $now ??= new DateTimeImmutable('now', usp_zone($timezone));
    $hours_into_day = ((int) $now->format('G') - USP_DAY_START_HOUR + 24) % 24;
    return $hours_into_day < USP_GRACE_HOURS;
}

/** A local hour as people say it: 3 -> "3am", 12 -> "noon", 15 -> "3pm", 0 -> "midnight". */
function usp_hour_label(int $hour): string
{
    $hour %= 24;
    if ($hour === 0) return 'midnight';
    if ($hour === 12) return 'noon';
    return ($hour % 12) . ($hour < 12 ? 'am' : 'pm');
}

/** When the practice day starts, e.g. "3am". */
function usp_day_start_label(): string
{
    return usp_hour_label(USP_DAY_START_HOUR);
}

/** When the grace window for yesterday closes, e.g. "3pm". */
function usp_grace_until_label(): string
{
    return usp_hour_label(USP_DAY_START_HOUR + USP_GRACE_HOURS);
}

/** Distinct days with at least one entry, oldest first (Y-m-d). */
function usp_entry_dates(int $user_id): array
{
    global $wpdb;

    return $wpdb->get_col($wpdb->prepare(
        'SELECT DISTINCT entry_date FROM ' . usp_table('entries') . '
         WHERE user_id = %d ORDER BY entry_date',
        $user_id
    )) ?: [];
}

/**
 * Days, current streak, and longest streak from a sorted list of logged days.
 * The current streak stays alive through today: if you practiced yesterday
 * but haven't logged yet today, it still counts.
 */
function usp_compute_streaks(array $dates, string $today): array
{
    $longest = 0;
    $run     = 0;
    $prev    = null;

    foreach ($dates as $date) {
        $run     = ($prev !== null && usp_days_between($prev, $date) === 1) ? $run + 1 : 1;
        $longest = max($longest, $run);
        $prev    = $date;
    }

    $last    = $prev;
    $gap     = $last === null ? null : usp_days_between($last, $today);
    $current = ($gap === 0 || $gap === 1) ? $run : 0;

    return [
        'days'       => count($dates),
        'streak'     => $current,
        'longest'    => $longest,
        'done_today' => $gap === 0,
        'last_date'  => $last,
    ];
}

/** Current stats for a user, and keeps the profile's cached copy in sync. */
function usp_streak_stats(int $user_id): array
{
    global $wpdb;

    $profile = usp_get_profile($user_id);
    $stats   = usp_compute_streaks(usp_entry_dates($user_id), usp_today($profile['timezone'])->format('Y-m-d'));

    // Cached on the profile for the admin stats page; the entries are the source of truth.
    if ((int) $profile['current_streak'] !== $stats['streak']
        || (int) $profile['longest_streak'] !== $stats['longest']
        || $profile['last_checkin_date'] !== $stats['last_date']) {
        $wpdb->update(
            usp_table('profiles'),
            [
                'current_streak'    => $stats['streak'],
                'longest_streak'    => $stats['longest'],
                'last_checkin_date' => $stats['last_date'],
            ],
            ['user_id' => $user_id],
            ['%d', '%d', '%s'],
            ['%d']
        );
    }

    return $stats;
}

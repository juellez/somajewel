<?php
/**
 * Staying signed in: the login renews itself while you use the app.
 *
 * WordPress's "remember me" login lasts 14 days from sign-in. Here, each time
 * the app or a game talks to the server, a login with less than 13 days left
 * is pushed back out to a full 14 days, so it lasts two weeks from your last
 * visit, not your first. (At most about once a day.) The session's own
 * expiry, which WordPress checks too, moves with it.
 */

const USP_LOGIN_DAYS = 14;

function usp_renew_login(): void
{
    if (!is_user_logged_in() || headers_sent()) {
        return;
    }
    $cookie = wp_parse_auth_cookie('', 'logged_in');
    if (!$cookie || empty($cookie['token'])) {
        return;
    }
    $full = USP_LOGIN_DAYS * DAY_IN_SECONDS;
    if ((int) $cookie['expiration'] - time() > $full - DAY_IN_SECONDS) {
        return; // renewed within the last day
    }

    $user_id = get_current_user_id();
    $manager = WP_Session_Tokens::get_instance($user_id);
    $session = $manager->get($cookie['token']);
    if (!$session) {
        return;
    }
    $expires = time() + $full;
    $session['expiration'] = $expires;
    $manager->update($cookie['token'], $session);

    $lifetime = fn () => $full;
    add_filter('auth_cookie_expiration', $lifetime, 999);
    wp_set_auth_cookie($user_id, true, is_ssl(), $cookie['token']);
    remove_filter('auth_cookie_expiration', $lifetime, 999);
}

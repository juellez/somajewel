<?php
/**
 * App content: edit freely.
 *
 * Keys are stored with saved entries and answers. Once a key is in use,
 * don't change it (edit the text freely). To add something, give it a new key.
 */

return [

    // How do you feel now? Shown as a 4×3 grid, in this order: lifted,
    // settled, heavy. 'icon' is a Phosphor icon in assets/icons.svg.
    'moods' => [
        ['key' => 'elated',      'icon' => 'lightning',      'label' => 'Energized'],
        ['key' => 'joyful',      'icon' => 'smiley',         'label' => 'Joyful'],
        ['key' => 'loving',      'icon' => 'heart',          'label' => 'Loving'],
        ['key' => 'sacred',      'icon' => 'flower-lotus',   'label' => 'Sacred'],
        ['key' => 'calm',        'icon' => 'feather',        'label' => 'Peaceful'],
        ['key' => 'grounded',    'icon' => 'mountains',      'label' => 'Grounded'],
        ['key' => 'tender',      'icon' => 'plant',          'label' => 'Tender'],
        ['key' => 'blah',        'icon' => 'smiley-meh',     'label' => 'Blah'],
        ['key' => 'anxious',     'icon' => 'smiley-nervous', 'label' => 'Anxious'],
        ['key' => 'sad',         'icon' => 'smiley-sad',     'label' => 'Sad'],
        ['key' => 'heartbroken', 'icon' => 'heart-break',    'label' => 'Heartbroken'],
        ['key' => 'other',       'icon' => 'dots-three',     'label' => 'Other'],
    ],

    // Practice menu. What makes it somatic: intention, awareness, repetition.
    // Optional per skill: 'note_placeholder' (the note box's prompt) and
    // 'milestones' => false (count its reps, but no ring or celebrations).
    'skills' => [
        ['key' => 'rest',           'title' => 'Conscious Rest', 'description' => 'Choosing rest with intention is a practice, too.',
         'note_placeholder' => 'Optional: what are you resting from, or for?', 'milestones' => false],
        ['key' => 'one-breath',     'title' => 'One Breath',     'description' => 'Take one breath, right now, with your declaration.'],
        ['key' => 'centering',      'title' => 'Centering',      'description' => 'Length, width, depth. Note how your body wants to organize around your sense of purpose.'],
        ['key' => 'mindful-minute', 'title' => 'Mindful Minute', 'description' => 'One minute of full attention.'],
        ['key' => 'breath',         'title' => 'Breathwork',         'description' => 'Coherence Breath. Any breathwork.'],
        ['key' => 'meditation',     'title' => 'Meditation',     'description' => 'Any style, any length.'],
        ['key' => 'yoga',           'title' => 'Yoga',           'description' => 'Any style, any length. Let each pose be a rep of your declaration.'],
        ['key' => 'movement',       'title' => 'Movement',       'description' => 'Walking, running, dancing: any movement, with intention. Notice what it feels like to move as your declaration.'],
        // Key stays 'jo' so earlier Jo reps carry over.
        ['key' => 'jo',             'title' => 'Martial Arts',   'description' => 'Jo, aikido, tai chi, or any martial practice.'],
        ['key' => 'mutual-connection',             'title' => 'Hand on Heart',             'description' => 'Mutual Connection with Self, Spirit, or another person.'],
        ['key' => 'relational',             'title' => 'Relational',             'description' => 'Centered request or yes/no/maybe. Any practice for the sake of building your capacity to be in Right Relation with self and others.'],
        ['key' => 'prayer',             'title' => 'Prayer',             'description' => 'Daily prayer, devotions, intentions.'],
        // Logged only by games, in the moment (e.g. a breath between rounds of
        // Tarot Spider). 'machine': never offered on the practice card or the
        // Practices screen, and can't be renamed or hidden.
        ['key' => 'interstitial',   'title' => 'Interstitial',   'description' => 'A short somatic practice done in the moment, inside a game.', 'machine' => true],
    ],

    'clearing' => [
        'title'     => 'Clearing & Intention',
        'intro'     => 'Honor what is. Clear what you\'re ready to release. Set your intentions.',
        'questions' => [
            ['key' => 'worries',        'text' => 'Any fears, concerns, complaints, worries?'],
            ['key' => 'story',          'text' => 'What am I making this mean?'],
            ['key' => 'interpretation', 'text' => 'Interpretation or fact? Is it empowering or disempowering?'],
            ['key' => 'stand',          'text' => 'What way of being (not "fixing") do I want to be today? My "stand".'],
        ],
    ],

    'gratitude' => [
        'title' => 'Generative Gratitude & Reflection',
        'intro' => 'We can practice gratitude through physical extension, creating space to explore what naturally wells up (or doesn\'t).',
        'steps' => [
            ['title' => 'Ground', 'text' => 'Extend down into the ground.'],
            ['title' => 'Sky',    'text' => 'Extend up to the sky.'],
            ['title' => 'Out',    'text' => 'Extend out to others and the world.'],
            ['title' => 'Self',   'text' => 'Extend to yourself, like a hug.'],
        ],
        'note_placeholder' => 'Optional: what welled up, or anything else from today',
    ],


    // One set = the same questions every week. Add more sets to rotate.
    'weekly' => [
        [
            'key'       => 'reflection',
            'title'     => 'Weekly Reflection',
            'intro'     => '',
            'questions' => [
                ['key' => 'wins',      'text' => 'Wins',             'hint' => 'What am I proud of myself for, or celebrating?'],
                ['key' => 'truth',     'text' => 'Truth',            'hint' => 'Something I know is true but don\'t want to admit.'],
                ['key' => 'insight',   'text' => 'Insight',          'hint' => 'What did I notice or learn? Where did I feel resistance, or excitement?'],
                ['key' => 'release',   'text' => 'Release',          'hint' => 'What am I ready to let go of?'],
                ['key' => 'gratitude', 'text' => 'Gratitude',        'hint' => 'Take a moment to center. What bubbles up?'],
                ['key' => 'intention', 'text' => 'Intention',        'hint' => 'What am I holding for next week? One word is enough.'],
                ['key' => 'coaching',  'text' => 'Coaching request', 'hint' => 'What would I like to be coached on? Skip on low-energy weeks.', 'optional' => true],
            ],
        ],
    ],

    // ------------------------------------------------------------------
    // Screen text: every label, heading, button, and message in the app.
    // Edit freely. Words in {braces} are filled in by the app; keep them.
    // ------------------------------------------------------------------
    'ui' => [

        'app' => [
            'name'       => 'SomaRosa',
            'loading'    => 'Loading your practice…',
            'load_error' => 'Something went wrong loading your practice. Please refresh.',
            'back'       => 'Back',
            'saving'     => 'Saving…',
            'save_error' => 'Not saved. Please try again.',
            'optional'   => 'optional',
        ],

        // Tabs, the top bar, the settings menu, and the footer.
        'nav' => [
            'today'        => 'Today',
            'progress'     => 'Progress',
            'reflect'      => 'Reflect',
            'history'      => 'History',
            'declarations' => 'Declarations',
            'community'    => 'Community',
            'games'        => 'Games',
            'settings'     => 'Settings',
            'feedback_form' => 'Share Feedback',
            'signed_in_as' => 'Signed in as',
            'log_out'      => 'Log Out',
            'terms'        => 'Terms of Use & Privacy',
            'feedback'     => 'Roadmap',
            'welcome'       => 'Welcome',
        ],

        // Beta: two icon styles to compare. Each person gets one; the
        // settings menu lets them switch. To end the test, put the winner
        // in 'a' and delete 'b' (the switch disappears).
        // Beta: names to try on. Each person can switch in Settings; the
        // header and page title follow. Delete 'name_test' to end it.
        'name_test' => [
            'label'   => 'App name',
            'options' => ['SomaJewel', 'Melete', 'Soma Rosa'],
        ],

        'icon_test' => [
            'label' => 'Icon style',
            'a'     => ['progress' => 'flower-lotus', 'sacred' => 'sparkle'],
            'b'     => ['progress' => 'footprints',   'sacred' => 'flower-lotus'],
        ],

        'greeting' => [
            'morning'   => 'Good morning, {name}',
            'afternoon' => 'Good afternoon, {name}',
            'evening'   => 'Good evening, {name}',
        ],

        // The plum counter card (Today and Progress).
        // Settings: the games you can play with your account.
        'games' => [
            'title'     => 'Games',
            'body'      => 'Games that use your SomaJewel account. Practices you do in them count here. Each opens in a new window you can save to your Home Screen.',
            'last'      => 'Last practice {date}',
            'not_yet'   => 'No practice logged yet',
            'opens_new' => 'Opens in a new window',
        ],

        // Today's list of what's been logged.
        'today_log' => [
            'title' => 'Today so far',
            'one'   => '1 logged',
            'count' => '{n} logged',
        ],

        // Today's slim band: days and reps, and the day the app counts as today.
        'band' => [
            'label' => 'Today',
            'days'  => 'days',
            'reps'  => 'reps',
            'ends'  => 'Today ends at {time}',
        ],

        'counters' => [
            'days'          => 'Days',
            'streak'        => 'Streak',
            'longest'       => 'Longest',
            'reps'          => 'Reps',
            'note_done'     => 'You showed up today.',
            'note_grace'    => 'Missed yesterday? You can still log it until {until}.',
            'note_streak'   => 'Any practice today keeps your streak. Even one breath.',
            'note_days'     => '{days} days of practice, and counting. Every streak starts with one breath.',
            'note_one_day'  => '1 day of practice, and counting. Every streak starts with one breath.',
            'note_start'    => 'Every streak starts with one breath.',
        ],

        // Today's checklist.
        'checklist' => [
            'clearing'        => 'Clearing',
            'practice'        => 'Practice',
            'gratitude'       => 'Gratitude',
            'weekly'          => 'Weekly Reflection',
            'weekly_progress' => '{n} of {total}',
            // Days the Weekly Reflection line shows on Today, until something
            // is answered. 0 = Sunday … 6 = Saturday.
            'weekly_days'     => [5, 6, 0, 1],
        ],

        'cards' => [
            'done'    => 'Done',
            'today'   => 'today',
            // Clearing and gratitude are once a day: logged ones open for editing.
            'editing' => 'Logged today. Change anything and save.',
            'update'  => 'Save changes',
        ],

        'clearing' => [
            'eyebrow' => 'Morning',
            'save'    => 'Save clearing',
        ],

        'practice' => [
            'eyebrow'           => 'Log a Practice',
            'title'             => 'Somatic Practice',
            'first_declaration' => 'Start with a declaration, in your own words. Every practice builds toward it, and you can refine it anytime.',
            'declaration'       => 'Declaration',
            'new_declaration'   => 'New',
            'skill'             => 'What are you practicing?',
            'mood'              => 'Mood check: Take a moment to notice what\'s alive for you now, in your body, after completing your intentional practice. How would you describe it in one word (or a few)?',
            'note'              => 'Optional note',
            'save'              => 'Log practice',
        ],

        'gratitude' => [
            'eyebrow' => 'Evening',
            'mood'    => 'Mood check: What do you notice in your body after your practice?',
            'save'    => 'I practiced gratitude',
        ],

        // "Log this for Today | Yesterday", shown for the first 12 hours of the day (3am to 3pm).
        'when' => [
            'label'     => 'Log this for',
            'today'     => 'Today',
            'yesterday' => 'Yesterday',
            'hint'      => 'Late night or forgot to track? Until {until}, you can still log practice for yesterday.',
        ],

        'reflect' => [
            'title'       => 'Reflect',
            'lede'        => '"Follow effective action with quiet reflection. From the quiet reflection will come even more effective action." — Peter F. Drucker',
            'this_week'   => 'This week · {date}',
            'last_week'   => 'Last week · {date}',
            'open_until'  => 'Last week\'s reflection is available for editing until {day}, when the next reflection opens.',
            // The day each week's reflection opens (0 = Sunday … 6 = Saturday).
            // It stays open, and editable, until the next one opens.
            'opens_on'    => 5,
            'answered'    => 'of {total}',
            'save'        => 'Save',
            'saved'       => 'Saved',
            'unsaved'     => 'Unsaved',
            'save_failed' => 'Not saved. Try again.',
            'past'        => 'Past reflections are in History',
        ],

        'declarations' => [
            'title'          => 'Declarations',
            'intro_title'    => 'What\'s a declaration?',
            'intro'          => 'A declaration is a commitment to a future you bring into being: your North Star. You don\'t *have* a declaration, you *are* a declaration. Most find this challenging at the beginning, because we\'re And you embody it through practice.',
            'intro_points'   => [
                'Say it as "I am a commitment to…" or "I am a stand for…"',
                'Every practice connects to it: intention, noticing, repetition.',
                '300 reps builds muscle memory; 3,000: embodiment.',
                'It\'ll feel awkward when you start, more natural as you build muscle memory, and automatic as you embody it.',
                'It evolves. You can refine the words as you grow.',
            ],
            'eyebrow'        => 'Your North Star',
            'count'          => '{n} of {max}',
            'reps'           => '{n} reps',
            'one_rep'        => '1 rep',
            'embodied'       => 'Embodied',
            'empty'          => 'No declaration yet. Write your first one below.',
            'add'            => 'Add a declaration',
            'placeholder'    => 'I am a stand for…  /  I am a commitment to…',
            'refine'         => 'Refine',
            'short_name'     => 'Short name',
            'short_label'    => 'Short name (shows beside practices, up to {max} letters)',
            'short_placeholder' => 'e.g. Voice',
            'short_saved'    => 'Short name saved.',
            'short_cleared'  => 'Short name removed.',
            'retire'         => 'Retire',
            'reactivate'     => 'Reactivate',
            'save'           => 'Save declaration',
            'save_refined'   => 'Save',
            'cancel'         => 'Cancel',
            'retire_confirm' => 'Retire this declaration? It leaves your practice card. Its reps and history stay on Progress, and you can reactivate it later.',
            'saved'          => 'Declaration saved.',
            'refined'        => 'Declaration refined.',
            'retired'        => 'Declaration retired. You\'ll find it on Progress.',
            'reactivated'    => 'Declaration reactivated.',
            'full'           => 'You\'re holding {max}. Retire one to make room.',
        ],

        // Settings screen (cog → Settings).
        'settings' => [
            'title'          => 'Settings',
            'account_title'  => 'Account',
            'week_title'     => 'Week',
            'week_body'      => 'Your week starts on this day, in History\'s calendar and for weekly reflections.',
            'week_start'     => 'Week starts on',
            'sunday'         => 'Sunday',
            'monday'         => 'Monday',
            'beta_title'     => 'Beta',
            'beta_body'      => 'Try these out and tell me what you think in Share Feedback.',
            'timezone_title' => 'Date & Time',
            'timezone_body'  => 'Your practice days follow your device\'s time zone.',
            'tz_zone'        => 'Time zone',
            'tz_now'         => 'Time now',
            'tz_day_start'   => 'Days start and end at',
            'tz_yesterday'   => 'Grace period for logging yesterday',
            'tz_until'       => 'Until {time}',
            'save'           => 'Save',
            'saved'          => 'Settings saved.',
            'about_title'    => 'About',
            'version'        => 'Running {version}',
        ],

        // Share Feedback (cog menu), for testers. Read it in WordPress admin:
        // SomaJewel Stats → Feedback.
        'feedback' => [
            'title'        => 'Share Feedback',
            'intro'        => 'Thank you for testing with me. Tell me what feels off, what you\'d love, or help name.',
            'kind_label'   => 'What kind of note?',
            'kinds'        => [
                'issue'  => 'Something\'s off',
                'idea'   => 'An idea',
                'naming' => 'Naming',
            ],
            'placeholders' => [
                'issue'  => 'What happened, and what did you expect?',
                'idea'   => 'What would make this more useful for you?',
                'naming' => 'Anything about the name, or why you voted the way you did',
            ],
            'poll_title'   => 'Help name the app',
            'poll_body'    => 'Optional and you can change your vote anytime.',
            // The poll lists the names in 'name_test' (below), so there's one list to edit.
            'other'        => 'Something else:',
            'other_hint'   => 'Your idea',
            'your_vote'    => 'Your vote so far: {vote}',
            'send'         => 'Send',
            'sent'         => 'Thank you! Your note is on its way.',
            'privacy'      => 'Sent with your name, this screen, your device type, and the app version ({version}), so I can follow up.',
        ],

        // Practices screen (practice card → Edit practices): show/hide,
        // rename, and add your own.
        'practices' => [
            'edit'          => 'Edit practices',
            'settings_link' => 'Practices',
            'settings_body' => 'Choose what\'s on your practice card. Show, hide, rename or add your own.',
            'title'         => 'Practices',
            'lede'          => 'Choose what\'s on your practice card. Tap a practice to read about it or rename it. Hidden practices keep their reps and history.',
            'intro_title'   => 'What makes it a practice?',
            'intro'         => 'Almost anything can be a somatic practice when you bring an intention to it and pay attention to your body while you do it.',
            'intro_points'  => [
                'Intention: connect it to your declaration before you begin. You\'re Why',
                'Attention: notice your sensations as you go, especially as you wrap',
                'Repetition: what you repeat, you embody',
                "Reflection: what do you notice in your body now and how does that differ from when you began? There's no wrong or right and nothing may be perceptible for a while. There's only your truth."
            ],
            'list_title'    => 'Your practices',
            'on_card'       => '{n} on your card',
            'reps'          => '{n} reps',
            'one_rep'       => '1 rep',
            'renamed'       => 'Renamed from {name}',
            'yours'         => 'Yours',
            'show'          => 'Show {name}',
            'hide'          => 'Hide {name}',
            'name_label'    => 'Name on your card',
            'save'          => 'Save',
            'reset'         => 'Reset to "{name}"',
            'delete'        => 'Delete',
            'delete_confirm' => 'Delete this practice? It leaves your list; reps you\'ve logged stay in History.',
            'add_title'     => 'Add your own',
            'add_body'      => "Turn something you already do into a practice: a walk, morning pages, washing dishes. It's yours alone, and it counts like any other when you do it with intention and awareness. E.g. if your declaration requires you to be able to commit, focusing your attention on every step being you inside the action of commiting to another step, you'll build muscle memory and eventually embody your capability to commit",
            'add_name'      => 'Name, e.g. Commitment run',
            'add_how'       => 'How you\'ll practice or examples',
            'add'           => 'Add practice',
            'added'         => 'Practice added to your card.',
            'saved'         => 'Saved.',
            'deleted'       => 'Practice deleted.',
        ],

        // Community (people icon, top bar): highlights from people who share.
        // Each person chooses what to share; nothing is shared until they do.
        'community' => [
            'title'          => 'Community',
            'lede'           => 'Practicing together. Highlights from people who share theirs.',
            'you'            => 'you',
            'today'          => 'Today',
            'yesterday'      => 'Yesterday',
            'last'           => 'Last practiced {date}',
            'not_yet'        => 'No practice yet',
            'no_decls'       => 'No active declarations yet.',
            'days'           => 'Days',
            'streak'         => 'Streak',
            'longest'        => 'Longest',
            'reps'           => 'Reps',
            'only_sharers'   => 'Only people who share can see this.',
            'change'         => 'Change what you share',
            'alone'          => 'No one else is sharing yet. When they do, they\'ll show up here.',
            'join_title'     => 'Join in',
            'join_body'      => 'Choose a display name, then share to see others who share.',
            'settings_title' => 'What you share',
            'private'        => 'You can change your name or turn off sharing anytime.',
            'share_progress'      => 'Share my progress',
            'share_progress_hint' => 'Days, streak, longest, reps, and when you last practiced',
            'share_decls'         => 'Share my declarations',
            'share_decls_hint'    => 'Active ones only',
            'name_label'     => 'Display name',
            'name_hint'      => 'What others see. It doesn\'t have to be unique.',
            'name_first'     => 'What others see. It doesn\'t have to be unique. Sharing unlocks once it\'s saved.',
            'name_placeholder' => 'e.g. {name}',
            'save'           => 'Save',
            'saved'          => 'Saved.',
            'loading'        => 'Loading…',
            'load_error'     => 'Couldn\'t load Community. Please refresh.',
            // The link in Settings.
            'settings_link'  => 'Community sharing',
            'settings_body'  => 'Choose what others see, if anything.',
        ],

        // The public welcome page (/app/welcome) to share with friends and
        // clients. No login needed. "Join" goes to WordPress registration;
        // if registration is turned off, 'closed' shows instead.
        // For a line break in the tagline, use double quotes and \n:
        //   'tagline' => "A daily somatic practice,\none rep at a time.",
        'welcome' => [
            'tagline'      => "Welcome to embodiment. \nOne rep at a time.",
            'sub'          => 'Small rituals, honest reflection, and a North Star that\'s yours.',
            'badge'        => 'Beta',
            'why'          => 'Practice is how we become who we say we are. This is a simple place to do it daily, notice what shifts, and keep going.',
            'what_title'   => 'What you\'ll do',
            'what'         => [
                ['icon' => 'sun-horizon', 'title' => 'Daily Rituals', 'text' => 'Morning clearing and intention setting, somatic practices, evening gratitude and reflection. Any one keeps your streak. Even one awareness-breath counts.'],
                ['icon' => 'compass',     'title' => 'Declarations', 'text' => 'A commitment to the future you\'re bringing into being. Every practice is a rep toward it: 300 to muscle memory, 3,000 to embodiment (give or take a few).'],
                ['icon' => 'notebook',    'title' => 'Weekly Reflections', 'text' => 'Wins, truth, release, progress. A few quiet minutes to honor each week.'],
                ['icon' => 'footprints',  'title' => 'Progress', 'text' => 'Watch your declaration grow as you practice and notice your felt experience shift. Days, streaks, and reps. Intentional rest counts, too.'],
            ],
            'quote'        => 'Be a human BEing over a human DOing.',
            'join_title'   => 'Join the beta',
            'join_body'    => 'Testing takes a few minutes a day, for a week or more. Make an account, then share what you notice from inside the app.',
            'join'         => 'Join the beta',
            'login'        => 'I have an account · Log in',
            'open'         => 'Open the app',
            'closed'       => 'The beta is invitation-only right now.',
            'private'      => 'Private by design: your entries are yours. No ads, no selling data. Works in your phone\'s browser. Add to your homescreen for an app-like experience.',
            'share_title'  => 'Invite a friend',
            'share_body'   => 'Know someone who\'d like a daily practice? Send them the welcome page.',
            'share'        => 'Share',
            'copied'       => 'Link copied.',
            'share_text'   => 'A daily somatic practice I\'m trying. Want to join the beta?',
            'preview'      => 'See the welcome page',
        ],


        'progress' => [
            'rituals_eyebrow'      => 'Your Day',
            'time_clearing'        => 'Morning',
            'time_practice'        => 'All day',
            'time_gratitude'       => 'Evening',
            'rituals_title'        => 'Rituals',
            'skills_eyebrow'       => 'Your Skills',
            'skills_title'         => 'Practices',
            'skills_body'          => 'Every rep builds muscle memory.',
            'declarations_eyebrow' => 'By Declaration',
            'declarations_title'   => 'Your North Star',
            'toward'               => '{n} reps toward {goal}',
            'embodied'             => '{n} reps · embodied',
            'no_reps'              => 'No practices logged with this one yet.',
            'retired'              => 'Retired',
            // Under the declarations on Progress; opens History.
            'notes_link'           => 'Your notes are in History',
        ],

        'history' => [
            'daily'          => 'Daily practice',
            'weekly'         => 'Weekly reflections',
            'today'          => 'Today',
            // Section headers in a day's summary.
            'section_rituals'   => 'Rituals',
            'section_practices' => 'Practices',
            'loading'        => 'Loading…',
            'no_entries'     => 'No entries. Intentional rest counts, too.',
            'one_rep'        => '1 rep',
            'reps'           => '{n} reps',
            'legend_more'    => '4+',
            'legend_some'    => '2–3',
            'legend_today'   => 'Today',
            'previous_month' => 'Previous month',
            'next_month'     => 'Next month',
            'this_week'      => 'This week',
            'last_week'      => 'Last week',
            'week_of'        => 'Week of {date}',
            'answers'        => '{n} answers',
            'one_answer'     => '1 answer',
            'not_answered'   => 'Not answered yet.',
            'go_reflect'     => 'Reflect now',
            'no_reflections' => 'Your weekly reflections will collect here.',
            'load_error'     => 'Couldn\'t load your history. Please refresh.',
            'day_error'      => 'Couldn\'t load this day.',
        ],

        // Little messages after saving.
        'toasts' => [
            'first_of_day'     => 'Day {days}. You showed up.',
            'rep'              => 'Rep logged. Nicely done.',
            'yesterday_first'  => 'Logged for yesterday. Streak: {streak}.',
            'yesterday_rep'    => 'Rep logged for yesterday.',
            'updated'          => 'Saved.',
        ],

        // Milestone messages. {n} is the count; {name} the skill or ritual.
        'celebrations' => [
            'skill'          => '{n} {name} reps!',
            'ritual'         => '{n} {name}!',
            'days'           => '{n} days of practice!',
            'streak'         => '{n}-day streak!',
            'declaration'    => '{n} reps of your declaration: muscle memory!',
            'declaration_3k' => '{n} reps of your declaration: embodied!',
            // How each ritual is named in its milestone ("10 clearings!").
            'ritual_names'   => [
                'clearing'  => 'clearings',
                'practice'  => 'practices',
                'gratitude' => 'gratitude',
            ],
        ],

        'errors' => [
            'name_required'        => 'Choose a display name first.',
            'declaration_required' => 'Choose a declaration first.',
            'skill_required'       => 'Choose what you practiced.',
            'mood_required'        => 'Tap how you feel now.',
            'empty'                => 'Write something in at least one box.',
            'limit'                => 'You can hold up to {max} declarations. Retire one to add another.',
            'short_name_long'      => 'Keep the short name to {max} letters or fewer.',
            'bad_week_start'       => 'Choose Sunday or Monday.',
            'grace_closed'         => 'It\'s past {until}, so this can only be logged for today.',
            'already_logged'       => 'Yesterday already has this one. Log it for today instead.',
            'already_today'        => 'Today already has this one. Refresh to edit it.',
            'feedback_empty'       => 'Write a note or pick a name first.',
            'practice_name'        => 'Give your practice a name.',
        ],

        'mic' => [
            'label'               => 'Speak your answer',
            'stop'                => 'Stop listening',
            'not-allowed'         => 'Microphone access is blocked. Allow it in your browser\'s settings for this site, or type instead.',
            'service-not-allowed' => 'Voice input is turned off for this browser. Check its settings, or type instead.',
            'audio-capture'       => 'No microphone was found. Check that one is connected, or type instead.',
            'network'             => 'Voice input needs an internet connection. Try again, or type instead.',
            'no-speech'           => 'Didn\'t catch anything. Tap the mic and try again.',
            'stalled'             => 'Voice input didn\'t start. Tap the mic to try again.',
            'ready'               => 'Microphone is ready. Tap the mic again to speak.',
        ],
    ],

];

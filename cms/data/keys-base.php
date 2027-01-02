<?php
/**
 * Image key registry (mirrors src/data/image-keys.ts).
 * `fallback` = path under cms/static/images/ for bundled preview thumbnails.
 */
$keys = [
    'homepage-main' => [
        'title' => cms_section_label('Top photo', 1),
        'category' => 'Homepage',
        'fallback' => 'homepage/hero.webp',
        'usage' => 'Home page (/) — large photo behind the headline',
    ],
    'homepage-hero' => [
        'title' => cms_section_label('Closing photo', 1),
        'category' => 'Homepage',
        'fallback' => 'gallery/event-gallery-5.webp',
        'usage' => 'Home page (/) — photo behind the last section',
    ],
    'homepage-about-teaser' => [
        'title' => cms_section_label('Games & activities included', 1),
        'category' => 'Service Activity Cards',
        'fallback' => 'homepage/about-teaser.webp',
        'usage' => 'Not shown on the site at the moment',
    ],
    'about-hero' => [
        'title' => cms_section_label('Hero', 1),
        'category' => 'About',
        'fallback' => 'services/corporate-games/slider-1.webp',
        'usage' => 'About page (/about) — top photo',
    ],
    'about-story' => [
        'title' => cms_section_label('Our story', 1),
        'category' => 'About',
        'fallback' => 'homepage/about-teaser.webp',
        'usage' => 'About page — story section and hero accent',
    ],
    'about-pillar-connection' => [
        'title' => cms_section_label('Why we believe in play', 1),
        'category' => 'About',
        'fallback' => 'gallery/moments/moment-1.webp',
        'usage' => 'About page — photo row',
    ],
    'about-pillar-screen-free' => [
        'title' => cms_section_label('Why we believe in play', 2),
        'category' => 'About',
        'fallback' => 'gallery/moments/moment-2.webp',
        'usage' => 'About page — photo row',
    ],
    'about-gallery-spotlight' => [
        'title' => cms_section_label('See the joy in action', 1),
        'category' => 'About',
        'fallback' => 'services/game-festival/gallery-3.webp',
        'usage' => 'About page — photo row',
    ],
    'homepage-team-building' => [
        'title' => cms_section_label('Games & activities included', 3),
        'category' => 'Service Activity Cards',
        'fallback' => 'homepage/team-building.webp',
        'usage' => 'Not shown on the site at the moment',
    ],
    'homepage-strategy-games' => [
        'title' => cms_section_label('Games & activities included', 2),
        'category' => 'Service Activity Cards',
        'fallback' => 'homepage/strategy-games.webp',
        'usage' => 'Not shown on the site at the moment',
    ],
    'gallery-hero' => [
        'title' => cms_section_label('Hero', 1),
        'category' => 'Gallery',
        'fallback' => 'services/game-festival/slider-2.webp',
        'usage' => 'Gallery page (/gallery) — top photo',
    ],
    'branding-logo-light' => [
        'title' => cms_section_label('Site logo', 1),
        'category' => 'Branding',
        'fallback' => 'branding/logo-light.webp',
        'usage' => 'Header and footer — light background',
    ],
    'branding-logo-dark' => [
        'title' => cms_section_label('Site logo', 2),
        'category' => 'Branding',
        'fallback' => 'branding/logo-dark.webp',
        'usage' => 'Header and footer — dark background',
    ],
    'seo-og-default' => [
        'title' => cms_section_label('Social share preview', 1),
        'category' => 'SEO',
        'fallback' => 'seo/og-default.webp',
        'usage' => 'Default Open Graph / link preview image',
    ],
    'seo-social-preview' => [
        'title' => cms_section_label('Social share preview', 2),
        'category' => 'SEO',
        'fallback' => 'seo/social-preview.webp',
        'usage' => 'Dedicated social preview image',
    ],
];

$homeMomentFallbacks = [
    1 => 'services/wedding-or-haldi-games/gallery-3.webp',
    2 => 'gallery/event-gallery-1.webp',
    3 => 'services/traditional-games/gallery-4.webp',
    4 => 'gallery/moments/moment-2.webp',
    5 => 'gallery/event-gallery-4.webp',
];

for ($n = 1; $n <= 5; $n++) {
    $keys["homepage-moment-{$n}"] = [
        'title' => cms_section_label('From real events', $n),
        'category' => 'Homepage',
        'fallback' => $homeMomentFallbacks[$n],
        'usage' => "Home page (/) — From real events, photo {$n}",
    ];
}

$galleryFeaturedFallbacks = [
    1 => 'gallery/moments/moment-1.webp',
    2 => 'services/school-and-collage-event/slider-2.webp',
    3 => 'gallery/moments/moment-3.webp',
    4 => 'gallery/event-gallery-5.webp',
];

for ($n = 1; $n <= 4; $n++) {
    $keys["gallery-featured-{$n}"] = [
        'title' => cms_section_label('Featured moments', $n),
        'category' => 'Gallery',
        'fallback' => $galleryFeaturedFallbacks[$n],
        'usage' => 'Gallery page — photo grid, first photos',
    ];
}

$galleryEventFallbacks = [
    'gallery/event-gallery-1.webp',
    'services/corporate-games/slider-3.webp',
    'gallery/event-gallery-3.webp',
    'gallery/event-gallery-4.webp',
    'gallery/event-gallery-5.webp',
    'gallery/event-gallery-6.webp',
    'gallery/event-gallery-7.webp',
    'gallery/event-gallery-8.webp',
    'gallery/event-gallery-9.webp',
    'gallery/moments/moment-4.webp',
    'gallery/moments/moment-5.webp',
    'services/bollywood-games/slider-2.webp',
];

for ($n = 1; $n <= 12; $n++) {
    $keys["gallery-event-moment-{$n}"] = [
        'title' => cms_section_label('Event moments', $n),
        'category' => 'Gallery',
        'fallback' => $galleryEventFallbacks[$n - 1],
        'usage' => 'Gallery page — photo grid',
    ];
}

$galleryStoryFallbacks = [
    1 => 'gallery/moments/moment-2.webp',
    2 => 'services/school-and-collage-event/slider-1.webp',
    3 => 'services/game-festival/gallery-3.webp',
];

for ($n = 1; $n <= 3; $n++) {
    $keys["gallery-story-{$n}"] = [
        'title' => cms_section_label('Stories behind the photos', $n),
        'category' => 'Gallery',
        'fallback' => $galleryStoryFallbacks[$n],
        'usage' => 'Gallery page — Stories section',
    ];
}

return $keys;

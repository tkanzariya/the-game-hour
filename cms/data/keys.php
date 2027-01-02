<?php

/** Dashboard category cards (display order). */
function cms_dashboard_categories(): array
{
    return [
        ['id' => 'Homepage', 'label' => 'Homepage', 'icon' => '🏠'],
        ['id' => 'About', 'label' => 'About', 'icon' => 'ℹ️'],
        ['id' => 'Gallery', 'label' => 'Gallery', 'icon' => '📸'],
        ['id' => 'Service Activity Cards', 'label' => 'Service Activity Cards', 'icon' => '🎯'],
        ['id' => 'Birthday Games', 'label' => 'Birthday Games', 'icon' => '🎂'],
        ['id' => 'Corporate Games', 'label' => 'Corporate Games', 'icon' => '💼'],
        ['id' => 'Wedding Games', 'label' => 'Wedding / Haldi', 'icon' => '💒'],
        ['id' => 'School & College', 'label' => 'School & College', 'icon' => '🎓'],
        ['id' => 'Social Gatherings', 'label' => 'Social Gathering', 'icon' => '🎉'],
        ['id' => 'Game Festival', 'label' => 'Game Festival', 'icon' => '🎪'],
        ['id' => 'Bollywood Theme', 'label' => 'Bollywood Games', 'icon' => '🎬'],
        ['id' => 'Community Events', 'label' => 'Community Events', 'icon' => '🪔'],
        ['id' => 'Branding', 'label' => 'Branding', 'icon' => '✨'],
        ['id' => 'SEO', 'label' => 'SEO', 'icon' => '🔍'],
    ];
}

/** @return list<string> All filter categories */
function cms_filter_categories(): array
{
    return array_column(cms_dashboard_categories(), 'id');
}

/** Admin display label: section name + number (e.g. "Featured moments — 1"). */
function cms_section_label(string $section, int $index): string
{
    return $section . ' — ' . $index;
}

/** @return array<string, array{title: string, category: string, fallback?: string, usage?: string}> */
function cms_all_image_keys(): array
{
    static $registry = null;
    if ($registry !== null) {
        return $registry;
    }

    $keys = require __DIR__ . '/keys-base.php';

    $services = [
        'birthday-games' => ['label' => 'Birthday Games', 'category' => 'Birthday Games', 'page' => 'Birthday Games experience page'],
        'corporate-games' => ['label' => 'Corporate Games', 'category' => 'Corporate Games', 'page' => 'Corporate Games experience page'],
        'social-gathering-games' => ['label' => 'Social Gatherings', 'category' => 'Social Gatherings', 'page' => 'Social Gathering experience page'],
        'game-festival' => ['label' => 'Game Festival', 'category' => 'Game Festival', 'page' => 'Game Festival experience page'],
        'school-and-collage-event' => ['label' => 'School & College', 'category' => 'School & College', 'page' => 'School & College experience page'],
        'wedding-or-haldi-games' => ['label' => 'Wedding Games', 'category' => 'Wedding Games', 'page' => 'Wedding / Haldi experience page'],
        'traditional-games' => ['label' => 'Community Events', 'category' => 'Community Events', 'page' => 'Traditional Games experience page'],
        'bollywood-games' => ['label' => 'Bollywood Theme', 'category' => 'Bollywood Theme', 'page' => 'Bollywood Games experience page'],
    ];

    // Built-in photo for each service's home card and page top (mirrors SERVICE_LEAD_PHOTOS in src/data/image-keys.ts).
    $leadPhotos = [
        'birthday-games' => ['services/social-gathering-games/slider-1.webp', 'services/birthday-games/slider-1.webp'],
        'corporate-games' => ['services/corporate-games/slider-3.webp', 'services/corporate-games/slider-3.webp'],
        'social-gathering-games' => ['services/social-gathering-games/title-card.webp', 'services/social-gathering-games/slider-2.webp'],
        'game-festival' => ['services/game-festival/slider-3.webp', 'services/game-festival/slider-3.webp'],
        'school-and-collage-event' => ['services/school-and-collage-event/slider-2.webp', 'services/school-and-collage-event/slider-2.webp'],
        'wedding-or-haldi-games' => ['services/wedding-or-haldi-games/slider-3.webp', 'services/wedding-or-haldi-games/slider-3.webp'],
        'traditional-games' => ['services/traditional-games/gallery-2.webp', 'services/traditional-games/gallery-4.webp'],
        'bollywood-games' => ['services/bollywood-games/slider-1.webp', 'services/bollywood-games/slider-2.webp'],
    ];

    foreach ($services as $slug => $info) {
        [$tile, $hero] = $leadPhotos[$slug];
        $label = $info['label'];
        $cat = $info['category'];
        $page = $info['page'];
        $base = "services/{$slug}";

        $keys["{$slug}-title-card"] = [
            'title' => cms_section_label('Experiences for every celebration', 1),
            'category' => $cat,
            'fallback' => $tile,
            'usage' => "{$page} — home experience card",
        ];
        for ($n = 1; $n <= 3; $n++) {
            $own = "{$base}/slider-{$n}.webp";
            $keys["{$slug}-slider-{$n}"] = [
                'title' => cms_section_label('Hero', $n),
                'category' => $cat,
                'fallback' => $n === 1 ? $hero : ($own === $hero ? "{$base}/slider-1.webp" : $own),
                'usage' => $n === 1 ? "{$page} — top photo" : "{$page} — gallery photo",
            ];
        }
        for ($n = 1; $n <= 4; $n++) {
            $own = "{$base}/gallery-{$n}.webp";
            $keys["{$slug}-gallery-{$n}"] = [
                'title' => cms_section_label('See the energy in action', $n),
                'category' => $cat,
                'fallback' => $own === $hero ? "{$base}/slider-1.webp" : $own,
                'usage' => "{$page} — gallery grid photo {$n}",
            ];
        }
    }

    $registry = $keys;
    return $registry;
}

/** @return array{title: string, category: string, fallback?: string, usage?: string} */
function cms_key_meta(string $key): array
{
    static $registry = null;
    if ($registry === null) {
        $registry = cms_all_image_keys();
    }
    return $registry[$key] ?? ['title' => $key, 'category' => 'General', 'fallback' => '', 'usage' => 'Website'];
}

function cms_display_label(string $key, ?array $row = null): string
{
    $meta = cms_key_meta($key);
    if ($meta['title'] !== $key) {
        return $meta['title'];
    }
    if ($row && !empty($row['title'])) {
        return $row['title'];
    }
    return $key;
}

function cms_sync_registry_metadata(): void
{
    $registry = cms_all_image_keys();
    if (cms_dev_json_enabled()) {
        cms_dev_json_sync_registry_metadata($registry);
        return;
    }
    $stmt = cms_db()->prepare(
        'UPDATE images SET title = :title, category = :category WHERE image_key = :key',
    );
    foreach ($registry as $key => $meta) {
        $stmt->execute([
            'title' => $meta['title'],
            'category' => $meta['category'],
            'key' => $key,
        ]);
    }
}

/**
 * @param list<array<string, mixed>> $rows
 * @return list<array<string, mixed>>
 */
function cms_filter_library_rows(array $rows, string $category, string $search): array
{
    $search = strtolower(trim($search));

    return array_values(array_filter($rows, static function (array $row) use ($category, $search): bool {
        $key = (string) ($row['image_key'] ?? '');
        $meta = cms_key_meta($key);
        $label = cms_display_label($key, $row);
        $rowCategory = (string) ($row['category'] ?? $meta['category']);
        $usage = (string) ($meta['usage'] ?? '');

        if ($category !== '' && $rowCategory !== $category) {
            return false;
        }

        if ($search === '') {
            return true;
        }

        $haystack = strtolower($key . ' ' . $label . ' ' . $rowCategory . ' ' . $usage);
        return str_contains($haystack, $search);
    }));
}

function cms_library_query_string(string $category, string $search, string $msg = ''): string
{
    $params = [];
    if ($category !== '') {
        $params['category'] = $category;
    }
    if ($search !== '') {
        $params['q'] = $search;
    }
    if ($msg !== '') {
        $params['msg'] = $msg;
    }
    return $params === [] ? '' : '?' . http_build_query($params);
}

-- R.G.S.T crystal library — master reference data
--
-- Run AFTER schema.sql. Safe to re-run: existing rows are updated, not
-- duplicated, so you can pull in later revisions without losing your own edits
-- to rows you have not changed.
--
-- Sources
--   Faceted-gem values (R.I. / S.G. / hardness) follow the standard gemmological
--   table at gemstones-guide.com/Table-of-Hardness-S.G.-R.I.-of-Gemstones.html
--   Opaque and bead-market stones follow minerals.net reference data.
--
-- IMPORTANT: these are reference ranges for the SPECIES. They are a starting
-- point for the certificate, not a substitute for testing the actual specimen.
-- Every field stays editable in the admin form for exactly this reason.
--
-- On R.I. for opaque stones (`opaque = true`): a standard refractometer reads
-- only up to about 1.81, so stones above that limit — and opaque stones
-- generally — cannot be measured conventionally. The values here are the
-- literature figures for the species. Follow your own lab's convention when
-- printing them; the admin form warns you whenever an opaque stone is chosen.

alter table crystals add column if not exists category text;
alter table crystals add column if not exists opaque boolean default false;

insert into crystals
  (name, indian_name, ri, sg, hardness, default_colour, default_shape, category, opaque)
values
-- ─────────────────────────────────────────────────────── quartz family
  ('Clear Quartz',       'Sphatik',        '1.54-1.55', '2.65',      '7',      'Colourless',      'Beads', 'Quartz', false),
  ('Amethyst',           'Katela',         '1.53-1.55', '2.65',      '7',      'Purple',          'Beads', 'Quartz', false),
  ('Rose Quartz',        'Gulabi Sphatik', '1.54-1.55', '2.65',      '7',      'Pink',            'Beads', 'Quartz', false),
  ('Citrine',            'Sunela',         '1.53-1.55', '2.65',      '7',      'Yellow',          'Beads', 'Quartz', false),
  ('Smoky Quartz',       'Dhundhla Quartz','1.54-1.55', '2.65',      '7',      'Smoky Brown',     'Beads', 'Quartz', false),
  ('Green Aventurine',   'Hara Aventurine','1.54-1.55', '2.64-2.69', '7',      'Green',           'Beads', 'Quartz', false),
  ('Blue Aventurine',    NULL,             '1.54-1.55', '2.64-2.69', '7',      'Blue',            'Beads', 'Quartz', false),
  ('Tiger Eye',          'Sher Aankh',     '1.54-1.55', '2.64-2.71', '7',      'Golden Brown',    'Beads', 'Quartz', false),
  ('Red Tiger Eye',      NULL,             '1.54-1.55', '2.64-2.71', '7',      'Reddish Brown',   'Beads', 'Quartz', false),
  ('Blue Tiger Eye',     'Hawk Eye',       '1.54-1.55', '2.64-2.71', '7',      'Blue Grey',       'Beads', 'Quartz', false),
  ('Rutilated Quartz',   NULL,             '1.54-1.55', '2.65',      '7',      'Colourless/Gold', 'Beads', 'Quartz', false),
  ('Tourmalinated Quartz', NULL,           '1.54-1.55', '2.65',      '7',      'Colourless/Black','Beads', 'Quartz', false),
  ('Strawberry Quartz',  NULL,             '1.54-1.55', '2.65',      '7',      'Pinkish Red',     'Beads', 'Quartz', false),
  ('Prasiolite',         'Hara Amethyst',  '1.54-1.55', '2.65',      '7',      'Green',           'Beads', 'Quartz', false),
  ('Milky Quartz',       'Doodhiya Sphatik','1.54-1.55','2.65',      '7',      'White',           'Beads', 'Quartz', false),

-- ──────────────────────────────────────────── chalcedony / agate family
  ('Sulemani Hakik',     'Sulemani',       '1.53-1.54', '2.58-2.64', '7',      'Blackish Brown',  'Beads', 'Chalcedony', true),
  ('Black Hakik',        'Kala Hakik',     '1.53-1.54', '2.58-2.64', '7',      'Black',           'Beads', 'Chalcedony', true),
  ('Agate',              'Hakik',          '1.53-1.55', '2.60-2.65', '7',      'Banded',          'Beads', 'Chalcedony', true),
  ('Carnelian',          'Sulemani Lal',   '1.53-1.54', '2.58-2.64', '7',      'Orange Red',      'Beads', 'Chalcedony', true),
  ('Chalcedony',         NULL,             '1.53-1.54', '2.58-2.64', '7',      'Bluish White',    'Beads', 'Chalcedony', true),
  ('Onyx',               'Sang-e-Yashm',   '1.53-1.54', '2.58-2.64', '7',      'Black',           'Beads', 'Chalcedony', true),
  ('Sardonyx',           NULL,             '1.53-1.54', '2.58-2.64', '7',      'Banded Brown',    'Beads', 'Chalcedony', true),
  ('Bloodstone',         'Heliotrope',     '1.53-1.54', '2.58-2.64', '7',      'Green with Red',  'Beads', 'Chalcedony', true),
  ('Chrysoprase',        NULL,             '1.53-1.55', '2.58-2.64', '7',      'Apple Green',     'Beads', 'Chalcedony', true),
  ('Red Jasper',         'Lal Jasper',     '1.53-1.54', '2.58-2.64', '7',      'Red',             'Beads', 'Chalcedony', true),
  ('Picture Jasper',     NULL,             '1.53-1.54', '2.58-2.64', '7',      'Brown Banded',    'Beads', 'Chalcedony', true),
  ('Dalmatian Jasper',   NULL,             '1.53-1.54', '2.58-2.64', '6.5-7',  'White with Black','Beads', 'Chalcedony', true),
  ('Mookaite Jasper',    NULL,             '1.53-1.54', '2.58-2.64', '6.5-7',  'Mustard Red',     'Beads', 'Chalcedony', true),
  ('Moss Agate',         NULL,             '1.53-1.54', '2.58-2.64', '7',      'Green Inclusions','Beads', 'Chalcedony', true),
  ('Botswana Agate',     NULL,             '1.53-1.54', '2.58-2.64', '7',      'Grey Banded',     'Beads', 'Chalcedony', true),
  ('Blue Lace Agate',    NULL,             '1.53-1.54', '2.58-2.64', '7',      'Pale Blue',       'Beads', 'Chalcedony', true),
  ('Flint',              NULL,             '1.53-1.54', '2.58-2.64', '7',      'Grey',            'Beads', 'Chalcedony', true),

-- ─────────────────────────────────────────────────────── beryl family
  ('Emerald',            'Panna',          '1.56-1.60', '2.67-2.78', '7.5-8',  'Green',           'Faceted', 'Beryl', false),
  ('Aquamarine',         'Beruj',          '1.57-1.58', '2.68-2.80', '7.5-8',  'Light Blue',      'Faceted', 'Beryl', false),
  ('Morganite',          NULL,             '1.58-1.59', '2.71-2.90', '7.5-8',  'Pink',            'Faceted', 'Beryl', false),
  ('Heliodor',           NULL,             '1.57-1.60', '2.63-2.91', '7.5-8',  'Golden Yellow',   'Faceted', 'Beryl', false),
  ('Goshenite',          NULL,             '1.57-1.60', '2.63-2.91', '7.5-8',  'Colourless',      'Faceted', 'Beryl', false),
  ('Red Beryl',          NULL,             '1.57-1.60', '2.63-2.91', '7.5-8',  'Red',             'Faceted', 'Beryl', false),

-- ───────────────────────────────────────────────────── corundum family
  ('Ruby',               'Manik',          '1.757-1.779','3.96-4.05','9',      'Red',             'Faceted', 'Corundum', false),
  ('Blue Sapphire',      'Neelam',         '1.757-1.779','3.96-4.05','9',      'Blue',            'Faceted', 'Corundum', false),
  ('Yellow Sapphire',    'Pukhraj',        '1.757-1.779','3.96-4.05','9',      'Yellow',          'Faceted', 'Corundum', false),
  ('White Sapphire',     'Safed Pukhraj',  '1.757-1.779','3.96-4.05','9',      'Colourless',      'Faceted', 'Corundum', false),
  ('Pink Sapphire',      NULL,             '1.757-1.779','3.96-4.05','9',      'Pink',            'Faceted', 'Corundum', false),
  ('Padparadscha Sapphire', NULL,          '1.757-1.779','3.96-4.05','9',      'Pinkish Orange',  'Faceted', 'Corundum', false),
  ('Star Ruby',          'Sitara Manik',   '1.757-1.779','3.96-4.05','9',      'Red',             'Cabochon','Corundum', false),
  ('Star Sapphire',      'Sitara Neelam',  '1.757-1.779','3.96-4.05','9',      'Blue',            'Cabochon','Corundum', false),

-- ─────────────────────────────────────────────────────── garnet family
  ('Garnet',             'Gomed Lal',      '1.73-1.76', '3.50-4.30', '6.5-7.5','Deep Red',        'Beads', 'Garnet', false),
  ('Almandine Garnet',   NULL,             '1.75-1.83', '3.50-4.30', '6.5-7.5','Purplish Red',    'Faceted','Garnet', false),
  ('Pyrope Garnet',      NULL,             '1.73-1.76', '3.50-4.30', '6.5-7.5','Blood Red',       'Faceted','Garnet', false),
  ('Hessonite',          'Gomed',          '1.73-1.76', '3.50-4.30', '6.5-7.5','Honey Brown',     'Faceted','Garnet', false),
  ('Spessartine Garnet', NULL,             '1.79-1.81', '3.50-4.30', '6.5-7.5','Orange',          'Faceted','Garnet', false),
  ('Rhodolite Garnet',   NULL,             '1.74-1.77', '3.50-4.30', '6.5-7.5','Rose Red',        'Faceted','Garnet', false),
  ('Tsavorite Garnet',   NULL,             '1.739-1.744','3.50-4.30','6.5-7.5','Green',           'Faceted','Garnet', false),
  ('Demantoid Garnet',   NULL,             '1.880-1.900','3.50-4.30','6.5-7.5','Green',           'Faceted','Garnet', false),
  ('Grossular Garnet',   NULL,             '1.73-1.76', '3.50-4.30', '6.5-7.5','Green/Yellow',    'Faceted','Garnet', false),

-- ──────────────────────────────────────────────────────── tourmaline
  ('Black Tourmaline',   'Kala Tourmaline','1.62-1.64', '3.03-3.25', '7-7.5',  'Black',           'Beads', 'Tourmaline', true),
  ('Tourmaline',         NULL,             '1.603-1.655','3.03-3.25','7-7.5',  'Multi',           'Faceted','Tourmaline', false),
  ('Rubellite',          NULL,             '1.61-1.64', '3.03-3.25', '7-7.5',  'Pink Red',        'Faceted','Tourmaline', false),
  ('Indicolite',         NULL,             '1.61-1.64', '3.03-3.25', '7-7.5',  'Blue',            'Faceted','Tourmaline', false),
  ('Watermelon Tourmaline', NULL,          '1.61-1.65', '3.03-3.25', '7-7.5',  'Pink and Green',  'Faceted','Tourmaline', false),

-- ────────────────────────────────────────────────────── feldspar group
  ('Moonstone',          'Chandrakant',    '1.518-1.526','2.55-2.76','6-6.5',  'White Sheen',     'Beads', 'Feldspar', false),
  ('Rainbow Moonstone',  NULL,             '1.518-1.526','2.55-2.76','6-6.5',  'White Blue Flash','Beads', 'Feldspar', false),
  ('Black Moonstone',    NULL,             '1.518-1.526','2.55-2.76','6-6.5',  'Dark Grey',       'Beads', 'Feldspar', false),
  ('Labradorite',        NULL,             '1.560-1.572','2.55-2.76','6-6.5',  'Grey with Flash', 'Beads', 'Feldspar', false),
  ('Larvikite',          'Black Labradorite','1.56-1.57','2.68-2.72','6-6.5',  'Dark Grey',       'Beads', 'Feldspar', true),
  ('Amazonite',          NULL,             '1.518-1.526','2.55-2.76','6-6.5',  'Blue Green',      'Beads', 'Feldspar', true),
  ('Sunstone',           'Suryakant',      '1.560-1.572','2.55-2.76','6-6.5',  'Orange Sheen',    'Beads', 'Feldspar', false),

-- ─────────────────────────────────────────────────── opaque / bead market
  ('Pyrite',             'Sona Makkhi',    '1.81',      '4.90-5.20', '6-6.5',  'Metallic Gold',   'Beads', 'Sulphide', true),
  ('Hematite',           'Kaali Dhatu',    '2.94-3.22', '5.26',      '5-6',    'Metallic Grey',   'Beads', 'Oxide',    true),
  ('Magnetite',          NULL,             '2.42',      '5.17',      '5.5-6.5','Black',           'Beads', 'Oxide',    true),
  ('Lava Stone',         'Lava',           '1.54-1.55', '2.65',      '5-6',    'Black',           'Beads', 'Volcanic', true),
  ('Obsidian',           NULL,             '1.48-1.51', '2.35-2.60', '5-5.5',  'Black',           'Beads', 'Volcanic', true),
  ('Snowflake Obsidian', NULL,             '1.48-1.51', '2.35-2.60', '5-5.5',  'Black with White','Beads', 'Volcanic', true),
  ('Mahogany Obsidian',  NULL,             '1.48-1.51', '2.35-2.60', '5-5.5',  'Brown Black',     'Beads', 'Volcanic', true),
  ('Apache Tear',        NULL,             '1.48-1.51', '2.35-2.60', '5-5.5',  'Smoky Black',     'Beads', 'Volcanic', true),
  ('Lapis Lazuli',       'Lajward',        '1.50-1.55', '2.70-2.90', '5-5.5',  'Deep Blue',       'Beads', 'Rock',     true),
  ('Sodalite',           NULL,             '1.48-1.49', '2.15-2.35', '5.5-6',  'Royal Blue',      'Beads', 'Silicate', true),
  ('Malachite',          NULL,             '1.65-1.90', '3.60-4.05', '3.5-4',  'Green Banded',    'Beads', 'Carbonate',true),
  ('Azurite',            NULL,             '1.72-1.84', '3.70-3.90', '3.5-4',  'Deep Blue',       'Beads', 'Carbonate',true),
  ('Rhodonite',          NULL,             '1.71-1.75', '3.40-3.70', '5.5-6.5','Pink with Black', 'Beads', 'Silicate', true),
  ('Rhodochrosite',      NULL,             '1.60-1.82', '3.40-3.70', '3.5-4',  'Pink Banded',     'Beads', 'Carbonate',true),
  ('Unakite',            NULL,             '1.53-1.56', '2.60-3.20', '6-7',    'Green and Pink',  'Beads', 'Rock',     true),
  ('Howlite',            NULL,             '1.58-1.59', '2.53-2.59', '3.5',    'White with Grey', 'Beads', 'Borate',   true),
  ('Turquoise',          'Firoza',         '1.61-1.65', '2.60-2.80', '5-6',    'Sky Blue',        'Beads', 'Phosphate',true),
  ('Selenite',           NULL,             '1.52-1.53', '2.30-2.35', '2',      'White',           'Beads', 'Sulphate', true),
  ('Fluorite',           NULL,             '1.434',     '3.00-3.25', '4',      'Multi',           'Beads', 'Halide',   false),
  ('Rainbow Fluorite',   NULL,             '1.434',     '3.00-3.25', '4',      'Purple Green',    'Beads', 'Halide',   false),
  ('Serpentine',         NULL,             '1.55-1.57', '2.44-2.62', '2.5-5.5','Green',           'Beads', 'Silicate', true),
  ('Kyanite',            NULL,             '1.71-1.73', '3.53-3.70', '4.5-7',  'Blue',            'Beads', 'Silicate', false),
  ('Apatite',            NULL,             '1.63-1.64', '3.16-3.23', '5',      'Blue Green',      'Beads', 'Phosphate',false),
  ('Angelite',           NULL,             '1.57-1.61', '2.90-2.98', '3.5',    'Pale Blue',       'Beads', 'Sulphate', true),
  ('Amber',              'Kaharuba',       '1.54',      '1.05-1.10', '2-2.5',  'Golden',          'Beads', 'Organic',  false),
  ('Jet',                NULL,             '1.64-1.68', '1.30-1.35', '2.5-4',  'Black',           'Beads', 'Organic',  true),
  ('Coral',              'Moonga',         '1.49-1.66', '2.60-2.70', '3-4',    'Red',             'Beads', 'Organic',  true),
  ('Pearl',              'Moti',           '1.53-1.68', '2.60-2.85', '2.5-4.5','White',           'Beads', 'Organic',  true),
  ('Shell / Mother of Pearl', 'Seep',      '1.53-1.68', '2.60-2.85', '2.5-4.5','White Iridescent','Beads', 'Organic',  true),

-- ─────────────────────────────────────────────────────── jade & others
  ('Jade (Jadeite)',     'Yashm',          '1.64-1.667','3.30-3.38', '6.5-7',  'Green',           'Beads', 'Jade',     true),
  ('Jade (Nephrite)',    'Yashm',          '1.60-1.641','2.90-3.10', '6-6.5',  'Green',           'Beads', 'Jade',     true),
  ('Peridot',            'Zabarjad',       '1.635-1.690','3.22-3.45','6.5-7',  'Olive Green',     'Faceted','Olivine', false),
  ('Topaz',              'Sunehla',        '1.607-1.627','3.50-3.60','8',      'Colourless',      'Faceted','Topaz',   false),
  ('Blue Topaz',         NULL,             '1.607-1.627','3.50-3.60','8',      'Blue',            'Faceted','Topaz',   false),
  ('Imperial Topaz',     NULL,             '1.607-1.627','3.50-3.60','8',      'Golden Orange',   'Faceted','Topaz',   false),
  ('Spinel',             NULL,             '1.712-1.717','3.58-4.06','8',      'Red',             'Faceted','Spinel',  false),
  ('Zircon',             'Jarkan',         '1.777-1.987','4.60-4.70','7.5',    'Colourless',      'Faceted','Zircon',  false),
  ('Chrysoberyl',        'Lehsunia',       '1.746-1.755','3.68-3.78','8.5',    'Yellow Green',    'Faceted','Chrysoberyl', false),
  ('Cat''s Eye',         'Lehsunia',       '1.746-1.755','3.68-3.78','8.5',    'Honey with Eye',  'Cabochon','Chrysoberyl', false),
  ('Alexandrite',        NULL,             '1.746-1.755','3.68-3.78','8.5',    'Colour Change',   'Faceted','Chrysoberyl', false),
  ('Diamond',            'Heera',          '2.417',     '3.51',      '10',     'Colourless',      'Faceted','Diamond', false),
  ('Iolite',             'Kaka Neeli',     '1.53-1.55', '2.57-2.61', '7-7.5',  'Violet Blue',     'Faceted','Cordierite', false),
  ('Tanzanite',          NULL,             '1.69-1.70', '3.10-3.38', '6-7',    'Violet Blue',     'Faceted','Zoisite', false),
  ('Opal',               'Doodhiya Patthar','1.44-1.46','1.98-2.25', '5.5-6.5','White Play',      'Cabochon','Opal',   false),
  ('Fire Opal',          NULL,             '1.43-1.46', '1.98-2.25', '5.5-6.5','Orange',          'Cabochon','Opal',   false),
  ('Black Opal',         NULL,             '1.44-1.46', '1.98-2.25', '5.5-6.5','Black Play',      'Cabochon','Opal',   false),
  ('Moldavite',          NULL,             '1.48-1.51', '2.32-2.38', '5.5-7',  'Bottle Green',    'Raw / Rough','Tektite', false),
  ('Charoite',           NULL,             '1.55-1.56', '2.54-2.68', '5-6',    'Purple Swirled',  'Beads', 'Silicate', true),
  ('Larimar',            NULL,             '1.62-1.64', '2.74-2.90', '4.5-5',  'Sky Blue',        'Beads', 'Silicate', true),
  ('Sugilite',           NULL,             '1.607-1.610','2.74-2.80','5.5-6.5','Purple',          'Beads', 'Silicate', true),
  ('Prehnite',           NULL,             '1.61-1.64', '2.80-2.95', '6-6.5',  'Pale Green',      'Beads', 'Silicate', false),
  ('Aragonite',          NULL,             '1.53-1.68', '2.93-2.95', '3.5-4',  'Sandy Brown',     'Beads', 'Carbonate',true),
  ('Calcite',            NULL,             '1.49-1.66', '2.69-2.72', '3',      'Honey',           'Beads', 'Carbonate',false),
  ('Chrysocolla',        NULL,             '1.57-1.63', '2.00-2.45', '2-4',    'Blue Green',      'Beads', 'Silicate', true),
  ('Epidote',            NULL,             '1.72-1.78', '3.30-3.60', '6-7',    'Dark Green',      'Beads', 'Silicate', true),
  ('Garnierite',         NULL,             '1.56-1.57', '2.30-2.80', '2-4',    'Apple Green',     'Beads', 'Silicate', true),
  ('Vesuvianite',        NULL,             '1.700-1.725','3.32-3.47','6-7',    'Green',           'Beads', 'Silicate', false),
  ('Scolecite',          NULL,             '1.51-1.52', '2.16-2.40', '5-5.5',  'White',           'Beads', 'Zeolite',  false),
  ('Pietersite',         NULL,             '1.54-1.55', '2.64-2.71', '6.5-7',  'Blue Gold Storm', 'Beads', 'Quartz',   true),
  ('Shungite',           NULL,             NULL,        '1.90-2.10', '3.5-4',  'Black',           'Beads', 'Carbon',   true),
  ('Nuummite',           NULL,             '1.63-1.68', '3.20-3.40', '5.5-6',  'Black Iridescent','Beads', 'Silicate', true),
  ('Septarian',          NULL,             '1.49-1.66', '2.60-2.80', '3-4',    'Yellow Brown',    'Beads', 'Rock',     true),
  ('Bronzite',           NULL,             '1.67-1.73', '3.20-3.40', '5-6',    'Bronze Brown',    'Beads', 'Silicate', true),
  ('Golden Sheen Obsidian', NULL,          '1.48-1.51', '2.35-2.60', '5-5.5',  'Black Gold Sheen','Beads', 'Volcanic', true),
  ('Blue Goldstone',     NULL,             '1.50-1.55', '2.50-2.80', '5-6',    'Blue with Sparkle','Beads','Man-made', true),
  ('Goldstone',          NULL,             '1.50-1.55', '2.50-2.80', '5-6',    'Brown with Sparkle','Beads','Man-made',true)

on conflict (name) do update set
  indian_name    = excluded.indian_name,
  ri             = excluded.ri,
  sg             = excluded.sg,
  hardness       = excluded.hardness,
  default_colour = excluded.default_colour,
  default_shape  = excluded.default_shape,
  category       = excluded.category,
  opaque         = excluded.opaque;

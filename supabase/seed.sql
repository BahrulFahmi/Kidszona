-- Data awal: kategori menu, tema mingguan (tiap Sabtu 06:00 WIB), dan contoh konten.
-- Aset memakai path /content/* dari folder public. Konten baru sebaiknya diunggah lewat Panel Admin.

insert into playground_categories (slug, name, icon, engine, color, sort_order) values
  ('menggambar', 'Menggambar', 'Brush', 'drawing', '#2EC4B6', 10),
  ('mewarnai', 'Mewarnai', 'Palette', 'coloring', '#FF5D8F', 20),
  ('menulis', 'Menulis', 'PenLine', 'writing', '#8338EC', 30),
  ('memori', 'Game Memori', 'Layers', 'memory', '#FF8A3D', 40),
  ('puzzle', 'Puzzle', 'Puzzle', 'puzzle', '#52B788', 50)
on conflict (slug) do nothing;

insert into playground_themes (slug, title, tagline, emoji, color, publish_at) values
  ('pekan-01-dinosaurus', 'Petualangan Dinosaurus', 'Jelajahi zaman purba', '🦖', '#52B788', '2026-11-28 06:00+07'),
  ('pekan-02-bawah-laut', 'Dunia Bawah Laut', 'Menyelam bersama ikan', '🐠', '#2EC4B6', '2026-12-05 06:00+07'),
  ('pekan-03-luar-angkasa', 'Luar Angkasa', 'Meluncur ke bintang', '🚀', '#8338EC', '2026-12-12 06:00+07')
on conflict (slug) do nothing;

insert into playground_activities (title, category, theme_slug, age_group, thumbnail_url, config, is_premium, publish_at) values
  ('Kanvas Bebas', 'menggambar', null, 'all', '/content/blank.svg', '{}', false, '2026-11-01 00:00+07'),
  ('Kartu Ucapan', 'menggambar', null, 'all', '/content/frame-card.svg', '{"template_url":"/content/frame-card.svg"}', true, '2026-11-01 00:00+07'),
  ('T-Rex Ceria', 'mewarnai', 'pekan-01-dinosaurus', '3-5', '/content/dino.svg', '{"svg_url":"/content/dino.svg"}', false, '2026-11-28 06:00+07'),
  ('Ikan Badut', 'mewarnai', 'pekan-02-bawah-laut', '3-5', '/content/fish.svg', '{"svg_url":"/content/fish.svg"}', false, '2026-12-05 06:00+07'),
  ('Roket Antariksa', 'mewarnai', 'pekan-03-luar-angkasa', '3-5', '/content/rocket.svg', '{"svg_url":"/content/rocket.svg"}', false, '2026-12-12 06:00+07'),
  ('Huruf A–E', 'menulis', null, '3-5', '/content/write-abc.svg', '{"items":["A","B","C","D","E"]}', false, '2026-11-01 00:00+07'),
  ('Angka 1–5', 'menulis', null, '3-5', '/content/write-123.svg', '{"items":["1","2","3","4","5"]}', false, '2026-11-01 00:00+07'),
  ('Kata Pertamaku', 'menulis', null, '6-9', '/content/write-abc.svg', '{"items":["IBU","AYAH","BOLA","IKAN"]}', true, '2026-11-01 00:00+07'),
  ('Memori Hewan Purba', 'memori', 'pekan-01-dinosaurus', 'all', '🦕',
   '{"levels":[4,8,12],"items":[{"emoji":"🦖","name":"T-Rex"},{"emoji":"🦕","name":"Brontosaurus"},{"emoji":"🥚","name":"Telur"},{"emoji":"🌋","name":"Gunung berapi"},{"emoji":"🌿","name":"Daun"},{"emoji":"🦴","name":"Tulang"}]}', false, '2026-11-28 06:00+07'),
  ('Memori Laut', 'memori', 'pekan-02-bawah-laut', 'all', '🐙',
   '{"levels":[4,8,12],"items":[{"emoji":"🐠","name":"Ikan"},{"emoji":"🐙","name":"Gurita"},{"emoji":"🦀","name":"Kepiting"},{"emoji":"🐢","name":"Penyu"},{"emoji":"🐳","name":"Paus"},{"emoji":"🐚","name":"Kerang"}]}', false, '2026-12-05 06:00+07'),
  ('Lembah Dino', 'puzzle', 'pekan-01-dinosaurus', '3-5', '/content/dino-scene.svg', '{"image_url":"/content/dino-scene.svg","grid_size":2}', false, '2026-11-28 06:00+07'),
  ('Terumbu Karang', 'puzzle', 'pekan-02-bawah-laut', '6-9', '/content/sea-scene.svg', '{"image_url":"/content/sea-scene.svg","grid_size":3}', true, '2026-12-05 06:00+07');

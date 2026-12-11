-- Kategori baru: Cerita Anak & Mengenal (hewan, buah, sayur, kendaraan)
alter table public.playground_categories drop constraint if exists playground_categories_engine_check;
alter table public.playground_categories add constraint playground_categories_engine_check check (engine in ('drawing','coloring','writing','memory','puzzle','story','flashcard'));
insert into public.playground_categories (slug, name, icon, engine, color, sort_order, is_active) values
  ('cerita', 'Cerita Anak', 'BookHeart', 'story', '#FF5D8F', 5, true),
  ('mengenal', 'Mengenal', 'PawPrint', 'flashcard', '#4CC9F0', 6, true)
on conflict (slug) do nothing;
insert into public.playground_subcategories (category, name, emoji, sort_order) values
  ('cerita', 'Dongeng Hewan', '🐰', 10),
  ('cerita', 'Kebiasaan Baik', '🪥', 20),
  ('mengenal', 'Hewan', '🐾', 10),
  ('mengenal', 'Buah', '🍎', 20),
  ('mengenal', 'Sayur', '🥕', 30),
  ('mengenal', 'Kendaraan', '🚌', 40)
on conflict (category, name) do nothing;
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Kelinci yang Suka Berbagi', 'cerita', s.id, 'all', '🐰', '{"pages": [{"image": "🐰🥕", "text": "Di tepi hutan, tinggal seekor kelinci kecil bernama Kiki."}, {"image": "🥕🥕🥕", "text": "Suatu pagi, Kiki menemukan banyak sekali wortel di kebun."}, {"image": "🐿️😢", "text": "Di jalan pulang, Kiki melihat Tupai sedang sedih. Perutnya lapar."}, {"image": "🐰🤝🐿️", "text": "Kiki tersenyum dan memberi Tupai dua buah wortel."}, {"image": "🦔🐢🐦", "text": "Landak, Kura-kura, dan Burung juga datang. Kiki berbagi dengan semuanya."}, {"image": "🎉🥕😊", "text": "Mereka makan bersama sambil tertawa. Kiki merasa sangat bahagia."}], "moral": "Berbagi membuat hati senang."}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'cerita' and s.name = 'Dongeng Hewan'
  and not exists (select 1 from public.playground_activities a where a.title = 'Kelinci yang Suka Berbagi' and a.category = 'cerita');
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Pagi Ceria Dino', 'cerita', s.id, '3-5', '🦖', '{"pages": [{"image": "🦖😴⏰", "text": "Kring kring! Jam berbunyi. Dino bangun dari tempat tidur."}, {"image": "🛏️✨", "text": "Dino merapikan selimut dan bantalnya sendiri."}, {"image": "🪥😁", "text": "Lalu Dino menggosok gigi. Sikat atas, sikat bawah, bersih!"}, {"image": "🛁🫧", "text": "Byur! Dino mandi dengan sabun wangi."}, {"image": "🍳🥛", "text": "Dino sarapan telur dan susu supaya kuat."}, {"image": "🎒👋", "text": "Dino memakai tas dan berpamitan. Siap berangkat sekolah!"}], "moral": "Kebiasaan baik dimulai dari pagi hari."}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'cerita' and s.name = 'Kebiasaan Baik'
  and not exists (select 1 from public.playground_activities a where a.title = 'Pagi Ceria Dino' and a.category = 'cerita');
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Bulan Ingin Bermain', 'cerita', s.id, 'all', '🌙', '{"pages": [{"image": "🌙⭐", "text": "Setiap malam, Bulan bersinar sendirian di langit."}, {"image": "🌙❓", "text": "Bulan bertanya, siapa yang mau bermain denganku?"}, {"image": "⭐⭐⭐", "text": "Bintang-bintang kecil berkelip dan berkata, kami mau!"}, {"image": "🌙🦉", "text": "Burung hantu ikut terbang dan bernyanyi huu huu."}, {"image": "🌙😴🏠", "text": "Malam itu langit ramai dan ceria. Semua anak tidur nyenyak."}], "moral": "Teman membuat malam jadi hangat."}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'cerita' and s.name = 'Dongeng Hewan'
  and not exists (select 1 from public.playground_activities a where a.title = 'Bulan Ingin Bermain' and a.category = 'cerita');
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Hewan di Peternakan', 'mengenal', s.id, 'all', '🐄', '{"items": [{"emoji": "🐄", "name": "Sapi", "sound": "Mooo!", "fact": "Sapi memberi kita susu."}, {"emoji": "🐔", "name": "Ayam", "sound": "Petok petok!", "fact": "Ayam bertelur setiap hari."}, {"emoji": "🐐", "name": "Kambing", "sound": "Mbeeek!", "fact": "Kambing suka makan rumput."}, {"emoji": "🦆", "name": "Bebek", "sound": "Kwek kwek!", "fact": "Bebek pandai berenang."}, {"emoji": "🐴", "name": "Kuda", "sound": "Hiiih!", "fact": "Kuda bisa berlari sangat cepat."}, {"emoji": "🐑", "name": "Domba", "sound": "Mbeee!", "fact": "Bulu domba dibuat menjadi benang wol."}]}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'mengenal' and s.name = 'Hewan'
  and not exists (select 1 from public.playground_activities a where a.title = 'Hewan di Peternakan' and a.category = 'mengenal');
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Hewan Hutan', 'mengenal', s.id, 'all', '🦁', '{"items": [{"emoji": "🦁", "name": "Singa", "sound": "Aummm!", "fact": "Singa disebut raja hutan."}, {"emoji": "🐘", "name": "Gajah", "sound": "Prrooot!", "fact": "Gajah punya belalai yang panjang."}, {"emoji": "🦒", "name": "Jerapah", "fact": "Jerapah punya leher paling panjang."}, {"emoji": "🐒", "name": "Monyet", "sound": "Uuk aak!", "fact": "Monyet suka memanjat pohon dan makan pisang."}, {"emoji": "🐯", "name": "Harimau", "sound": "Grrr!", "fact": "Harimau punya belang hitam."}, {"emoji": "🦓", "name": "Zebra", "fact": "Zebra berwarna hitam dan putih."}]}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'mengenal' and s.name = 'Hewan'
  and not exists (select 1 from public.playground_activities a where a.title = 'Hewan Hutan' and a.category = 'mengenal');
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Buah-buahan', 'mengenal', s.id, 'all', '🍎', '{"items": [{"emoji": "🍎", "name": "Apel", "fact": "Apel rasanya manis dan renyah."}, {"emoji": "🍌", "name": "Pisang", "fact": "Pisang berwarna kuning saat matang."}, {"emoji": "🍊", "name": "Jeruk", "fact": "Jeruk banyak mengandung vitamin C."}, {"emoji": "🍉", "name": "Semangka", "fact": "Semangka segar dan banyak airnya."}, {"emoji": "🍇", "name": "Anggur", "fact": "Anggur tumbuh bergerombol."}, {"emoji": "🍓", "name": "Stroberi", "fact": "Stroberi berwarna merah dengan biji kecil di kulitnya."}, {"emoji": "🥭", "name": "Mangga", "fact": "Mangga harum dan manis."}, {"emoji": "🍍", "name": "Nanas", "fact": "Nanas punya mahkota daun di atasnya."}]}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'mengenal' and s.name = 'Buah'
  and not exists (select 1 from public.playground_activities a where a.title = 'Buah-buahan' and a.category = 'mengenal');
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Sayuran Sehat', 'mengenal', s.id, 'all', '🥕', '{"items": [{"emoji": "🥕", "name": "Wortel", "fact": "Wortel baik untuk mata."}, {"emoji": "🥦", "name": "Brokoli", "fact": "Brokoli seperti pohon kecil."}, {"emoji": "🌽", "name": "Jagung", "fact": "Biji jagung berwarna kuning."}, {"emoji": "🍅", "name": "Tomat", "fact": "Tomat berwarna merah dan berair."}, {"emoji": "🍆", "name": "Terong", "fact": "Terong berwarna ungu."}, {"emoji": "🥬", "name": "Sawi", "fact": "Sawi adalah sayuran hijau."}]}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'mengenal' and s.name = 'Sayur'
  and not exists (select 1 from public.playground_activities a where a.title = 'Sayuran Sehat' and a.category = 'mengenal');
insert into public.playground_activities (title, category, subcategory_id, age_group, thumbnail_url, config, is_premium, publish_at)
select 'Kendaraan di Sekitar Kita', 'mengenal', s.id, 'all', '🚌', '{"items": [{"emoji": "🚗", "name": "Mobil", "sound": "Tin tin!", "fact": "Mobil punya empat roda."}, {"emoji": "🚌", "name": "Bus", "sound": "Tin tin!", "fact": "Bus bisa membawa banyak orang."}, {"emoji": "🚆", "name": "Kereta", "sound": "Tut tut!", "fact": "Kereta berjalan di atas rel."}, {"emoji": "✈️", "name": "Pesawat", "sound": "Ngeeeng!", "fact": "Pesawat terbang tinggi di langit."}, {"emoji": "🚢", "name": "Kapal", "sound": "Tuuut!", "fact": "Kapal berlayar di laut."}, {"emoji": "🚲", "name": "Sepeda", "sound": "Kring kring!", "fact": "Sepeda dikayuh dengan kaki."}, {"emoji": "🚑", "name": "Ambulans", "sound": "Nguing nguing!", "fact": "Ambulans membawa orang sakit ke rumah sakit."}]}'::jsonb, false, now()
from public.playground_subcategories s
where s.category = 'mengenal' and s.name = 'Kendaraan'
  and not exists (select 1 from public.playground_activities a where a.title = 'Kendaraan di Sekitar Kita' and a.category = 'mengenal');

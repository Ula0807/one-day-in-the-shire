# Происхождение ресурсов версии 0.3

## Материалы

Все семь наборов взяты из [Poly Haven](https://polyhaven.com/license) по [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Файлы загружены через API Poly Haven в разрешении 1K, сверены с опубликованными MD5, уменьшены и перекодированы в WebP. Они поставляются с игрой в `public/materials`. Во время игры запросов к Poly Haven нет.

| Набор | Автор | Файлы WebP |
| --- | --- | --- |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | grass-c |
| [Park Dirt](https://polyhaven.com/a/park_dirt) | Christopher Melani | earth-c, earth-n |
| [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | Rob Tuytel | bark-c, bark-n |
| [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) | Dimitrios Savva | wood-c, wood-n, wood-r, wood-a |
| [Clay Plaster](https://polyhaven.com/a/clay_plaster) | Amal Kumar | wall-c, wall-n |
| [Rock Wall](https://polyhaven.com/a/rock_wall) | Charlotte Baglioni (съёмка), Dario Barresi (обработка) | stone-c, stone-n |
| [Medieval Red Brick](https://polyhaven.com/a/medieval_red_brick) | Rob Tuytel | brick-c |

Суффикс c означает цвет поверхности, n — нормали OpenGL, r — шероховатость, a — затенение углублений. Цветовые карты используют sRGB. Карты данных читаются без цветового преобразования.

## Оригинальная графика

Атлас `plants.webp` нарисован процедурно для проекта. В нём шесть участков с листвой, травой, папоротником, ромашками, лиловыми соцветиями и красно-жёлтыми цветами. Модели домов, предметов, деревьев, героини и рельеф, маска дорожек, вода, облака, дым и значки создаются кодом проекта. Внешние модели, HDRI и скачиваемые шрифты не используются.

## Новые ресурсы 0.3

Жители, пони, овечки, куры и находки собраны из оригинальной геометрии в `src/figures.js` и `src/models.js`. Расцветка по вершинам и анимация костей заданы кодом. Сумочка и пять иконок нарисованы в SVG в `src/icons.js`. Имена жителей, дизайн одежды, маршруты и реплики созданы для проекта. Из фильмов и сторонних игр графика, голоса и модели не извлекались. Новых сторонних файлов, включая GLB, нет. Снимки в docs/live получены в собственной сцене в Chromium.

## Программные компоненты

[Three.js](https://github.com/mrdoob/three.js) и BufferGeometryUtils распространяются по MIT. [Текст лицензии](public/THREE-LICENSE.txt) включён в сборку. [Vite](https://github.com/vitejs/vite) используется для разработки и сборки по лицензии MIT. Версии зависимостей закреплены в package-lock.json.

## Образы персонажей 0.4

Шесть моделей созданы в Three.js по двум иллюстрациям, предоставленным автором игры. Геометрия лиц, волос и костюмов, скелеты и атлас ткани с волосами генерируются локально в `src/hobbits.js`. В игру и репозиторий входят модели в виде кода и снимки игрового рендера.

## Иконки инвентаря

Изображения в `public/icons` предоставлены автором игры. В 0.6.1 из файла `flowers.png` подготовлены прозрачные PNG ромашки, мака и лаванды. Исходные 16 WebP сохранены без изменений.

## Звук 0.7

В `public/audio` сохранены без перекодирования 22 файла из авторского архива `Shire_Complete_Audio.zip`. По сведениям из `SOURCES.txt`, четыре композиции созданы в Suno, а четыре фоновые записи и 14 коротких эффектов синтезированы специально для проекта. Тариф Suno и права на коммерческое использование независимо не проверялись.

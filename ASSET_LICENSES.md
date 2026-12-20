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

## Прототип Ульяны 0.9

Для игры созданы оригинальные сетки головы и волос (`src/portrait.js`, `src/waves.js`) и атлас лица, моргания и прядей (`public/materials/ulyana.webp`). В основе образа — иллюстрация Ульяны, предоставленная автором игры. Сравнения в `docs/ulyana` сняты в Three.js.

## Пять жителей Шира 0.9

Для Бильбо, Фродо, Сэма, Мерри и Пиппина созданы оригинальные профили лица, сетки кудрей и атлас `public/materials/friends.webp` по иллюстрации автора игры. Сравнения в `docs/friends` сняты в Three.js.

## Красота Шира · 0.10

Сетки животных, растительности, предметов и мебели, узоры общего атласа, рисунок дракона и циферблат созданы в проекте. Используются собственные процедурные материалы и прежние текстуры игры. Сравнения в [галерее](docs/beauty/README.md) сняты в Three.js. Внешних моделей и новых звуков нет.

## Маленькие радости Шира · 0.11

29 PNG в public/joy получены из четырёх авторских листов shire_achievements_01–03 и shire_collectibles_01 архива shire_v0_11_icons.zip, предоставленного автором для игры. Выполнены разделение и масштабирование с сохранением прозрачности. Права на исходные рисунки остаются у правообладателей. Тексты предоставлены автором. Девять моделей построены в проекте с использованием собственных материалов. Для уведомлений используются уже подключённые звуки подбора предмета и монеты.

## Тихий уголок Шира · 0.12

- public/audio/music/secret_bench_crime_chronicle.mp3 — авторская запись, предоставленная Limaz для этой игры. Использована без изменений. Отдельная лицензия на стороннее распространение не предоставлена.
- public/joy/achievement_own_wave.png — значок, созданный с помощью OpenAI ImageGen для игры по образцу авторского набора достижений. Экспортирован в RGBA 256 × 256.
- Геометрия лавочки, приёмника и развилок дерева построена средствами Three.js. Отделка использует собственные атласы игры. Снимки в docs/quiet получены из запущенной игры.

## Живописный Шир · 0.13

- Кровля, дерево, ограда, фурнитура, цветы, ступени, птицы, кролик и бабочки построены в коде проекта. Снимки в docs/painterly сделаны из сборок игры. Фотографии-ориентиры не включены.
- Повторно используются уже учтённые текстуры травы, коры, растений, процедурный атлас craft и запись птиц. Новых внешних медиа нет.
- [Three.js](https://github.com/mrdoob/three.js/tree/r180) и его BufferGeometryUtils используются по лицензии MIT. Файл THREE-LICENSE.txt остаётся в сборке. Изученные EZ-Tree и FluffyTree (оба MIT) в сборку не добавлены, код и ассеты из них не перенесены.

Второй вариант 0.13. Геометрия птиц и кролика, меховые пучки и направленная текстура 512 × 512 создаются в src/wildlife.js. Внешних изображений и новых библиотек нет. Кадры natural-*.jpg получены из игры.

### 0.13 · Пони

Геометрия, карта окраса, шейдер шерсти и движение пони созданы для проекта (`tools/pony.py`, `src/pony.bin`, `src/pony.js`, `src/ponyCoat.js`). Фотография валлийского пони из Wikimedia Commons использована для изучения пропорций. В репозитории и в игре нет её копии, извлечённых текстур или сторонних моделей. [Ориентиры и инструменты](docs/pony/README.md). Файлы JPG и MP4 в docs/pony получены из сцены игры. Новых зависимостей браузера нет.

### «Зелёный дракон»

Фасад, скамья и бочка созданы для проекта в [Sculta 0.4.7](https://github.com/wrong-nebula/sculta) (GPL-3.0). Деревья созданы с помощью [EZ-Tree 1.1.0](https://github.com/dgreenheck/ez-tree) (MIT, Daniel Greenheck). В игровой сборке только геометрия без кода генераторов и внешних текстур. Атлас растений нарисован кодом проекта. [Происхождение данных и сборка](docs/tavern.md).

### Кусты деревни и берег пруда

Модели Bush-01, Bush-02, Bush-03 и Bush-04 с текстурами взяты из [Shapespark low poly exterior plants kit](https://github.com/shapespark/shapespark-assets/tree/main/shapespark-low-poly-plants-kit). Автор Shapespark распространяет [набор по лицензии CC0 1.0](https://github.com/shapespark/shapespark-assets#readme). [Условия CC0](https://creativecommons.org/publicdomain/zero/1.0/).

Для повторной упаковки скачайте [исходный glTF](https://media.githubusercontent.com/media/shapespark/shapespark-assets/main/shapespark-low-poly-plants-kit/shapespark-low-poly-plants-kit.gltf). Из корня проекта запустите `python3 tools/shrubs.py shapespark-low-poly-plants-kit.gltf` с установленным Pillow. Скрипт проверяет контрольную сумму исходника и объединяет шесть изображений в атлас WebP. Геометрия с пересчитанными UV хранится в `src/shrubs.bin`, текстуры в `src/shrubs.webp`. Оба файла поставляются вместе с игрой. Травинки, рогоз, кувшинки и материал кромки тропинок созданы для проекта.

### Растения на крышах и окнах

Для шести фасадов повторно использованы четыре модели кустов Shapespark из указанного выше набора CC0. Формы вьющихся стеблей, листьев, лепестков и сердцевин созданы для игры в `src/cottagePlants.js`. Дополнительные модели, изображения и сетевые запросы для этих посадок не требуются.

## Дерево, песчаник и металл

Дополнительные наборы опубликованы по [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Условия [Poly Haven](https://polyhaven.com/license) и [ambientCG](https://docs.ambientcg.com/license/). В порядке ячеек слева направо, начиная с верхнего ряда:

| Набор | Автор | Применение |
| --- | --- | --- |
| [Wood Table Worn](https://polyhaven.com/a/wood_table_worn) | Dimitrios Savva, Rico Cilliers | Мебель, оконные рамы и гнутая балка под дёрном |
| [Old Planks 02](https://polyhaven.com/a/old_planks_02) | Rob Tuytel | Двери, доски лавок и пола, клёпки кружки |
| [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) | Dimitrios Savva, Rico Cilliers | Деревянные опоры и навес |
| [Rough Wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel | Столбы и жерди оград |
| [Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04) | Rob Tuytel | Камни дверных арок, пол таверны и кладка |
| [Metal 009](https://ambientcg.com/view?id=Metal009) | ambientCG | Обручи, ручки и фурнитура |

Для повторной упаковки положите в один каталог JPG 1K из Poly Haven под именами `<id>.jpg` (Diffuse), `<id>_nor_gl.jpg` и `<id>_Rough.jpg` вместе с картами Color, NormalGL и Roughness из Metal009_1K-JPG с исходными именами. Запустите из корня проекта `bash tools/finishes.sh /путь/к/каталогу`. Скрипт выравнивает яркость, оставляет оттенок за материалом предмета и создаёт три локальных атласа `src/finish-{c,n,r}.webp`. Старые карты wood-c и wood-n больше не запрашиваются игрой.

## Столярные изделия

Столы, деревянные каркасы и спинки в `src/furniture.js` созданы процедурно для игры. В отделке повторно использованы Wood Table Worn, Old Planks 02 и Metal 009 из указанных выше наборов CC0. Новых файлов материалов и сторонних моделей нет.

## Интерьеры, камни и обивка

Все семь дополнительных текстур из [Poly Haven](https://polyhaven.com/license) опубликованы под [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Карта | Применение |
|---|---|
| [Velour Velvet](https://polyhaven.com/a/velour_velvet) | Занавес |
| [Poly Wool Herringbone](https://polyhaven.com/a/poly_wool_herringbone) | Обивка сидений таверны и плед в кабинете Бильбо |
| [Rough Linen](https://polyhaven.com/a/rough_linen) | Дорожки на столах и стойке |
| [Wool Boucle](https://polyhaven.com/a/wool_boucle) | Кресло |
| [Quatrefoil Jacquard Fabric](https://polyhaven.com/a/quatrefoil_jacquard_fabric) | Подушка |
| [Lichen Rock](https://polyhaven.com/a/lichen_rock) | Надгробие, камни и ступени |
| [Mossy Stone Wall](https://polyhaven.com/a/mossy_stone_wall) | Прежняя каменная ограда. Карта осталась в архиве материалов и больше не загружается игрой |

Карты Diffuse 1K уменьшены до 512 пикселей по длинной стороне, переведены в градации серого, скорректированы по контрасту для окраски в игре и сохранены в WebP без метаданных. Имена в public/materials совпадают с идентификаторами источника.

Рукопись набрана [Marck Script](https://github.com/google/fonts/tree/main/ofl/marckscript) (Denis Masharov и Marck Fogel), SIL Open Font License 1.1. Исходный шрифт и лицензия поставляются в public/type. Геометрия фонарей, письменных принадлежностей, книг, драпировки и сидений создана для игры.

## Камень, ткань и фонари

Плед создан для игры в Blender 4.3.2. Команда `blender -b -t 2 -P tools/throw.py` из корня проекта собирает `src/throw.glb` с нормалями, UV, окраской, каймой и материалом Wool. GLTFLoader из Three.js читает модель при первом входе в кабинет. В движке к ней применяется уже поставляемая с игрой Poly Wool Herringbone. Для стенки сада и надгробия повторно используются Rock Wall, Leafy Grass и Lichen Rock из списка выше. Геометрия листьев, овощей и книжных переплётов создана в проекте.

В версии до примерки сохранена [модель игрового фонаря](https://github.com/Ula0807/one-day-in-the-shire/blob/438ee11a75057bec9f72d9bf2ae1930a00da6df7/src/goods.js#L499). В [эксперименте с таверной](https://github.com/Ula0807/one-day-in-the-shire/blob/82be14347b1f474a2f16945621e3740a0c2c9581/experiments/sculta-tavern/render.py#L143-L162) лампы собраны для рендера из отдельных примитивов. Подтверждённый исходник ранее согласованной модели фонаря с UV, картами и материалами в доступных репозиториях найти не удалось. Вариант из эксперимента не использован.

## Пять образцов светильников

Модели в `public/samples` распространяются по [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Модель | Автор | Подгонка в игре |
| --- | --- | --- |
| [Lantern](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Lantern) | Microsoft, 2017, sbtron. В исходном наборе также указан Frank Galligan, 2018, за вариант Draco | GLB без Draco. Файл прежнего образца сохранён, столб у сада удалён из сцены |
| [Wooden Lantern 01](https://polyhaven.com/a/wooden_lantern_01) | James Ray Cock, Poly Haven | Все 12 настенных кронштейнов. Сохранены масштаб 0,82 и стекло правого образца у зелёной двери |
| [Brass Diya Lantern](https://polyhaven.com/a/brass_diya_lantern) | Bhargav Kubal, Poly Haven | Архивный образец для левого кронштейна, в игре больше не загружается |
| [Vintage Oil Lamp](https://polyhaven.com/a/vintage_oil_lamp) | Monsta3D, Poly Haven | Стол в кабинете, отображение наружного слоя тонкой стеклянной трубы |
| [Lantern Chandelier 01](https://polyhaven.com/a/lantern_chandelier_01) | Kirill Sannikov, Poly Haven | Подвес у стойки, прозрачное стекло без рефракции |

GLB упакованы с помощью glTF Transform. Карты преобразованы в WebP до 768 пикселей по стороне с качеством 91. Сохранены меши, UV, нормали, доступные тангенты, разделение материалов и карты PBR. Изменения масштаба, ориентации, металличности и прозрачности применяются при загрузке в Three.js. Источники света не импортированы.

## Корсаж и сумка Ульяны

- [Leather Belt Pouch by Polyfork](https://polyfork.dev/asset/leather-belt-pouch-670fca), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Из [GLB на 864 треугольника](https://polyfork.dev/cdn/leather-belt-pouch-670fca.glb) взяты корпус, клапан, язычок, крепление и короткая застёжка. В [src/pouch.json](src/pouch.json) записаны индексированные части изменённой сетки в десятых долях миллиметра. Удалены подвес с кольцом и исходный контрастный декор. Скруглены нижние углы и клапан, изменены глубина и масштаб, заново рассчитаны нормали, добавлены UV, шов и крепление на диагональном ремне. Код Polyfork в игру не включён.
- [Brown Leather](https://polyhaven.com/a/brown_leather), **Rob Tuytel**, Poly Haven, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Из [карты цвета 1K](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/brown_leather/brown_leather_albedo_1k.jpg) получена [карта зерна кожи](public/materials/brown_leather.webp) 320 × 320 с нормализованной яркостью. Коричневый тон задают цвета вершин сумки, ремня и пояса.
- Ориентиры для кроя и слоёв ткани — [Ann Maskrey](https://www.annmaskrey.net/designs) и [Made It Up](https://www.madeitup.co.uk/the-hobbit). Изображения в проект не входят. Корсаж, перед рубахи и ремень построены в [src/bodice.js](src/bodice.js).

## Грядки

- [Cabbage](https://sketchfab.com/3d-models/cabbage-a2ce58a7c4a64a42bfb13af2350d18db) автора [Yu](https://sketchfab.com/FFT_kedar), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Скан получен через [Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-017/a2ce58a7c4a64a42bfb13af2350d18db.glb). Ссылка, автор и лицензия сверены с метаданными GLB. В `cabbage.glb` сохранена исходная сетка, карты перепакованы в WebP до 1024 пикселей, качество 92. Изменены положение, масштаб, оттенок, сила карты нормалей и шероховатость. Для дальней дистанции из этой же модели в Blender 4.3.2 сделан `leaves.glb` с Decimate 0,105, UV и нормалями. Материал и текстуры общие с ближним вариантом. Обе версии распространяются по CC BY 4.0.
- [Farm Furrows](https://polyhaven.com/a/farm_furrows) автора Amal Kumar, Poly Haven, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Цвет, нормали OpenGL и упакованная карта ARM преобразованы в WebP 1K, качество 90. На общем рельефе грядок используются цвет, шероховатость и ослабленные нормали, у края добавлен переход в траву.
- Тыква, плети, клёпки кружек и геометрия зелени созданы в проекте. [Large Pumpkin 3D Scan](https://sketchfab.com/3d-models/large-pumpkin-3d-scan-468e8e1daf284a81a017d2333ef075a1) от Arkify 3D в сборку не входит. Доступ к файлу через Sketchfab требовал авторизации.


## Листья фасадов и посадки у таверны

[Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) — **Amal Kumar**, Poly Haven, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Источники — [glTF 1K](https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/periwinkle_plant/periwinkle_plant_1k.gltf) и [карты автора](https://api.polyhaven.com/files/periwinkle_plant).

В `src/periwinkle.bin` входят две ветки с цветками из исходных сеток `periwinkle_plant_06_LOD0` и `periwinkle_plant_05_LOD0`, а также четыре отдельных листа первой ветки для стеблей существующих цветов. Сохранены исходные UV и нормали используемых вершин. Совпадающие вершины объединены, ближний и дальний наборы индексов подготовлены в meshoptimizer с учётом UV. При посадке в игре изменены масштаб, направление и изгиб веток, вместе с ними повёрнуты нормали. Цвет и прозрачность объединены с ослабленным затенением AO в `periwinkle.webp` (1024 × 1024), карта нормалей OpenGL уменьшена до 512 × 512 в `periwinkle-n.webp`. Обе текстуры используются с общим матовым материалом Ламберта. Внешние ресурсы при игре не запрашиваются.

Наперстянки у таверны (`src/foxgloves.js`) созданы в проекте с использованием его геометрии листьев, стеблей и поверхностей вращения.

## Восемь посадок у домов, в саду и на опушке

Все восемь моделей и их карты получены из [Poly Haven](https://polyhaven.com/license) по [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Первая ссылка в каждой строке ведёт к оригиналу. По ссылке «файлы» доступен каталог исходных glTF 1K, буферов, текстур и масок прозрачности. В репозитории лежат самостоятельные игровые варианты с текстурами внутри GLB.

| Оригинал и исходные файлы | Авторство Poly Haven | Лицензия | Сохранённый вариант | Что использовано |
| --- | --- | --- | --- | --- |
| [Shrub 01](https://polyhaven.com/a/shrub_01) · [файлы](https://api.polyhaven.com/files/shrub_01) | Rico Cilliers | CC0 | [public/botany/shrub_01.glb](public/botany/shrub_01.glb) | Один белоцветущий побег из группы a |
| [Shrub Sorrel 01](https://polyhaven.com/a/shrub_sorrel_01) · [файлы](https://api.polyhaven.com/files/shrub_sorrel_01) | Rico Cilliers | CC0 | [public/botany/shrub_sorrel_01.glb](public/botany/shrub_sorrel_01.glb) | Веточки d, b, k и e |
| [Potted Plant 01](https://polyhaven.com/a/potted_plant_01) · [файлы](https://api.polyhaven.com/files/potted_plant_01) | Rico Cilliers | CC0 | [public/botany/potted_plant_01.glb](public/botany/potted_plant_01.glb) | Горшок, камешки, стебель и листья |
| [Single Root](https://polyhaven.com/a/single_root) · [файлы](https://api.polyhaven.com/files/single_root) | Jenelle van Heerden | CC0 | [public/botany/single_root.glb](public/botany/single_root.glb) | Корень с вершинными цветами, в игре подогнан под склон |
| [Nettle Plant](https://polyhaven.com/a/nettle_plant) · [файлы](https://api.polyhaven.com/files/nettle_plant) | Rob Tuytel — фото, Rico Cilliers — модель | CC0 | [public/botany/nettle_plant.glb](public/botany/nettle_plant.glb) | Три высоты варианта a |
| [Celandine 01](https://polyhaven.com/a/celandine_01) · [файлы](https://api.polyhaven.com/files/celandine_01) | Rob Tuytel — фото, Rico Cilliers — модель | CC0 | [public/botany/celandine_01.glb](public/botany/celandine_01.glb) | Варианты c, a и e |
| [Flower Empodium](https://polyhaven.com/a/flower_empodium) · [файлы](https://api.polyhaven.com/files/flower_empodium) | Jenelle van Heerden — фото, Rico Cilliers — модель | CC0 | [public/botany/flower_empodium.glb](public/botany/flower_empodium.glb) | Варианты a, b, c и e |
| [Flower Gazania](https://polyhaven.com/a/flower_gazania) · [файлы](https://api.polyhaven.com/files/flower_gazania) | Jenelle van Heerden — фото, James Ray Cock — модель | CC0 | [public/botany/flower_gazania.glb](public/botany/flower_gazania.glb) | Варианты h, f и d |

Веточки повёрнуты, сгруппированы и масштабированы. Совпадающие вершины объединены. Для тяжёлых сеток и дальних планов сокращено число треугольников в meshoptimizer с сохранением UV и нормалей используемых вершин. Сцена GLB 0 содержит ближний вариант, сцена 1 — дальний. Для просмотра достаточно открыть сцену 0 в программе с поддержкой EXT_texture_webp.

Цвет объединён с маской прозрачности и частью затенения AO там, где эти карты были у автора. Края вырезов дополнены цветом соседних листьев. Карты цвета уменьшены до 512 или 768 пикселей, нормалей OpenGL до 256 или 384, шероховатости до 128. Материалы матовые, без металличности. Масштаб посадок и местные поправки цвета записаны в [src/gardenAccents.js](src/gardenAccents.js). Страница оригинала и автор также записаны внутри каждого GLB.

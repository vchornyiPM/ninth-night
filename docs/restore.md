# Відновлення версії 1.0

Оригінальний коміт — `326dbab8ad8fb889dc1e1326e8d557308ff27eb4`.

SHA-256 файлу index.html — `0e05b8bf9ca25c730e7d0d8b13ef8c0fdfc514e83b0dee597a47b63bc72adbe8`.

## З автономної копії

У каталозі з файлом резервної копії виконайте

```sh
git clone -b main ninth-night-v1.0.0.bundle recovered-night
cd recovered-night
git fsck --full
git rev-parse 'v1.0.0^{}'
shasum -a 256 index.html
```

Порівняйте обидва значення з наведеними вище. Відкрийте index.html у браузері. Архів містить код та історію гри до версії 1.0. Налаштування браузера, доступи й конфігурація GitHub Pages зберігаються окремо.

## З GitHub

```sh
git clone --branch v1.0.0 https://github.com/vchornyiPM/ninth-night.git recovered-tag
```

Для відновлення публічної гри через окрему гілку в робочому клоні з чистим станом виконайте

```sh
git fetch origin --tags
git switch -c restore-classic origin/main
git restore --source=v1.0.0 -- index.html
git diff --stat
```

Якщо є зміни, перевірте index.html локально, закомітьте його та відкрийте запит на злиття в main. Переконайтеся, що джерелом Pages лишається корінь main. Після публікації перевірте SHA-256 завантаженої сторінки.

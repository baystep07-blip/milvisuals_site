# MilLauncher · Android arm64

Неофициальная модификация [ZalithLauncher 2.9.3](https://github.com/ZalithLauncher/ZalithLauncher2/tree/a82ffd63b77cac3803132b953c574f49bc32d793). Лицензия GPL-3.0 и дополнительные условия исходного проекта приведены в LICENSE и README исходного репозитория. Изменения MilLauncher распространяются под GPL-3.0. Официальные юридические документы и ключи не включены.

MilHome.java открывает локальный интерфейс index.html. Профили и раскладки из ../app передаются встроенным обработчикам импорта. Для входа Microsoft сборщик должен предоставить собственный OAUTH_CLIENT_ID с доступом к Minecraft. Без него вход Microsoft недоступен.

## Сборка

Из корня этого репозитория на Linux с Android SDK, NDK, JDK 21 и Rust (настройки см. .github/workflows/mil-android.yml) выполните

```
git clone https://github.com/ZalithLauncher/ZalithLauncher2.git engine
git -C engine checkout a82ffd63b77cac3803132b953c574f49bc32d793
git -C engine submodule update --init --recursive
python3 millauncher/zalith/install.py engine
cd engine
bash gradlew ZalithLauncher:assembleDebug -Darch=arm64
```

Для обновления без удаления данных новую сборку нужно подписать тем же ключом. Ключ GitHub Actions из временного окружения не сохраняется.

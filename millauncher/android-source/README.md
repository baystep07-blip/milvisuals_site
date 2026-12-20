# MilLauncher для Android

Эта сборка использует открытый движок [Amethyst Android 1.1.7](https://github.com/AngelAuraMC/Amethyst-Android/tree/56194e3d317a407c452dfc243722877bf552cf83). Движок работает внутри приложения со своим Android ID `xyz.milvisuals.millauncher.debug`. Обновление прежнего APK потребовало бы подписи прежним ключом. Штатные профили и экран загрузки движка доступны через его нативный интерфейс. Вход Minecraft использует механизм Microsoft из Amethyst. Аккаунты MilVisuals доступны в веб-версии.

`millauncher.patch` содержит изменения для сборки. Скрипт проверяет ревизию движка и контрольную сумму официального APK, из которого берёт встроенный Java 8. Остальные среды Java устанавливаются средствами движка для выбранной версии игры. Условия лицензирования и уведомления находятся в исходниках Amethyst и его компонентов.

Для сборки на Linux нужны JDK 21, Android SDK Platform 34, Build Tools 34.0.0 и NDK 27.3.13750724. Задай `JAVA_HOME` и `ANDROID_HOME`, затем запусти:

```bash
./build-preview.sh /tmp/MilLauncher-Preview.apk
```

Перед публикацией требуется проверка на Android с лицензией Minecraft. Тестовая сборка подписывается локальным отладочным ключом.

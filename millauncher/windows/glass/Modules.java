package mil.space;

import java.io.*;
import java.nio.file.*;
import java.util.*;

public final class Modules {
  public static final String[] tabs = {
    "Мир", "Руки и камера", "HUD", "Эффекты", "Звуки", "Render Tweaks"
  };
  public static final String[][] groups = {
    {"Custom World", "Weather", "World Particles", "Nebula"},
    {"Custom Hand", "3D Hands", "Aspect Ratio"},
    {"Watermark", "Cooldowns", "Potions", "Target HUD", "Armor Durability", "Self Nametag"},
    {
      "China Hat",
      "Trails",
      "Enchant Color",
      "Block Overlay",
      "Crystal Color",
      "Item Physics",
      "Kill Effect"
    },
    {"Hit Sounds", "Totem Sound"},
    {
      "Погода",
      "Тряска камеры",
      "Огонь",
      "Анимация тотема",
      "Scoreboard",
      "Bossbar",
      "Чёрные сердца",
      "Свечение игроков"
    }
  };
  public static final int[] colors = {0xffffff, 0x8bdcff, 0xc29aff, 0xff90b2, 0xffc16a, 0x87f1bc};
  public static final String[] palette = {"Белый", "Лёд", "Сирень", "Роза", "Янтарь", "Мята"};
  private static final Properties data = new Properties();
  private static final Path file = Path.of("config", "milvisuals.properties");
  private static final Set<String> defaults = new HashSet<>(List.of(groups[5]));

  static {
    defaults.add("Watermark");
    defaults.add("Hotbar");
    if (Files.exists(file))
      try (var in = Files.newInputStream(file)) {
        data.load(in);
      } catch (IOException | IllegalArgumentException e) {
        e.printStackTrace();
      }
  }

  public static boolean on(String name) {
    return Boolean.parseBoolean(data.getProperty(name, String.valueOf(defaults.contains(name))));
  }

  public static void toggle(String name) {
    data.setProperty(name, String.valueOf(!on(name)));
    save();
  }

  public static int get(String key, int def, int max) {
    try {
      return Math.clamp(Integer.parseInt(data.getProperty(key)), 0, max);
    } catch (NumberFormatException e) {
      return def;
    }
  }

  public static void put(String key, int n) {
    data.setProperty(key, String.valueOf(n));
  }

  public static void save() {
    try {
      Files.createDirectories(file.getParent());
      Path tmp = Files.createTempFile(file.getParent(), "mil", ".tmp");
      try (var out = Files.newOutputStream(tmp)) {
        data.store(out, "MilVisuals");
      }
      Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING);
    } catch (IOException e) {
      e.printStackTrace();
    }
  }

  public record Setting(String name, String[] values, int initial) {
    public int read(String mod) {
      return get(mod + "." + name, initial, values.length - 1);
    }
  }

  static Setting opt(String name, String... values) {
    return new Setting(name, values, 0);
  }

  static Setting amount(String name) {
    return new Setting(name, new String[] {"0%", "25%", "50%", "75%", "100%"}, 2);
  }

  static Setting color = opt("Цвет", palette);
  static Setting sound = opt("Звук", "Аметист", "Опыт", "Стрела", "Колокол");

  static Setting[] settings(String mod) {
    return switch (mod) {
      case "Custom Hand" ->
          new Setting[] {
            opt(
                "Режим",
                "Classic+",
                "Depth",
                "Cinematic",
                "Compact",
                "Wide",
                "Floating",
                "Dynamic",
                "Minimal",
                "Smooth 3D",
                "Custom"),
            opt("Рука", "Правая", "Левая"),
            amount("X"),
            amount("Y"),
            amount("Z"),
            amount("Масштаб"),
            amount("Поворот"),
            amount("Качание"),
            amount("Плавность")
          };
      case "3D Hands" -> new Setting[] {amount("Глубина"), amount("Свет")};
      case "Hotbar" -> new Setting[] {amount("Матирование"), amount("Плавность")};
      case "Custom World" ->
          new Setting[] {
            opt("Небо", "Космос", "Сияние", "Затмение", "Рассвет", "Оригинал"),
            opt("Время", "День", "Закат", "Ночь", "Рассвет"),
            color,
            amount("Туман"),
            amount("Сила")
          };
      case "Weather" ->
          new Setting[] {
            opt("Сезон", "Зима", "Лето", "Весна", "Оригинал"), amount("Сила"), amount("Качество")
          };
      case "World Particles" ->
          new Setting[] {
            opt("Вид", "Пыль", "Искры", "Лепестки"),
            color,
            amount("Количество"),
            amount("Размер"),
            amount("Скорость"),
            amount("Дальность")
          };
      case "Nebula" ->
          new Setting[] {
            opt("Пресет", "Полюс", "Орбита", "Зенит"),
            opt("Туманность", "Да", "Нет"),
            opt("Паутина", "Да", "Нет"),
            opt("Звёзды", "Да", "Нет"),
            color,
            amount("Сила")
          };
      case "Aspect Ratio" -> new Setting[] {opt("Формат", "4:3", "16:9", "16:10", "21:9")};
      case "Hit Sounds", "Totem Sound" -> new Setting[] {sound, amount("Громкость")};
      case "Item Physics" -> new Setting[] {amount("Наклон")};
      case "Crystal Color" -> new Setting[] {color, opt("Режим", "Контур", "Пульс", "Спектр")};
      case "Block Overlay", "Enchant Color" ->
          new Setting[] {color, opt("Режим", "Статика", "Спектр")};
      case "China Hat", "Trails", "Kill Effect" -> new Setting[] {color, amount("Плотность")};
      default ->
          new Setting[] {new Setting("Масштаб", new String[] {"75%", "100%", "125%", "150%"}, 1)};
    };
  }

  public static int choice(String mod, String name) {
    return get(mod + "." + name, 0, 15);
  }

  public static float strength(String mod, String name) {
    return get(mod + "." + name, 2, 4) * .25f;
  }

  public static int color(String mod) {
    return colors[get(mod + ".Цвет", 0, colors.length - 1)];
  }

  public static int tint(String mod) {
    int mode = choice(mod, "Режим");
    if (mode == 0) return 0xff000000 | color(mod);
    if (mode == 1 && mod.equals("Crystal Color")) {
      int c = color(mod);
      float f = .7f + .3f * (float) Math.sin(System.nanoTime() / 300000000.);
      return 0xff000000
          | ((int) ((c >> 16) * f) << 16)
          | ((int) ((c >> 8 & 255) * f) << 8)
          | (int) ((c & 255) * f);
    }
    return java.awt.Color.HSBtoRGB((System.currentTimeMillis() % 5000) / 5000f, .65f, 1);
  }
}

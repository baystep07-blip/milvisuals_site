package mil.space;

import static mil.space.Modules.*;
import static mil.space.Ui.*;

import java.util.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.*;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;

public final class OrbitScreen extends Screen {
  private static int tab;
  private String selected;
  private final long opened = System.nanoTime();
  private final float[] hover = new float[12];
  private final float[] light = new float[31];
  private long frame = System.nanoTime();
  private boolean search;
  private String query = "";
  private static final Map<String, Identifier> art = new HashMap<>();
  private static final List<String> names = new ArrayList<>();

  static {
    names.addAll(List.of(groups[0]));
    names.addAll(List.of("Custom Hand", "3D Hands"));
    names.addAll(List.of(groups[3]).subList(0, 6));
    names.addAll(List.of(groups[2]));
    names.addAll(List.of("Hotbar", "Aspect Ratio", "Kill Effect", "Hit Sounds", "Totem Sound"));
    names.addAll(List.of(groups[5]));
  }

  private List<Integer> visible() {
    var items = new ArrayList<Integer>();
    for (int i = 0; i < names.size(); i++) {
      String name = names.get(i);
      if ((tab == 3 ? on("pin." + name) : (i < 12 ? 0 : i < 19 ? 1 : 2) == tab)
          && name.toLowerCase(Locale.ROOT).contains(query)) items.add(i);
    }
    return items;
  }

  private void draw(GuiGraphicsExtractor g, String key, int x, int y, int w, int h, int alpha) {
    var id =
        art.computeIfAbsent(
            key, k -> Identifier.fromNamespaceAndPath("milspace", "textures/" + k + ".png"));
    g.blit(RenderPipelines.GUI_TEXTURED, id, x, y, 0, 0, w, h, w, h, (alpha << 24) | 0xffffff);
  }

  @Override
  public boolean charTyped(CharacterEvent event) {
    if (!search) return false;
    String next = query + event.codepointAsString().toLowerCase(Locale.ROOT);
    if (font.width(label(next)) < 130) query = next;
    return true;
  }

  private void panel(GuiGraphicsExtractor g, int mx, int my) {
    scale = Math.min(width / 1280f, height / 730f);
    left = Math.round((width - 1152 * scale) / 2);
    top = Math.round((height - 640 * scale) / 2);
    float x = (mx - left) / scale, y = (my - top) / scale;
    long now = System.nanoTime();
    float step = 1 - (float) Math.exp((frame - now) / 85000000.);
    frame = now;
    int a = (int) (255 * Math.min(1, (now - opened) / 200000000.));
    g.pose().pushMatrix();
    g.pose().translate(left, top).scale(scale);
    draw(g, "panel" + tab, 0, 0, 1152, 640, a);
    for (int i = 0; i < 4; i++) {
      int row = 112 + i * 72;
      if (i != tab && x >= 12 && x < 184 && y >= row && y < row + 60)
        draw(g, "tilefocus", 12, row, 172, 60, a);
    }
    for (int i = 0; i < 3; i++)
      draw(g, "stars" + i, 0, 0, 1152, 640, (int) (a * (.24 + .18 * Math.sin(now * 1e-9 + i * 2))));
    if (query.isEmpty() && !search) draw(g, "hint", 466, 28, 206, 28, a);
    else {
      g.pose().pushMatrix();
      g.pose().scale(2);
      text(g, query + (search ? "_" : ""), 233, 16, -1);
      g.pose().popMatrix();
    }
    var items = visible();
    if (items.isEmpty()) draw(g, "none", 452, 292, 280, 36, a);
    for (int i = 0; i < items.size(); i++) {
      int k = items.get(i), l = 224 + i % 3 * 304, r = 108 + i / 3 * 130;
      boolean hit = x >= l && x < l + 292 && y >= r && y < r + 119;
      boolean active = on(names.get(k));
      hover[i] += ((hit ? 1 : 0) - hover[i]) * step;
      light[k] += ((active ? 1 : 0) - light[k]) * step;
      if (light[k] < .99) draw(g, "tile" + k, l, r, 292, 119, a);
      if (light[k] > .01) draw(g, "tilelit" + k, l, r, 292, 119, (int) (light[k] * a));
      if (hover[i] > .01) draw(g, "tilefocus", l, r, 292, 119, (int) (hover[i] * a));
      draw(g, active ? "switch1" : "switch0", l + 234, r + 20, 40, 22, a);
    }
    draw(g, "tilefocus", 12, 421, 172, 54, a);
    g.pose().scale(2);
    text(g, "Редактор HUD", 16, 220, -1);
    g.pose().popMatrix();
  }

  private boolean clickPanel(MouseButtonEvent e) {
    double x = (e.x() - left) / scale, y = (e.y() - top) / scale;
    search = x >= 412 && x <= 740 && y >= 19 && y <= 61;
    if (search) return true;
    if (x > 1080 && x <= 1152 && y >= 0 && y < 80) onClose();
    if (x >= 12 && x < 184) {
      if (y >= 421 && y < 475) edit = true;
      if (y >= 112 && y < 400 && (y - 112) % 72 < 60) {
        tab = (int) (y - 112) / 72;
        query = "";
      }
    }
    if (x >= 224
        && x < 1124
        && y >= 108
        && y < 628
        && (x - 224) % 304 < 292
        && (y - 108) % 130 < 119) {
      int i = (int) (y - 108) / 130 * 3 + (int) (x - 224) / 304;
      var list = visible();
      if (i < list.size()) {
        String name = names.get(list.get(i));
        if (e.button() == 1) selected = name;
        else if (e.button() == 0) {
          toggle(name);
          if (name.equals("Enchant Color")) reload = true;
        }
      }
    }
    return true;
  }

  private float scale;
  private int left, top;
  private boolean edit;
  private boolean reload;

  @Override
  public void removed() {
    save();
    if (reload) net.minecraft.client.Minecraft.getInstance().reloadResourcePacks();
  }

  private int dragged = -1;
  private double dx, dy;

  public OrbitScreen() {
    super(Component.literal("MilVisuals"));
  }

  @Override
  public void extractBackground(GuiGraphicsExtractor g, int x, int y, float dt) {}

  @Override
  public boolean isPauseScreen() {
    return false;
  }

  private String owner(int i) {
    if ("Custom Hand".equals(selected) && i >= 2) return selected + choice(selected, "Рука");
    return selected;
  }

  @Override
  public void extractRenderState(GuiGraphicsExtractor g, int mx, int my, float delta) {
    if (edit) {
      Overlay.draw(g, true);
      box(g, width / 2 - 48, height - 22, 96, 18, 6, 0xff222222);
      text(g, "Готово", width / 2 - 16, height - 17, -1);
      return;
    }
    if (selected == null) {
      panel(g, mx, my);
      return;
    }
    float t = Math.min(1, (System.nanoTime() - opened) / 220000000f);
    scale =
        Math.min(1.35f, Math.min((width - 10) / 430f, (height - 10) / 258f))
            * .84f
            * (1 - .05f * (1 - t) * (1 - t));
    left = (int) (width - 430 * scale) / 2;
    top = (int) (height - 258 * scale) / 2;
    int x = (int) ((mx - left) / scale), y = (int) ((my - top) / scale);
    if ("Custom Hand".equals(selected) || "3D Hands".equals(selected)) {
      scale = Math.min(scale, width * .58f / 430);
      left = 6;
      top = (int) (height - 258 * scale) / 2;
      x = (int) ((mx - left) / scale);
      y = (int) ((my - top) / scale);
    } else g.fill(0, 0, width, height, 0x66000000);
    g.pose().pushMatrix();
    g.pose().translate(left, top).scale(scale);
    box(g, 0, 0, 430, 258, 12, 0xff424242);
    box(g, 1, 1, 428, 256, 11, 0xfa131125);
    logo(g, 12, 11, 20);
    text(g, "MilVisuals", 38, 17, -1);
    text(g, selected, 128, 17, -1);
    text(g, "Назад", 380, 17, -1);
    String favorite =
        on("pin." + selected)
            ? "★ Избранное"
            : names.stream().filter(n -> on("pin." + n)).count() >= 12
                ? "Лимит 12"
                : "☆ В избранное";
    text(g, favorite, 12, 44, -1);
    text(g, on(selected) ? "Включено" : "Выключено", 12, 70, -1);
    g.fill(114, 12, 115, 246, 0xff403956);
    {
      Setting[] list = tabSettings();
      for (int i = 0; i < list.length; i++) {
        int row = 41 + i * 23;
        Setting s = list[i];
        box(g, 126, row, 291, 21, 5, y >= row && y < row + 21 ? 0xff373353 : 0xff211e39);
        text(g, s.name(), 135, row + 6, 0xffcccccc);
        int v = s.read(owner(i));
        text(g, "‹    " + s.values()[v] + "    ›", 316, row + 6, -1);
        if (s.name().equals("Цвет")) box(g, 294, row + 6, 9, 9, 4, 0xff000000 | Modules.colors[v]);
      }
    }
    g.pose().popMatrix();
  }

  @Override
  public boolean mouseClicked(MouseButtonEvent e, boolean twice) {
    if (edit) {
      if (e.y() >= height - 22 && Math.abs(e.x() - width / 2) <= 48) {
        edit = false;
        return true;
      }
      dragged = Overlay.hit(e.x(), e.y());
      if (dragged >= 0) {
        dx = e.x() - Overlay.rect[dragged][0];
        dy = e.y() - Overlay.rect[dragged][1];
      }
      return true;
    }
    if (selected == null) return clickPanel(e);
    double x = (e.x() - left) / scale, y = (e.y() - top) / scale;
    if (x >= 367 && y < 34) {
      selected = null;
      return true;
    }
    if (x >= 4 && x < 111 && y >= 36 && y < 59) {
      if (on("pin." + selected) || names.stream().filter(n -> on("pin." + n)).count() < 12)
        toggle("pin." + selected);
    }
    if (x >= 4 && x < 111 && y >= 61 && y < 86) {
      toggle(selected);
      if (selected.equals("Enchant Color")) reload = true;
    }
    if (x >= 126 && x < 418 && y >= 41) {
      {
        int i = (int) (y - 41) / 23;
        Setting[] list = tabSettings();
        if (i < list.length) {
          Setting s = list[i];
          int v =
              Math.floorMod(
                  s.read(owner(i)) + (e.button() == 1 || x < 330 ? -1 : 1), s.values().length);
          put(owner(i) + "." + s.name(), v);
          save();
          if (selected.equals("Enchant Color")) reload = true;
          if (selected.equals("Totem Sound") || selected.equals("Hit Sounds"))
            Effects.sound(selected);
        }
      }
    }
    return true;
  }

  @Override
  public boolean mouseDragged(MouseButtonEvent e, double vx, double vy) {
    if (dragged < 0) return false;
    Overlay.move(dragged, e.x() - dx, e.y() - dy, width, height);
    return true;
  }

  @Override
  public boolean mouseReleased(MouseButtonEvent e) {
    if (dragged >= 0) {
      dragged = -1;
      save();
    }
    return true;
  }

  @Override
  public void onClose() {
    save();
    super.onClose();
  }

  @Override
  public boolean keyPressed(KeyEvent e) {
    if (search) {
      if (e.key() == 259 && !query.isEmpty())
        query = query.substring(0, query.offsetByCodePoints(query.length(), -1));
      if (e.key() == 256 || e.key() == 257) {
        search = false;
        if (e.key() == 256) query = "";
      }
      return true;
    }
    if (e.key() == 256 && (edit || selected != null)) {
      if (edit) edit = false;
      else selected = null;
      return true;
    }
    return super.keyPressed(e);
  }

  private Setting[] tabSettings() {
    return List.of(groups[5]).contains(selected) ? new Setting[0] : settings(selected);
  }
}

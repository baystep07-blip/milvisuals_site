package mil.space;

import static mil.space.Modules.*;
import static mil.space.Ui.*;

import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.*;
import net.minecraft.network.chat.Component;

public final class OrbitScreen extends Screen {
  private static int tab;
  private String selected;
  private final long opened = System.nanoTime();
  private final float[] hover = new float[8];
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
    box(g, 1, 1, 428, 256, 11, 0xfa101010);
    logo(g, 12, 11, 20);
    text(g, "MilVisuals", 38, 17, -1);
    text(g, selected == null ? tabs[tab] : selected, 128, 17, -1);
    text(g, selected == null ? "×" : "Назад", 388, 17, -1);
    g.fill(114, 12, 115, 246, 0xff333333);
    for (int i = 0; i < tabs.length; i++) {
      int row = 45 + i * 27;
      if (tab == i || x >= 8 && x < 108 && y >= row && y < row + 24)
        box(g, 8, row, 99, 24, 6, tab == i ? -1 : 0xff262626);
      text(g, tabs[i], 17, row + 8, tab == i ? 0xff111111 : 0xffcccccc);
    }
    box(g, 8, 224, 99, 24, 6, 0xff292929);
    text(g, "Редактор HUD", 17, 232, -1);
    if (selected == null) {
      for (int i = 0; i < groups[tab].length; i++) {
        String name = groups[tab][i];
        int a = 126 + i % 2 * 147, b = 45 + i / 2 * 51;
        boolean hit = x >= a && x < a + 141 && y >= b && y < b + 45;
        hover[i] += ((hit ? 1 : 0) - hover[i]) * .23f;
        box(g, a, b, 141, 45, 8, 0xff1c1c1c + (int) (hover[i] * 17) * 0x010101);
        text(g, name, a + 9, b + 9, -1);
        if (tab != 5) text(g, "Параметры  ›", a + 9, b + 26, 0xffaaaaaa);
        boolean active = on(name);
        box(g, a + 109, b + 8, 24, 12, 6, active ? -1 : 0xff474747);
        box(g, a + (active ? 122 : 111), b + 10, 8, 8, 4, active ? 0xff121212 : -1);
      }
    } else {
      Setting[] list = settings(selected);
      for (int i = 0; i < list.length; i++) {
        int row = 41 + i * 23;
        Setting s = list[i];
        box(g, 126, row, 291, 21, 5, y >= row && y < row + 21 ? 0xff303030 : 0xff202020);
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
    double x = (e.x() - left) / scale, y = (e.y() - top) / scale;
    if (x >= 378 && x < 424 && y >= 6 && y < 35) {
      if (selected == null) onClose();
      else selected = null;
      return true;
    }
    if (x >= 8 && x < 108) {
      if (y >= 224 && y < 248) {
        edit = true;
        return true;
      }
      if (y >= 45 && y < 45 + tabs.length * 27) {
        tab = (int) (y - 45) / 27;
        selected = null;
      }
    } else if (x >= 126 && x < 418) {
      if (selected == null && y >= 45 && y < 249) {
        int i = (int) (y - 45) / 51 * 2 + (int) (x - 126) / 147;
        if (i < groups[tab].length && (x - 126) % 147 < 141 && (y - 45) % 51 < 45) {
          String name = groups[tab][i];
          if (tab != 5 && (e.button() == 1 || (y - 45) % 51 >= 23)) selected = name;
          else {
            toggle(name);
            if (name.equals("Enchant Color")) reload = true;
          }
        }
      } else if (selected != null && y >= 41) {
        int i = (int) (y - 41) / 23;
        Setting[] list = settings(selected);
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
    if (e.key() == 256 && (edit || selected != null)) {
      if (edit) edit = false;
      else selected = null;
      return true;
    }
    return super.keyPressed(e);
  }
}

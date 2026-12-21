package mil.space;

import static mil.space.Modules.*;
import static mil.space.Ui.*;

import java.util.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.*;
import net.minecraft.client.gui.components.PlayerFaceExtractor;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.*;
import net.minecraft.world.item.*;

public final class Overlay {
  static final int[][] rect = new int[6][4];
  static final EquipmentSlot[] armor = {
    EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET
  };
  private static final int[] xs = {18, 18, 980, 500, 980, 500}, ys = {20, 245, 25, 780, 650, 45};
  private static int last = -1;
  private static float health;
  private static long lastFrame;

  static int hit(double x, double y) {
    for (int i = 5; i >= 0; i--) {
      int[] r = rect[i];
      if (x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]) return i;
    }
    return -1;
  }

  static void move(int i, double x, double y, int w, int h) {
    String id = groups[2][i];
    put(id + ".x", (int) Math.clamp(1000 * x / Math.max(1, w - rect[i][2]), 0, 1000));
    put(id + ".y", (int) Math.clamp(1000 * y / Math.max(1, h - rect[i][3]), 0, 1000));
  }

  private static String durability(ItemStack s) {
    return s.getMaxDamage() > 0 ? String.valueOf(s.getMaxDamage() - s.getDamageValue()) : "";
  }

  private static String fit(String value, int width) {
    var font = Minecraft.getInstance().font;
    if (font.width(label(value)) <= width) return value;
    while (!value.isEmpty() && font.width(label(value + "…")) > width)
      value = value.substring(0, value.offsetByCodePoints(value.length(), -1));
    return value + "…";
  }

  public static void draw(GuiGraphicsExtractor g, boolean edit) {
    Minecraft m = Minecraft.getInstance();
    var p = m.player;
    if (p == null) return;
    var target = m.crosshairPickEntity instanceof LivingEntity living ? living : null;
    var effects = p.getActiveEffects();
    var timers = new LinkedHashMap<net.minecraft.resources.Identifier, ItemStack>();
    var cd = p.getCooldowns();
    if (on("Cooldowns")) {
      var inv = p.getInventory();
      for (int i = 0; i < inv.getContainerSize(); i++) {
        ItemStack stack = inv.getItem(i);
        if (!stack.isEmpty() && cd.isOnCooldown(stack))
          timers.putIfAbsent(cd.getCooldownGroup(stack), stack);
      }
    }
    for (int i = 0; i < 6; i++) {
      String id = groups[2][i];
      int[] r = rect[i];
      r[2] = 0;
      if (!on(id)) continue;
      int rows =
          switch (i) {
            case 1 -> timers.size();
            case 2 -> effects.size();
            case 3 -> target == null ? 0 : 1;
            case 4 ->
                Arrays.stream(armor).anyMatch(slot -> !p.getItemBySlot(slot).isEmpty()) ? 1 : 0;
            default -> 1;
          };
      if (rows == 0 && !edit) continue;
      int w =
          switch (i) {
            case 4 -> 106;
            case 5 -> 104;
            default -> 160;
          };
      int h =
          rows == 0
              ? 21
              : switch (i) {
                case 1, 2 -> 20 + rows * 18;
                case 3 -> 66;
                case 4 -> 36;
                default -> 22;
              };
      float scale =
          Math.min(
              .75f + get(id + ".Масштаб", 1, 3) * .25f,
              Math.min(g.guiWidth() / (float) w, g.guiHeight() / (float) h));
      r[2] = Math.round(w * scale);
      r[3] = Math.round(h * scale);
      r[0] = (g.guiWidth() - r[2]) * get(id + ".x", xs[i], 1000) / 1000;
      r[1] = (g.guiHeight() - r[3]) * get(id + ".y", ys[i], 1000) / 1000;
      g.pose().pushMatrix();
      g.pose().translate(r[0], r[1]).scale(scale);
      matte(g, 0, 0, w, h, 193);
      if (i == 1 || i == 2 || rows == 0) text(g, id, 7, 6, -1);
      if (rows > 0)
        switch (i) {
          case 0 -> {
            logo(g, 4, 3, 16);
            text(g, "MilVisuals", 23, 7, -1);
            var info =
                m.getConnection() == null ? null : m.getConnection().getPlayerInfo(p.getUUID());
            String ping = info == null ? "" : "   " + info.getLatency() + " ms";
            text(g, fit(m.getFps() + " FPS" + ping, 78), 77, 7, 0xffdddddd);
          }
          case 1 -> {
            int y = 17;
            for (ItemStack stack : timers.values()) {
              g.item(stack, 4, y);
              text(g, fit(stack.getHoverName().getString(), 91), 24, y + 4, -1);
              int ticks = Effects.remaining(cd, stack);
              if (ticks > 0)
                text(g, String.format(Locale.ROOT, "%.2f", ticks / 20.), 119, y + 4, -1);
              y += 18;
            }
          }
          case 2 -> {
            int y = 17;
            for (var effect : effects) {
              g.blitSprite(
                  RenderPipelines.GUI_TEXTURED,
                  Hud.getMobEffectSprite(effect.getEffect()),
                  5,
                  y,
                  15,
                  15);
              int seconds = (effect.getDuration() + 19) / 20;
              String timer =
                  effect.isInfiniteDuration()
                      ? "∞"
                      : String.format(Locale.ROOT, "%d:%02d", seconds / 60, seconds % 60);
              text(
                  g,
                  fit(Component.translatable(effect.getDescriptionId()).getString(), 78),
                  24,
                  y + 4,
                  -1);
              text(g, "" + (effect.getAmplifier() + 1), 104, y + 4, -1);
              text(g, timer, 122, y + 4, -1);
              y += 18;
            }
          }
          case 3 -> {
            if (target instanceof AbstractClientPlayer a)
              PlayerFaceExtractor.extractRenderState(g, a.getSkin(), 6, 5, 22);
            text(g, fit(target.getName().getString(), 84), 33, 6, -1);
            text(g, Math.round(target.getHealth()) + " HP", 119, 6, -1);
            float ratio = Math.clamp(target.getHealth() / Math.max(1, target.getMaxHealth()), 0, 1);
            health =
                last == target.getId()
                    ? health
                        + (1 - (float) Math.exp((lastFrame - System.nanoTime()) / 130000000.))
                            * (ratio - health)
                    : ratio;
            lastFrame = System.nanoTime();
            last = target.getId();
            g.fill(33, 20, 152, 23, 0xff494949);
            g.fill(33, 20, 33 + Math.round(119 * health), 23, -1);
            g.item(
                target.getMainArm() == HumanoidArm.RIGHT
                    ? target.getOffhandItem()
                    : target.getMainHandItem(),
                5,
                32);
            g.item(
                target.getMainArm() == HumanoidArm.RIGHT
                    ? target.getMainHandItem()
                    : target.getOffhandItem(),
                138,
                32);
            equipment(g, target, 28, 32);
          }
          case 4 -> equipment(g, p, 4, 4);
          case 5 -> text(g, fit(p.getName().getString(), 92), 6, 7, -1);
        }
      g.pose().popMatrix();
    }
  }

  private static void equipment(GuiGraphicsExtractor g, LivingEntity entity, int x, int y) {
    for (EquipmentSlot slot : armor) {
      ItemStack s = entity.getItemBySlot(slot);
      if (!s.isEmpty()) {
        g.item(s, x + 3, y);
        text(g, durability(s), x, y + 18, -1);
      }
      x += 25;
    }
  }
}

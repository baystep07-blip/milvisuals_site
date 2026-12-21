package mil.space;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.*;
import net.minecraft.resources.Identifier;

public final class Ui {
  static final Identifier LOGO = Identifier.fromNamespaceAndPath("milspace", "textures/logo.png");
  static final FontDescription FONT =
      new FontDescription.Resource(Identifier.fromNamespaceAndPath("milspace", "manrope"));

  static Component label(String text) {
    return Component.literal(text).withStyle(s -> s.withFont(FONT));
  }

  static void text(GuiGraphicsExtractor g, String s, int x, int y, int color) {
    g.text(Minecraft.getInstance().font, label(s), x, y, color, false);
  }

  static void logo(GuiGraphicsExtractor g, int x, int y, int size) {
    g.blit(RenderPipelines.GUI_TEXTURED, LOGO, x, y, 0, 0, size, size, size, size, -1);
  }

  public static void matte(GuiGraphicsExtractor g, int x, int y, int w, int h, int alpha) {
    box(g, x, y, w, h, 6, 0x44afbadc);
    box(g, x + 1, y + 1, w - 2, h - 2, 5, (alpha << 24) | 0x10101a);
    g.fill(x + 6, y + 1, x + w - 6, y + 2, 0x22ffffff);
  }

  public static void box(GuiGraphicsExtractor g, int x, int y, int w, int h, int r, int c) {
    g.fill(x, y + r, x + w, y + h - r, c);
    for (int i = 0; i < r; i++) {
      int edge = (int) Math.round(r - Math.sqrt(r * r - Math.pow(r - i - .5, 2)));
      g.fill(x + edge, y + i, x + w - edge, y + i + 1, c);
      g.fill(x + edge, y + h - i - 1, x + w - edge, y + h - i, c);
    }
  }
}

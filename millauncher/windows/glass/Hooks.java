package mil.space.mixin;

import static mil.space.Modules.*;

import com.mojang.blaze3d.vertex.PoseStack;
import java.util.*;
import mil.space.*;
import net.minecraft.client.*;
import net.minecraft.client.gui.*;
import net.minecraft.client.multiplayer.*;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.*;
import net.minecraft.client.renderer.entity.*;
import net.minecraft.client.renderer.entity.state.*;
import net.minecraft.client.renderer.fog.*;
import net.minecraft.client.renderer.state.*;
import net.minecraft.client.renderer.state.level.*;
import net.minecraft.network.protocol.game.*;
import net.minecraft.resources.Identifier;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.boss.enderdragon.EndCrystal;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.*;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(Hud.class)
abstract class HudHook {
  @Unique private float milSlot;
  @Unique private long milFrame;

  @Redirect(
      method = "extractItemHotbar",
      at =
          @At(
              value = "INVOKE",
              target =
                  "Lnet/minecraft/client/gui/GuiGraphicsExtractor;blitSprite(Lcom/mojang/blaze3d/pipeline/RenderPipeline;Lnet/minecraft/resources/Identifier;IIII)V"))
  private void milBar(
      GuiGraphicsExtractor g,
      com.mojang.blaze3d.pipeline.RenderPipeline pipe,
      Identifier sprite,
      int x,
      int y,
      int w,
      int h) {
    String path = sprite.getPath();
    if (!on("Hotbar") || !path.startsWith("hud/hotbar") || path.contains("attack")) {
      g.blitSprite(pipe, sprite, x, y, w, h);
      return;
    }
    if (path.equals("hud/hotbar_selection")) {
      long t = System.nanoTime();
      float duration = strength("Hotbar", "Плавность") * 150000000;
      milSlot =
          duration == 0
              ? x
              : milSlot + (x - milSlot) * (1 - (float) Math.exp((milFrame - t) / duration));
      milFrame = t;
      Ui.box(g, Math.round(milSlot) + 1, y + 1, 22, 22, 5, 0x66c6cfff);
      Ui.box(g, Math.round(milSlot) + 6, y + 20, 12, 2, 1, 0xfff0edff);
    } else Ui.matte(g, x, y, w, h, (int) (114 + 120 * strength("Hotbar", "Матирование")));
  }

  @Inject(method = "extractRenderState", at = @At("TAIL"))
  private void draw(GuiGraphicsExtractor g, DeltaTracker d, CallbackInfo ci) {
    var gui = Minecraft.getInstance().gui;
    if (!gui.hud.isHidden() && !(gui.screen() instanceof OrbitScreen)) Overlay.draw(g, false);
  }

  @Inject(method = "extractBossOverlay", at = @At("HEAD"), cancellable = true)
  private void boss(CallbackInfo ci) {
    if (!on("Bossbar")) ci.cancel();
  }

  @Inject(method = "extractScoreboardSidebar", at = @At("HEAD"), cancellable = true)
  private void board(CallbackInfo ci) {
    if (!on("Scoreboard")) ci.cancel();
  }

  @Inject(method = "extractEffects", at = @At("HEAD"), cancellable = true)
  private void effects(CallbackInfo ci) {
    if (on("Potions")) ci.cancel();
  }
}

@Mixin(targets = "net.minecraft.client.gui.Hud$HeartType")
abstract class Hearts {
  @Inject(method = "forPlayer", at = @At("RETURN"), cancellable = true)
  private static void hearts(CallbackInfoReturnable<Object> cir) {
    if (!on("Чёрные сердца")
        && cir.getReturnValue() instanceof Enum<?> type
        && type.name().equals("WITHERED"))
      cir.setReturnValue(type.getDeclaringClass().getEnumConstants()[1]);
  }
}

@Mixin(ItemCooldowns.class)
abstract class Clock implements Effects.CooldownClock {
  @Shadow private int tickCount;
  @Unique private final Map<Identifier, Integer> milEnds = new HashMap<>();

  @Inject(method = "addCooldown(Lnet/minecraft/resources/Identifier;I)V", at = @At("TAIL"))
  private void add(Identifier key, int duration, CallbackInfo ci) {
    milEnds.put(key, tickCount + duration);
  }

  @Inject(method = "onCooldownEnded", at = @At("HEAD"))
  private void remove(Identifier key, CallbackInfo ci) {
    milEnds.remove(key);
  }

  public int milTicks(ItemStack stack) {
    var id = ((ItemCooldowns) (Object) this).getCooldownGroup(stack);
    return Math.max(0, milEnds.getOrDefault(id, tickCount) - tickCount);
  }
}

@Mixin(Minecraft.class)
abstract class ClientHook {
  @Inject(method = "tick", at = @At("TAIL"))
  private void visualTick(CallbackInfo ci) {
    if (!Minecraft.getInstance().isPaused()) Effects.tick();
  }

  @Inject(method = "shouldEntityAppearGlowing", at = @At("HEAD"), cancellable = true)
  private void glow(Entity e, CallbackInfoReturnable<Boolean> cir) {
    if (!on("Свечение игроков") && e instanceof Player) cir.setReturnValue(false);
  }
}

@Mixin(ClientPacketListener.class)
abstract class Events {
  @Inject(method = "handleDamageEvent", at = @At("TAIL"))
  private void hit(ClientboundDamageEventPacket event, CallbackInfo ci) {
    Minecraft m = Minecraft.getInstance();
    if (m.player != null
        && event.sourceCauseId() == m.player.getId()
        && m.level.getEntity(event.entityId()) instanceof LivingEntity target) Effects.hit(target);
  }

  @Inject(method = "handleEntityEvent", at = @At("TAIL"))
  private void totem(ClientboundEntityEventPacket event, CallbackInfo ci) {
    Minecraft m = Minecraft.getInstance();
    if (on("Totem Sound")
        && event.getEventId() == 35
        && m.level != null
        && event.getEntity(m.level) == m.player) Effects.sound("Totem Sound");
  }
}

@Mixin(GameRenderer.class)
abstract class Shake {
  @Inject(
      method = {"bobHurt", "bobView"},
      at = @At("HEAD"),
      cancellable = true)
  private void shake(CallbackInfo ci) {
    if (!on("Тряска камеры")) ci.cancel();
  }
}

@Mixin(ScreenEffectRenderer.class)
abstract class ScreenFx {
  @Inject(method = "submitFire", at = @At("HEAD"), cancellable = true)
  private static void fire(CallbackInfo ci) {
    if (!on("Огонь")) ci.cancel();
  }

  @Inject(method = "renderItemActivationAnimation", at = @At("HEAD"), cancellable = true)
  private void totem(CallbackInfo ci) {
    if (!on("Анимация тотема")) ci.cancel();
  }
}

@Mixin(WeatherEffectRenderer.class)
abstract class Rain {
  @Inject(method = "render", at = @At("HEAD"), cancellable = true)
  private void weather(CallbackInfo ci) {
    if (!on("Погода") || on("Weather") && choice("Weather", "Сезон") < 3) ci.cancel();
  }
}

@Mixin(SkyRenderer.class)
abstract class Sky {
  @Inject(method = "extractRenderState", at = @At("TAIL"))
  private void sky(
      ClientLevel world, float delta, Camera camera, SkyRenderState state, CallbackInfo ci) {
    Effects.sky(state);
  }
}

@Mixin(LightmapRenderStateExtractor.class)
abstract class Light {
  @Inject(method = "extract", at = @At("TAIL"))
  private void light(LightmapRenderState s, float delta, CallbackInfo ci) {
    if (!s.needsUpdate || s.skyLightColor == null) return;
    float f = Effects.season();
    int mode = choice("Weather", "Сезон");
    if (f > .001f) {
      var tint =
          switch (mode) {
            case 0 -> new org.joml.Vector3f(.8f, .89f, 1);
            case 1 -> new org.joml.Vector3f(1, .89f, .7f);
            default -> new org.joml.Vector3f(.86f, 1, .86f);
          };
      s.skyLightColor = new org.joml.Vector3f(s.skyLightColor).lerp(tint, f * .5f);
    }
    if (on("Custom World"))
      s.skyFactor +=
          (choice("Custom World", "Время") == 2 ? .13f - s.skyFactor : 1 - s.skyFactor)
              * strength("Custom World", "Сила");
  }
}

@Mixin(FogRenderer.class)
abstract class Fog {
  @Inject(method = "setupFog", at = @At("RETURN"))
  private void fog(CallbackInfoReturnable<FogData> cir) {
    if (!on("Custom World")) return;
    FogData f = cir.getReturnValue();
    float amount = strength("Custom World", "Сила");
    int c = color("Custom World");
    f.color.lerp(
        new org.joml.Vector4f((c >> 16) / 255f, (c >> 8 & 255) / 255f, (c & 255) / 255f, f.color.w),
        amount * .45f);
    float ratio = 1 - .65f * strength("Custom World", "Туман") * amount;
    f.renderDistanceStart *= ratio;
    f.renderDistanceEnd *= ratio;
  }
}

@Mixin(Projection.class)
abstract class Aspect {
  @ModifyVariable(method = "setupPerspective", at = @At("HEAD"), argsOnly = true, ordinal = 3)
  private float width(float w) {
    if (!on("Aspect Ratio")) return w;
    var window = Minecraft.getInstance().getWindow();
    float ratio =
        switch (choice("Aspect Ratio", "Формат")) {
          case 1 -> 16f / 9;
          case 2 -> 1.6f;
          case 3 -> 21f / 9;
          default -> 4f / 3;
        };
    return w * ratio * window.getHeight() / Math.max(1, window.getWidth());
  }
}

@Mixin(LevelRenderer.class)
abstract class Outline {
  @Inject(method = "submitEntities", at = @At("TAIL"))
  private void geometry(
      PoseStack pose, LevelRenderState state, SubmitNodeCollector nodes, CallbackInfo ci) {
    Geometry.submit(pose, nodes, state.cameraRenderState.pos);
  }

  @ModifyVariable(method = "submitHitOutline", at = @At("HEAD"), argsOnly = true, ordinal = 0)
  private int colorOutline(int c) {
    return on("Block Overlay") ? tint("Block Overlay") : c;
  }
}

@Mixin(EndCrystalRenderer.class)
abstract class Crystals {
  @Inject(
      method =
          "extractRenderState(Lnet/minecraft/world/entity/boss/enderdragon/EndCrystal;Lnet/minecraft/client/renderer/entity/state/EndCrystalRenderState;F)V",
      at = @At("TAIL"))
  private void crystal(EndCrystal e, EndCrystalRenderState s, float delta, CallbackInfo ci) {
    if (on("Crystal Color")) s.outlineColor = tint("Crystal Color");
  }
}

@Mixin(ItemEntityRenderer.class)
abstract class Items {
  @Inject(
      method =
          "extractRenderState(Lnet/minecraft/world/entity/item/ItemEntity;Lnet/minecraft/client/renderer/entity/state/ItemEntityRenderState;F)V",
      at = @At("TAIL"))
  private void item(ItemEntity e, ItemEntityRenderState s, float delta, CallbackInfo ci) {
    if (on("Item Physics") && e.onGround()) {
      s.bobOffset = 0;
      s.ageInTicks = e.getId() * 17f;
    }
  }

  @Inject(
      method =
          "submit(Lnet/minecraft/client/renderer/entity/state/ItemEntityRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;Lnet/minecraft/client/renderer/state/level/CameraRenderState;)V",
      at =
          @At(
              value = "INVOKE",
              target = "Lcom/mojang/blaze3d/vertex/PoseStack;pushPose()V",
              shift = At.Shift.AFTER),
      require = 0)
  private void tilt(
      ItemEntityRenderState s,
      PoseStack pose,
      SubmitNodeCollector nodes,
      CameraRenderState camera,
      CallbackInfo ci) {
    if (on("Item Physics") && s.bobOffset == 0)
      pose.mulPose(
          com.mojang.math.Axis.XP.rotationDegrees(90 * strength("Item Physics", "Наклон")));
  }
}

@Mixin(ItemInHandRenderer.class)
abstract class Hands {
  @Inject(method = "submitArmWithItem", at = @At("HEAD"))
  private void pre(
      AbstractClientPlayer p,
      float a,
      float b,
      InteractionHand hand,
      float swing,
      ItemStack item,
      float c,
      PoseStack pose,
      SubmitNodeCollector n,
      int light,
      CallbackInfo ci) {
    pose.pushPose();
    Effects.hands(
        pose, (p.getMainArm() == HumanoidArm.RIGHT) == (hand == InteractionHand.MAIN_HAND), swing);
  }

  @ModifyVariable(method = "submitArmWithItem", at = @At("HEAD"), argsOnly = true, ordinal = 0)
  private int light(int light) {
    return on("3D Hands")
        ? Math.max(light & 255, Math.round(15 * strength("3D Hands", "Свет")) * 16)
            | (light & 0xffff0000)
        : light;
  }

  @Inject(method = "submitArmWithItem", at = @At("RETURN"))
  private void post(
      AbstractClientPlayer p,
      float a,
      float b,
      InteractionHand hand,
      float swing,
      ItemStack item,
      float c,
      PoseStack pose,
      SubmitNodeCollector n,
      int light,
      CallbackInfo ci) {
    pose.popPose();
  }
}

@Mixin(net.minecraft.client.renderer.texture.SimpleTexture.class)
abstract class Glint {
  @Inject(method = "loadContents", at = @At("RETURN"))
  private void colorGlint(
      CallbackInfoReturnable<net.minecraft.client.renderer.texture.TextureContents> cir) {
    if (!on("Enchant Color")) return;
    String path =
        ((net.minecraft.client.renderer.texture.SimpleTexture) (Object) this)
            .resourceId()
            .getPath();
    if (!path.startsWith("textures/misc/enchanted_glint_")) return;
    var img = cir.getReturnValue().image();
    for (int y = 0; y < img.getHeight(); y++) {
      int rgb =
          choice("Enchant Color", "Режим") == 0
              ? color("Enchant Color")
              : java.awt.Color.HSBtoRGB(y / (float) img.getHeight(), .7f, 1);
      for (int x = 0; x < img.getWidth(); x++) {
        int p = img.getPixel(x, y);
        int k = Math.max(p & 255, Math.max(p >> 8 & 255, p >> 16 & 255));
        img.setPixel(
            x,
            y,
            (p & 0xff000000)
                | ((rgb >> 16 & 255) * k / 255 << 16)
                | ((rgb >> 8 & 255) * k / 255 << 8)
                | (rgb & 255) * k / 255);
      }
    }
  }
}

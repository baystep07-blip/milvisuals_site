package mil.space;

import static mil.space.Modules.*;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import java.util.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.state.level.SkyRenderState;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.*;
import net.minecraft.sounds.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.item.*;
import net.minecraft.world.level.block.Blocks;

public final class Effects {
  private static final Random rng = new Random();
  private static final float[][] modes = {
    {.02f, .02f, 0, 1.04f, 2},
    {.04f, -.05f, -.26f, 1.15f, 12},
    {-.12f, -.12f, -.12f, 1.12f, -14},
    {-.1f, -.04f, 0, .72f, 4},
    {.16f, .03f, -.13f, 1.05f, 20},
    {-.06f, .12f, 0, .9f, -9},
    {0, 0, .04f, 1, 6},
    {-.14f, -.18f, 0, .56f, 0},
    {.02f, .04f, -.1f, 1.08f, -6},
    {0, 0, 0, 1, 0}
  };
  private static final float[][] motion = new float[2][5];
  private static final long[] previous = new long[2];
  private static float angle, weatherMix;
  static float skyMix;
  private static LivingEntity victim;
  private static int expires;

  public static int remaining(ItemCooldowns cd, ItemStack stack) {
    // The client exposes a fraction, so use the group's authoritative tick interval.
    return ((CooldownClock) cd).milTicks(stack);
  }

  public interface CooldownClock {
    int milTicks(ItemStack stack);
  }

  public static void hands(PoseStack pose, boolean right, float swing) {
    int i = right ? 0 : 1;
    float sign = right ? 1 : -1;
    if (on("Custom Hand")) {
      String key = "Custom Hand" + i;
      int mode = get("Custom Hand.Режим", 0, 9);
      float[] base = modes[mode], last = motion[i];
      long now = System.nanoTime();
      double t = now / 1e9;
      float f =
          1
              - (float)
                  Math.exp(-(now - previous[i]) / 1e9 / (.001 + .22 * strength(key, "Плавность")));
      previous[i] = now;
      float wave = (float) Math.sin(t * (mode == 5 ? 2 : 4)) * strength(key, "Качание");
      float[] targets = {
        base[0] + strength(key, "X") - .5f,
        base[1] + strength(key, "Y") - .5f + wave * (mode == 5 ? .12f : .025f),
        base[2] + strength(key, "Z") - .5f + (mode == 6 ? swing * .22f : 0),
        base[3] * (.5f + strength(key, "Масштаб")),
        base[4]
            + (strength(key, "Поворот") - .5f) * 100
            + (mode == 6 ? swing * 45 : mode == 8 ? wave * 16 : 0)
      };
      for (int j = 0; j < 5; j++) last[j] += (targets[j] - last[j]) * f;
      pose.translate(sign * last[0], last[1], last[2]);
      pose.mulPose(Axis.ZP.rotationDegrees(sign * last[4]));
      pose.scale(last[3], last[3], last[3]);
    }
    if (on("3D Hands")) {
      float depth = strength("3D Hands", "Глубина");
      pose.mulPose(Axis.YP.rotationDegrees(sign * depth * 10));
      pose.scale(1, 1, 1 + depth * .25f);
    }
  }

  public static void sound(String name) {
    var player = Minecraft.getInstance().player;
    if (player == null) return;
    SoundEvent event =
        switch (choice(name, "Звук")) {
          case 1 -> SoundEvents.EXPERIENCE_ORB_PICKUP;
          case 2 -> SoundEvents.ARROW_HIT_PLAYER;
          case 3 -> SoundEvents.BELL_BLOCK;
          default -> SoundEvents.AMETHYST_BLOCK_CHIME;
        };
    player.playSound(event, strength(name, "Громкость"), 1);
  }

  public static void hit(LivingEntity entity) {
    if (on("Hit Sounds")) sound("Hit Sounds");
    if (on("Kill Effect")) {
      victim = entity;
      expires = 40;
    }
  }

  public static float season() {
    return weatherMix;
  }

  public static void sky(SkyRenderState s) {
    if (skyMix > 0) {
      float delta = (float) Math.IEEEremainder(angle - s.sunAngle, 2 * Math.PI) * skyMix;
      s.sunAngle += delta;
      s.moonAngle += delta;
      s.starAngle += delta;
      s.starBrightness += (Math.max(0, -(float) Math.cos(angle)) - s.starBrightness) * skyMix;
      s.skyColor =
          net.minecraft.util.ARGB.srgbLerp(
              skyMix * .55f, s.skyColor, color("Custom World") | 0xff000000);
    }
    if (on("Nebula") && choice("Nebula", "Звёзды") == 0)
      s.starBrightness = Math.max(s.starBrightness, strength("Nebula", "Сила"));
  }

  public static void tick() {
    Minecraft m = Minecraft.getInstance();
    var p = m.player;
    var world = m.level;
    Geometry.tick();
    if (p == null || world == null) {
      victim = null;
      return;
    }
    float target = get("Custom World.Время", 0, 3) * (float) Math.PI / 2;
    angle += .09f * (float) Math.IEEEremainder(target - angle, 2 * Math.PI);
    skyMix += .1f * ((on("Custom World") ? strength("Custom World", "Сила") : 0) - skyMix);
    if (skyMix < .001f) skyMix = 0;
    int season = choice("Weather", "Сезон");
    weatherMix +=
        .1f * ((on("Weather") && season < 3 ? strength("Weather", "Сила") : 0) - weatherMix);
    double x = p.getX(), y = p.getY(), z = p.getZ();
    if (victim != null) {
      if (victim.level() != world || --expires <= 0) victim = null;
      else if (victim.isDeadOrDying()) {
        for (int n = 0; n < 32 * strength("Kill Effect", "Плотность"); n++)
          dust(
              "Kill Effect",
              victim.getX() + rng.nextGaussian() * .4,
              victim.getY() + rng.nextDouble() * 2,
              victim.getZ() + rng.nextGaussian() * .4,
              1);
        victim = null;
      }
    }
    if (on("Weather") && season < 3) {
      int budget =
          (int)
              (weatherMix * strength("Weather", "Качество") * (season == 0 ? 28 : 6)
                  + rng.nextFloat());
      for (int i = 0; i < budget; i++) {
        double a = x + rng.nextGaussian() * 5,
            b = y + 2 + rng.nextDouble() * 7,
            c = z + rng.nextGaussian() * 5;
        if (world.canSeeSky(BlockPos.containing(a, b, c)))
          world.addParticle(
              season == 0
                  ? ParticleTypes.SNOWFLAKE
                  : season == 1 ? ParticleTypes.PALE_OAK_LEAVES : ParticleTypes.CHERRY_LEAVES,
              a,
              b,
              c,
              .05,
              -.12,
              0);
      }
    }
    if (on("World Particles")) {
      String name = "World Particles";
      double dist = 2 + strength(name, "Дальность") * 12;
      for (int i = 0; i < strength(name, "Количество") * 8; i++) {
        ParticleOptions type =
            switch (choice(name, "Вид")) {
              case 1 -> ParticleTypes.END_ROD;
              case 2 -> ParticleTypes.CHERRY_LEAVES;
              default ->
                  new DustParticleOptions(color(name), .3f + strength(name, "Размер") * 1.7f);
            };
        var particle =
            m.particleEngine.createParticle(
                type,
                x + (rng.nextDouble() * 2 - 1) * dist,
                y + rng.nextDouble() * 5,
                z + (rng.nextDouble() * 2 - 1) * dist,
                0,
                0,
                0);
        if (particle != null) {
          particle.scale(.35f + strength(name, "Размер") * 1.3f);
          particle.setParticleSpeed(
              0,
              (type == ParticleTypes.CHERRY_LEAVES ? -1 : 1) * strength(name, "Скорость") * .13,
              0);
        }
      }
    }
    if (on("Nebula")
        && choice("Nebula", "Паутина") == 0
        && m.hitResult instanceof net.minecraft.world.phys.BlockHitResult hit) {
      BlockPos pos = hit.getBlockPos();
      if (world.getBlockState(pos).is(Blocks.COBWEB))
        for (int i = 0; i < strength("Nebula", "Сила") * 6; i++)
          dust(
              "Nebula",
              pos.getX() + rng.nextDouble(),
              pos.getY() + rng.nextDouble(),
              pos.getZ() + rng.nextDouble(),
              .5f);
    }
  }

  private static void dust(String name, double x, double y, double z, float size) {
    Minecraft.getInstance()
        .level
        .addParticle(new DustParticleOptions(color(name), size), x, y, z, 0, 0, 0);
  }
}

package mil.space;

import static mil.space.Modules.*;

import com.mojang.blaze3d.vertex.*;
import java.util.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.SubmitNodeCollector;
import net.minecraft.client.renderer.rendertype.RenderTypes;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;

public final class Geometry {
  private record Step(Vec3 pos, long tick) {}

  private static final ArrayDeque<Step> footprints = new ArrayDeque<>();
  private static final ArrayDeque<Vec3> trail = new ArrayDeque<>();
  private static List<BlockPos> snow = List.of();
  private static int age;
  private static java.lang.ref.WeakReference<Object> level =
      new java.lang.ref.WeakReference<>(null);

  public static void tick() {
    var game = Minecraft.getInstance();
    var p = game.player;
    var world = game.level;
    if (level.get() != world) {
      level = new java.lang.ref.WeakReference<>(world);
      footprints.clear();
      trail.clear();
      snow = List.of();
    }
    if (p == null || world == null) return;
    age++;
    if (on("Trails")) {
      if (!trail.isEmpty() && trail.getLast().distanceToSqr(p.position()) > 16) trail.clear();
      trail.addLast(p.position());
      while (trail.size() > 3 + strength("Trails", "Плотность") * 20) trail.removeFirst();
    } else trail.clear();
    if (!on("Weather") || choice("Weather", "Сезон") != 0 || strength("Weather", "Сила") == 0) {
      snow = List.of();
      footprints.clear();
      return;
    }
    while (!footprints.isEmpty() && age - footprints.getFirst().tick > 100)
      footprints.removeFirst();
    if (p.onGround()
        && world.canSeeSky(p.blockPosition())
        && (footprints.isEmpty() || footprints.getLast().pos.distanceToSqr(p.position()) > .25))
      footprints.addLast(new Step(p.position(), age));
    if (age % 10 != 0) return;
    int radius = 2 + get("Weather.Качество", 2, 4) * 2;
    var blocks = new ArrayList<BlockPos>();
    for (int x = -radius; x <= radius; x++)
      for (int z = -radius; z <= radius; z++) {
        int bx = p.getBlockX() + x, bz = p.getBlockZ() + z;
        if (!world.hasChunkAt(new BlockPos(bx, p.getBlockY(), bz))) continue;
        int y = world.getHeight(Heightmap.Types.MOTION_BLOCKING, bx, bz);
        if (Math.abs(y - p.getY()) > 6) continue;
        var pos = new BlockPos(bx, y - 1, bz);
        if (world.getBlockState(pos).isCollisionShapeFullBlock(world, pos)) blocks.add(pos.above());
      }
    snow = List.copyOf(blocks);
  }

  private static void vertex(VertexConsumer out, PoseStack.Pose pose, Vec3 pos, int color) {
    out.addVertex(pose, (float) pos.x, (float) pos.y, (float) pos.z).setColor(color);
  }

  private static void patch(
      VertexConsumer out, PoseStack.Pose pose, Vec3 pos, double w, double h, int color) {
    vertex(out, pose, pos, color);
    vertex(out, pose, pos.add(0, 0, h), color);
    vertex(out, pose, pos.add(w, 0, h), color);
    vertex(out, pose, pos.add(w, 0, 0), color);
  }

  public static void submit(PoseStack stack, SubmitNodeCollector collector, Vec3 camera) {
    var game = Minecraft.getInstance();
    var p = game.player;
    if (p == null) return;
    if (game.level.dimension().equals(net.minecraft.world.level.Level.OVERWORLD))
      Nebula.sky(stack, collector);
    if (on("Nebula") && choice("Nebula", "Туманность") == 0) Nebula.draw(stack, collector);
    boolean hat = on("China Hat") && !game.options.getCameraType().isFirstPerson();
    if (!hat && trail.isEmpty() && snow.isEmpty()) return;
    Vec3 center = p.position().subtract(camera).add(0, p.getBbHeight() + .19, 0);
    int segments = 12 + get("China Hat.Плотность", 2, 4) * 8;
    int hatColor = color("China Hat");
    int ribbon = color("Trails");
    var path = List.copyOf(trail);
    var prints = List.copyOf(footprints);
    var patches = snow;
    int snowColor = ((int) (strength("Weather", "Сила") * 212) << 24) | 0xe6efff;
    collector.submitCustomGeometry(
        stack,
        RenderTypes.debugQuads(),
        (pose, out) -> {
          for (var pos : patches)
            patch(
                out,
                pose,
                new Vec3(pos.getX(), pos.getY() + .006, pos.getZ()).subtract(camera),
                1,
                1,
                snowColor);
          for (var step : prints)
            patch(out, pose, step.pos.subtract(camera).add(-.07, .012, -.12), .14, .24, 0x87445265);
          if (hat) {
            for (int i = 0; i < segments; i++) {
              double a = i * 2 * Math.PI / segments, b = (i + 1) * 2 * Math.PI / segments;
              Vec3 tip = center.add(0, .25, 0);
              vertex(out, pose, tip, 0xffffffff);
              vertex(
                  out,
                  pose,
                  center.add(.48 * Math.cos(b), 0, .48 * Math.sin(b)),
                  0xc0000000 | hatColor);
              vertex(
                  out,
                  pose,
                  center.add(.48 * Math.cos(a), 0, .48 * Math.sin(a)),
                  0xc0000000 | hatColor);
              vertex(out, pose, tip, 0xffffffff);
              vertex(out, pose, tip, 0xffffffff);
              vertex(
                  out,
                  pose,
                  center.add(.48 * Math.cos(a), 0, .48 * Math.sin(a)),
                  0xc0000000 | hatColor);
              vertex(
                  out,
                  pose,
                  center.add(.48 * Math.cos(b), 0, .48 * Math.sin(b)),
                  0xc0000000 | hatColor);
              vertex(out, pose, tip, 0xffffffff);
            }
          }
          for (int i = 1; i < path.size(); i++) {
            Vec3 a = path.get(i - 1).subtract(camera), b = path.get(i).subtract(camera);
            int c = ribbon | (i * 175 / path.size() << 24);
            vertex(out, pose, a, c);
            vertex(out, pose, b, c);
            vertex(out, pose, b.add(0, 1, 0), ribbon);
            vertex(out, pose, a.add(0, 1, 0), ribbon);
          }
        });
  }
}

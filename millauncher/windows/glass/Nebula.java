package mil.space;

import static mil.space.Modules.*;

import com.mojang.blaze3d.pipeline.*;
import com.mojang.blaze3d.vertex.PoseStack;
import mil.space.mixin.TypeFactory;
import net.minecraft.client.renderer.*;
import net.minecraft.client.renderer.rendertype.*;
import net.minecraft.resources.Identifier;

final class Nebula {
  private static final RenderType CLOUDS = make("nebula"), SKY = make("sky");

  private static RenderType make(String name) {
    RenderPipeline base = RenderPipelines.DEBUG_QUADS;
    var id = Identifier.fromNamespaceAndPath("milspace", "core/" + name);
    var builder =
        RenderPipeline.builder()
            .withLocation(id)
            .withVertexShader(id)
            .withFragmentShader(id)
            .withColorTargetState(base.getColorTargetState())
            .withDepthStencilState(
                new DepthStencilState(DepthStencilState.DEFAULT.depthTest(), false))
            .withVertexBinding(0, base.getVertexFormatBinding(0))
            .withPrimitiveTopology(base.getPrimitiveTopology())
            .withCull(false);
    base.getBindGroupLayouts().forEach(builder::withBindGroupLayout);
    return TypeFactory.milCreate(
        "milspace_" + name, RenderSetup.builder(builder.build()).createRenderSetup());
  }

  static void draw(PoseStack stack, SubmitNodeCollector nodes) {
    int color = color("Nebula") | ((int) (strength("Nebula", "Сила") * 200) << 24);
    int preset = choice("Nebula", "Пресет");
    float angle = (System.currentTimeMillis() % 360000) / 1000f;
    stack.pushPose();
    stack.mulPose(com.mojang.math.Axis.YP.rotationDegrees(angle + 60 * preset));
    nodes.submitCustomGeometry(
        stack,
        CLOUDS,
        (pose, out) -> {
          out.addVertex(pose, -112, 42, -112).setColor(color);
          out.addVertex(pose, -112, 42, 112).setColor(color);
          out.addVertex(pose, 112, 42, 112).setColor(color);
          out.addVertex(pose, 112, 42, -112).setColor(color);
        });
    stack.popPose();
  }

  private static final int[][] faces = {
    {0, 1, 3, 2}, {0, 4, 5, 1}, {1, 5, 7, 3}, {3, 7, 6, 2}, {2, 6, 4, 0}
  };

  static void sky(PoseStack stack, SubmitNodeCollector nodes) {
    int mode = get("Custom World.Небо", 0, 4);
    if (mode == 4 || !on("Custom World")) return;
    int alpha = (int) (255 * Math.min(1, Effects.skyMix * 2));
    int time = (int) (System.currentTimeMillis() % 180000 * 255 / 180000);
    int packed = (alpha << 24) | (mode << 16) | (time << 8);
    nodes.submitCustomGeometry(
        stack,
        SKY,
        (pose, out) -> {
          for (int[] face : faces)
            for (int v : face)
              out.addVertex(
                      pose,
                      (v & 1) == 0 ? -10 : 10,
                      (v & 4) == 0 ? 10 : -10,
                      (v & 2) == 0 ? -10 : 10)
                  .setColor(packed);
        });
  }
}

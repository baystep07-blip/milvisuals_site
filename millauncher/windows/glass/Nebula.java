package mil.space;

import static mil.space.Modules.*;

import com.mojang.blaze3d.pipeline.*;
import com.mojang.blaze3d.vertex.PoseStack;
import mil.space.mixin.TypeFactory;
import net.minecraft.client.renderer.*;
import net.minecraft.client.renderer.rendertype.*;
import net.minecraft.resources.Identifier;

final class Nebula {
  private static final RenderType CLOUDS = make();

  private static RenderType make() {
    RenderPipeline base = RenderPipelines.DEBUG_QUADS;
    var id = Identifier.fromNamespaceAndPath("milspace", "core/nebula");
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
        "milspace_nebula", RenderSetup.builder(builder.build()).createRenderSetup());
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
}

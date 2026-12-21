package mil.space.mixin;

import net.minecraft.client.renderer.rendertype.*;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Invoker;

@Mixin(RenderType.class)
public interface TypeFactory {
  @Invoker("create")
  static RenderType milCreate(String label, RenderSetup setup) {
    throw new AssertionError();
  }
}

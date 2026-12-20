package mil.space.mixin;
import mil.space.Menu;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import java.lang.reflect.Method;
import java.util.*;

@Mixin(targets="TITLE_CLASS",remap=false)
abstract class Glass {
    @Inject(method="INIT_NAME()V",at=@At("TAIL"),remap=false)
    private void milLayout(CallbackInfo ci) {
        try { Menu.apply(this); }
        catch (ReflectiveOperationException e) { e.printStackTrace(); }
    }
}

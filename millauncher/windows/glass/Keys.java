package mil.space.mixin;
import mil.space.OrbitScreen;
import net.minecraft.client.Minecraft;
import net.minecraft.client.input.KeyEvent;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(targets="net.minecraft.client.KeyboardHandler",remap=false)
abstract class Keys {
 @Inject(method="keyPress",at=@At("HEAD"),cancellable=true,remap=false)
 private void milOpen(long window,int action,KeyEvent event,CallbackInfo ci){
  if(action!=1||event.key()!=344)return;
  Minecraft m=Minecraft.getInstance();
  if(m.player==null||m.gui.overlay()!=null||window!=m.getWindow().handle())return;
  if(m.gui.screen() instanceof OrbitScreen panel) panel.onClose();
  else if(m.gui.screen()==null)m.gui.setScreen(new OrbitScreen());
  else return;
  ci.cancel();
 }
}

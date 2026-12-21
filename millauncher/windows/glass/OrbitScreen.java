package mil.space;
import net.minecraft.client.*;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.client.gui.components.debug.*;
import java.util.*;

public final class OrbitScreen extends Screen {
 private static int page;
 private final long opened=System.nanoTime();
 private final Minecraft client=Minecraft.getInstance();
 private final Options o=client.options;
 private final List<OptionInstance<Boolean>> options=List.of(o.entityShadows(),o.vignette(),o.bobView(),o.ambientOcclusion(),o.hideLightningFlash(),o.highContrastBlockOutline(),o.showSubtitles(),o.showAutosaveIndicator(),o.autoJump(),o.toggleSprint(),o.toggleCrouch(),o.saveChatDrafts(),o.autoSuggestions(),o.enableVsync());
 private final Identifier[] debug={DebugScreenEntries.FPS,DebugScreenEntries.PLAYER_POSITION,DebugScreenEntries.BIOME,DebugScreenEntries.MEMORY};
 private final Identifier[] art={id("panel0"),id("panel1"),id("panel2"),id("switch0"),id("switch1")};
 private static Identifier id(String key){return Identifier.fromNamespaceAndPath("milspace","textures/"+key+".png");}
 public OrbitScreen(){super(Component.literal("MilVisuals"));}
 private boolean state(int i,boolean flip){
  if(i>=6&&i<10){
   Identifier key=debug[i-6];
   boolean on=client.debugEntries.getStatus(key)==DebugScreenEntryStatus.ALWAYS_ON;
   if(flip){
    client.debugEntries.setStatus(key,on?DebugScreenEntryStatus.IN_OVERLAY:DebugScreenEntryStatus.ALWAYS_ON);
    client.debugEntries.save();
   }
   return on;
  }
  OptionInstance<Boolean> option=options.get(i<6?i:i-4);
  boolean on=option.get();
  if(flip){option.set(!on);o.save();}
  return on;
 }
 private double scale(){return Math.min(width/1190.,height/730.);}
 private int left(){return (int)Math.round((width-1080*scale())/2);}
 private int top(){return (int)Math.round((height-640*scale())/2);}
 private int px(int n){return (int)Math.round(n*scale());}
 private int hit(double x,double y){
  x=(x-left())/scale();y=(y-top())/scale();
  if(x>=992&&x<1070&&y>=16&&y<94)return 9;
  for(int i=0;i<3;i++)if(x>=18&&x<250&&y>=157+80*i&&y<225+80*i)return 6+i;
  for(int i=0;i<6;i++){
   double dx=x-308-i%2*370,dy=y-164-i/2*144;
   if(dx>=0&&dx<350&&dy>=0&&dy<124)return i;
  }
  return -1;
 }
 @Override public boolean mouseClicked(MouseButtonEvent e,boolean twice){
  if(e.button()!=0)return false;
  int n=hit(e.x(),e.y());
  if(n==9)onClose();
  else if(n>=6)page=n-6;
  else if(n>=0)state(page*6+n,true);
  return true;
 }
 @Override public boolean isPauseScreen(){return false;}
 @Override public void extractBackground(GuiGraphicsExtractor g,int x,int y,float tick){}
 private void draw(GuiGraphicsExtractor g,int texture,int x,int y,int w,int h,int alpha){
  g.blit(RenderPipelines.GUI_TEXTURED,art[texture],left()+px(x),top()+px(y),0f,0f,px(w),px(h),px(w),px(h),(alpha<<24)|0xffffff);
 }
 @Override public void extractRenderState(GuiGraphicsExtractor g,int x,int y,float tick){
  double t=Math.min(1,(System.nanoTime()-opened)/240000000.);
  int alpha=(int)(255*t*t*(3-2*t));
  draw(g,page,0,0,1080,640,alpha);
  int hover=hit(x,y);
  for(int i=0;i<6;i++){
   int pad=hover==i?3:0;
   draw(g,state(page*6+i,false)?4:3,590+i%2*370-pad,192+i/2*144-pad,48+2*pad,26+2*pad,alpha);
  }
 }
}

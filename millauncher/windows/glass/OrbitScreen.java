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
import java.nio.file.*;

public final class OrbitScreen extends Screen {
 private static int page;
 private final long opened=System.nanoTime();
 private final Minecraft client=Minecraft.getInstance();
 private final Options o=client.options;
 private final List<OptionInstance<Boolean>> options=List.of(o.entityShadows(),o.vignette(),o.bobView(),o.ambientOcclusion(),o.hideLightningFlash(),o.highContrastBlockOutline(),o.showSubtitles(),o.showAutosaveIndicator(),o.autoJump(),o.toggleSprint(),o.toggleCrouch(),o.saveChatDrafts(),o.autoSuggestions(),o.enableVsync());
 private final Identifier[] debug={DebugScreenEntries.FPS,DebugScreenEntries.PLAYER_POSITION,DebugScreenEntries.BIOME,DebugScreenEntries.MEMORY};
 private static final Map<String,Identifier> art=new HashMap<>();
 private final List<Integer> pins=new ArrayList<>();
 private final Path file=Path.of("milvisuals-favorites.txt");
 private final double[] glow=new double[6];
 private long frame=System.nanoTime(),changed=frame;
 private static Identifier id(String key){return Identifier.fromNamespaceAndPath("milspace","textures/"+key+".png");}
 public OrbitScreen(){
  super(Component.literal("MilVisuals"));
  try{
   if(Files.exists(file))for(String line:Files.readAllLines(file)){
    int n=Integer.parseInt(line);
    if(n>=0&&n<18&&!pins.contains(n)&&pins.size()<6)pins.add(n);
   }
  }catch(Exception ex){ex.printStackTrace();}
 }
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
 private int left(){return (int)Math.round((width-960*scale())/2);}
 private int top(){return (int)Math.round((height-566*scale())/2);}
 private int px(int n){return (int)Math.round(n*scale());}
 private int hit(double x,double y){
  x=(x-left())/scale();y=(y-top())/scale();
  if(x>=890&&x<=959&&y>=12&&y<=78)return 10;
  for(int i=0;i<4;i++)if(x>=246+154*i&&x<392+154*i&&y>=20&&y<66)return 6+i;
  for(int i=0;i<(page==3?pins.size():6);i++){
   double dx=x-36-i%2*452,dy=y-174-i/2*108;
   if(dx>=0&&dx<436&&dy>=0&&dy<94)return i;
  }
  return -1;
 }
 private int item(int i){return page==3?pins.get(i):page*6+i;}
 @Override public boolean mouseClicked(MouseButtonEvent e,boolean twice){
  if(e.button()!=0)return false;
  int n=hit(e.x(),e.y());
  if(n==10)onClose();
  else if(n>=6){page=n-6;changed=System.nanoTime();Arrays.fill(glow,0);}
  else if(n>=0){
   int i=item(n);
   double dx=(e.x()-left())/scale()-36-n%2*452;
   if(dx>=311&&dx<362){
    if(!pins.remove(Integer.valueOf(i))){
     if(pins.size()==6){page=3;return true;}
     pins.add(i);
    }
    try{Files.write(file,pins.stream().map(Object::toString).toList());}
    catch(java.io.IOException ex){ex.printStackTrace();}
   }else state(i,true);
  }
  return true;
 }
 @Override public boolean isPauseScreen(){return false;}
 @Override public void extractBackground(GuiGraphicsExtractor g,int x,int y,float tick){}
 private void draw(GuiGraphicsExtractor g,String texture,int x,int y,int w,int h,int alpha){
  g.blit(RenderPipelines.GUI_TEXTURED,art.computeIfAbsent(texture,OrbitScreen::id),left()+px(x),top()+px(y),0f,0f,px(w),px(h),px(w),px(h),(alpha<<24)|0xffffff);
 }
 @Override public void extractRenderState(GuiGraphicsExtractor g,int x,int y,float tick){
  double t=Math.min(1,(System.nanoTime()-opened)/240000000.);
  int alpha=(int)(255*t*t*(3-2*t));
  draw(g,"panel"+page,0,0,960,566,alpha);
  long now=System.nanoTime();
  double step=1-Math.exp(-(now-frame)/80000000.);
  frame=now;
  int hover=hit(x,y);
  if(page==3&&pins.isEmpty())draw(g,"empty",270,288,500,40,alpha);
  for(int i=0;i<(page==3?pins.size():6);i++){
   int k=item(i),l=36+i%2*452,r=174+i/2*108;
   double f=Math.min(1,Math.max(0,(now-changed-i*12000000L)/175000000.));
   int a=(int)(alpha*f*f*(3-2*f));
   if(a==0)continue;
   glow[i]+=((hover==i?1:0)-glow[i])*step;
   draw(g,"tile"+k,l,r,436,94,a);
   if(glow[i]>.01)draw(g,"tilefocus",l,r,436,94,(int)(a*glow[i]));
   draw(g,pins.contains(k)?"pin1":"pin0",l+321,r+31,32,32,a);
   draw(g,state(k,false)?"switch1":"switch0",l+369,r+34,48,26,a);
  }
 }
}

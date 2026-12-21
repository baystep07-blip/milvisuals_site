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
 private final double[] lit=new double[18];
 private final double[] tabLight=new double[4];
 private final double[] glow=new double[6];
 private long frame=System.nanoTime(),changed=frame;
 private static Identifier id(String key){return Identifier.fromNamespaceAndPath("milspace","textures/"+key+".png");}
 public OrbitScreen(){
  super(Component.literal("MilVisuals"));
  for(int i=0;i<18;i++){initial[i]=state(i,false);lit[i]=initial[i]?1:0;}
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
 private final boolean[] initial=new boolean[18];
 private static final String[] labels={"тени сущностей|тени под игроками и мобами","виньетка|затемнение по краям","качание камеры|движение при ходьбе","мягкий свет|плавные тени на блоках","без вспышек|скрыть вспышки молний","контур блока|повышенный контраст","fps|кадры в секунду","координаты|положение игрока","биом|текущая местность","память|использование java","субтитры|подписи звуков","автосохранение|индикатор записи мира","автопрыжок|подъём на блоки","бег|переключение по нажатию","приседание|переключение по нажатию","черновики чата|сохранять введённый текст","подсказки|дополнение команд","вертикальная синхр.|синхронизация кадров"};
 private String query="";
 private boolean search,drag;
 private final List<OptionInstance<Double>> tuning=List.of(o.entityDistanceScaling(),o.gamma(),o.fovEffectScale(),o.gamma(),o.screenEffectScale(),o.gamma(),o.textBackgroundOpacity(),o.textBackgroundOpacity(),o.textBackgroundOpacity(),o.textBackgroundOpacity(),o.textBackgroundOpacity(),o.textBackgroundOpacity(),o.fovEffectScale(),o.fovEffectScale(),o.fovEffectScale(),o.chatOpacity(),o.chatScale(),o.gamma());
 private final String[] titles={"Дальность существ","Яркость","Эффект FOV","Яркость","Эффекты экрана","Яркость","Фон текста","Фон текста","Фон текста","Фон текста","Фон текста","Фон текста","Эффект FOV","Эффект FOV","Эффект FOV","Прозрачность чата","Масштаб чата","Яркость"};
 private double position(int k){double v=tuning.get(k).get();return k==0?(v-.5)/4.5:v;}
 private void tune(int k,double dx){
  double value=Math.max(0,Math.min(1,(dx-18)/256));
  tuning.get(k).set(k==0?.5+Math.round(value*18)*.25:value);
 }

 private int expanded=-1;
 private double scale(){return Math.min(width/1280.,height/730.);}
 private int left(){return (int)Math.round((width-1152*scale())/2);}
 private int top(){return (int)Math.round((height-640*scale())/2);}
 private int px(int n){return (int)Math.round(n*scale());}
 private int item(int index){
  for(int i=0;i<(page==3?pins.size():6);i++){
   int k=page==3?pins.get(i):page*6+i;
   if(labels[k].contains(query)&&index--==0)return k;
  }
  return -1;
 }
 private int row(int n){return 112+n/3*135+(n>=3&&expanded==n-3?198:0);}
 private int col(int n){return 224+n%3*304;}
 private void refresh(){expanded=-1;changed=System.nanoTime();Arrays.fill(glow,0);}
 @Override public boolean charTyped(net.minecraft.client.input.CharacterEvent e){
  if(!search)return false;
  String next=query+e.codepointAsString().toLowerCase(Locale.ROOT);
  if(client.font.width(next)<px(235)){query=next;refresh();}
  return true;
 }
 @Override public boolean keyPressed(net.minecraft.client.input.KeyEvent e){
  if(search){
   if(e.key()==259&&!query.isEmpty()){query=query.substring(0,query.offsetByCodePoints(query.length(),-1));refresh();}
   if(e.key()==256||e.key()==257){search=false;if(e.key()==256){query="";refresh();}}
   return true;
  }
  return super.keyPressed(e);
 }
 @Override public boolean mouseClicked(MouseButtonEvent e,boolean twice){
  drag=false;
  double x=(e.x()-left())/scale(),y=(e.y()-top())/scale();
  search=x>=412&&x<=740&&y>=19&&y<=61;
  if(search)return true;
  if(x>1080&&y<80&&y>=0&&x<=1152){onClose();return true;}
  for(int i=0;i<4;i++)if(x>=12&&x<184&&y>=112+i*72&&y<172+i*72){
   page=i;query="";refresh();return true;
  }
  for(int n=0;n<6;n++){
   int k=item(n);
   if(k<0)break;
   double dx=x-col(n),dy=y-row(n);
   if(dx<0||dx>=292||dy<0)continue;
   if(dy<119){
    if(e.button()==1)expanded=expanded==n?-1:n;
    else if(e.button()==0)state(k,true);
    return true;
   }
   if(n==expanded&&dy>=280&&dy<317&&e.button()==0){drag=true;tune(k,dx);return true;}
   if(n==expanded&&dy>=127&&dy<245&&e.button()==0){
    if(dy<186){
     if(!pins.remove(Integer.valueOf(k))){
      if(pins.size()==6){page=3;query="";refresh();return true;}
      pins.add(k);
     }
     try{Files.write(file,pins.stream().map(Object::toString).toList());}
     catch(java.io.IOException ex){ex.printStackTrace();}
     expanded=-1;
    }else if(initial[k]!=state(k,false))state(k,true);
    return true;
   }
  }
  expanded=-1;return true;
 }
 @Override public boolean mouseDragged(MouseButtonEvent e,double dx,double dy){
  if(!drag||expanded<0)return false;
  tune(item(expanded),(e.x()-left())/scale()-col(expanded));return true;
 }
 @Override public boolean mouseReleased(MouseButtonEvent e){
  if(!drag)return false;
  drag=false;o.save();return true;
 }
 @Override public void removed(){if(drag)o.save();super.removed();}
 @Override public boolean isPauseScreen(){return false;}
 @Override public void extractBackground(GuiGraphicsExtractor g,int x,int y,float tick){}
 private void draw(GuiGraphicsExtractor g,String texture,int x,int y,int w,int h,int alpha){
  g.blit(RenderPipelines.GUI_TEXTURED,art.computeIfAbsent(texture,OrbitScreen::id),left()+px(x),top()+px(y),0f,0f,px(w),px(h),px(w),px(h),(alpha<<24)|0xffffff);
 }
 @Override public void extractRenderState(GuiGraphicsExtractor g,int x,int y,float tick){
  double t=Math.min(1,(System.nanoTime()-opened)/240000000.);
  int alpha=(int)(255*t*t*(3-2*t));
  draw(g,"panel"+page,0,0,1152,640,alpha);
  long now=System.nanoTime();
  for(int layer=0;layer<3;layer++){
   double pulse=.26+.22*Math.sin((now-opened)*1e-9*(1.1+.43*layer)+layer*2);
   draw(g,"stars"+layer,0,0,1152,640,(int)(pulse*alpha));
  }
  double step=1-Math.exp(-(now-frame)/80000000.);
  frame=now;
  double tabX=(x-left())/scale(),tabY=(y-top())/scale();
  for(int i=0;i<4;i++){
   boolean over=i!=page&&tabX>=12&&tabX<184&&tabY>=112+72*i&&tabY<172+72*i;
   tabLight[i]+=((over?1:0)-tabLight[i])*step;
   if(tabLight[i]>.02)draw(g,"tilefocus",12,112+72*i,172,60,(int)(alpha*.74*tabLight[i]));
  }
  if(!search&&query.isEmpty())draw(g,"hint",466,28,206,28,alpha);
  else g.text(client.font,query+(search?"_":""),left()+px(466),top()+px(40)-4,0xffffffff,false);
  if(item(0)<0)draw(g,query.isEmpty()?"empty":"none",452,292,query.isEmpty()?500:280,36,alpha);
  for(int i=0;i<6;i++){
   int k=item(i);if(k<0)break;
   int l=col(i),r=row(i);
   double f=Math.min(1,Math.max(0,(now-changed-i*12000000L)/175000000.));
   int a=(int)(alpha*f*f*(3-2*f));
   if(a==0)continue;
   double dx=(x-left())/scale()-l,dy=(y-top())/scale()-r;
   glow[i]+=((i==expanded||dx>=0&&dx<292&&dy>=0&&dy<119?1:0)-glow[i])*step;
   boolean enabled=state(k,false);
   lit[k]+=((enabled?1:0)-lit[k])*step;
   if(lit[k]<.995)draw(g,"tile"+k,l,r,292,119,a);
   if(lit[k]>.005)draw(g,"tilelit"+k,l,r,292,119,(int)Math.round(a*lit[k]));
   if(glow[i]>.01)draw(g,"tilefocus",l,r,292,119,(int)(a*glow[i]));
   draw(g,enabled?"switch1":"switch0",l+234,r+20,40,22,a);
   if(i==expanded){
    draw(g,pins.contains(k)?"detail1":"detail0",l,r+127,292,118,a);
    int x0=left()+px(l),y0=top()+px(r+245);
    int color=(a<<24)|0xe8e5ff;
    g.fill(x0,y0,x0+px(292),y0+px(72),(a<<24)|0x151724);
    String title=titles[k]+" "+Math.round(tuning.get(k).get()*100)+"%";
    g.text(client.font,client.font.width(title)<=px(266)?title:Math.round(tuning.get(k).get()*100)+"%",x0+px(14),y0+px(8),color,false);
    int end=x0+px(18+(int)Math.round(256*position(k)));
    g.fill(x0+px(18),y0+px(53),x0+px(274),y0+px(53)+2,0xff454558);
    g.fill(x0+px(18),y0+px(53),end,y0+px(53)+2,0xffa6dafe);
    g.fill(end-1,y0+px(53)-1,end+2,y0+px(53)+3,color);
   }
  }
 }
}

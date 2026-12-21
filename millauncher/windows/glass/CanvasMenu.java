package mil.space;
import java.lang.reflect.*;
import java.util.*;
public final class CanvasMenu {
    private static final Map<String,Object> textures=new HashMap<>();
    private static final Map<Object,CanvasMenu> screens=new WeakHashMap<>();
    private final List<Entry> entries=new ArrayList<>();
    private record Entry(Object button,int id,int x,int y,int w,int h){}
    private Method blit,identifier,focus,tint;
    private Object pipeline;
    private final long start=System.nanoTime();
    private Field active;
    private final double[] light=new double[3];
    private long lastFrame=System.nanoTime();
    private int width,height,x,unit;
    public static void layout(Object screen,Map<String,Object> buttons,List<Object> tools) throws ReflectiveOperationException {
        screens.clear();
        CanvasMenu m=new CanvasMenu();
        m.setup(screen,buttons,tools);
        screens.put(screen,m);
    }
    private void setup(Object screen,Map<String,Object> buttons,List<Object> tools) throws ReflectiveOperationException {
        Class<?> id=Class.forName("net.minecraft.resources.Identifier");
        identifier=id.getMethod("fromNamespaceAndPath",String.class,String.class);
        blit=Class.forName("net.minecraft.client.gui.GuiGraphicsExtractor").getMethod("blit",id,int.class,int.class,int.class,int.class,float.class,float.class,float.class,float.class);
        Class<?> widget=Class.forName("net.minecraft.client.gui.components.AbstractWidget");
        Class<?> pipe=Class.forName("com.mojang.blaze3d.pipeline.RenderPipeline");
        pipeline=Class.forName("net.minecraft.client.renderer.RenderPipelines").getField("GUI_TEXTURED").get(null);
        tint=blit.getDeclaringClass().getMethod("blit",pipe,id,int.class,int.class,float.class,float.class,int.class,int.class,int.class,int.class,int.class);
        focus=widget.getMethod("isFocused");
        active=widget.getField("active");
        width=screen.getClass().getField("width").getInt(screen);
        height=screen.getClass().getField("height").getInt(screen);
        unit=Math.min(height,width*3/4);
        x=width*54/1000;
        int w=unit*51/100,h=unit*80/1000,small=unit*58/1000;
        String[] keys={"menu.singleplayer","menu.multiplayer","menu.options","menu.quit","menu.online","title.credits"};
        for(int i=0;i<3;i++)entries.add(new Entry(buttons.get(keys[i]),i,x,height*(46+i*10)/100,w,h));
        for(Entry e:entries){
            widget.getMethod("setX",int.class).invoke(e.button,e.x);
            widget.getMethod("setY",int.class).invoke(e.button,e.y);
            widget.getMethod("setWidth",int.class).invoke(e.button,e.w);
            widget.getMethod("setHeight",int.class).invoke(e.button,e.h);
        }
    }
    private void draw(Object g,String key,int left,int top,int w,int h) throws ReflectiveOperationException {
        Object id=textures.get(key);
        if(id==null){id=identifier.invoke(null,"milspace","textures/"+key+".png");textures.put(key,id);}
        blit.invoke(g,id,left,top,left+w,top+h,0f,1f,0f,1f);
    }
    private void fade(Object g,String key,int x,int y,int w,int h,double opacity) throws ReflectiveOperationException {
        int a=(int)Math.round(255*Math.min(1,opacity));
        if(a<=0)return;
        Object id=textures.get(key);
        if(id==null){id=identifier.invoke(null,"milspace","textures/"+key+".png");textures.put(key,id);}
        tint.invoke(g,pipeline,id,x,y,0f,0f,w,h,w,h,(a<<24)|0xffffff);
    }
    public static boolean render(Object screen,Object g,int mx,int my){
        CanvasMenu m=screens.get(screen);
        if(m==null)return false;
        try{
            int u=m.unit,h=m.height;
            m.draw(g,"sky",0,0,m.width,h);
            double t=(System.nanoTime()-m.start)/1e9;
            for(int i=0;i<3;i++){
                double pulse=.51+.46*Math.sin(t*(1.1+i*.52)+i*2.1);
                m.fade(g,"stars"+i,0,0,m.width,h,pulse);
            }
            m.draw(g,"logo",m.x-u/90,h*5/100,u/9,u/9);
            m.draw(g,"brand",m.x+u*13/100,h*7/100,u*40/100,u*72/1000);
            m.draw(g,"heading",m.x,h*22/100,u*70/100,u*19/100);
            int phrase=(int)(t/4)%5;
            double f=Math.max(0,(t%4-3.36)/.64);
            f=f*f*(3-2*f);
            m.fade(g,"line"+phrase,m.x,h*22/100,u*70/100,u*19/100,1-f);
            if(f>0)m.fade(g,"line"+((phrase+1)%5),m.x,h*22/100,u*70/100,u*19/100,f);
            long now=System.nanoTime();
            double blend=1-Math.exp(-Math.min(0.08,(now-m.lastFrame)/1e9)*12);
            m.lastFrame=now;
            for(Entry e:m.entries){
                boolean hover=(mx>=e.x&&my>=e.y&&mx<e.x+e.w&&my<e.y+e.h)||(boolean)m.focus.invoke(e.button);
                int state=!m.active.getBoolean(e.button)?2:hover?1:0;
                m.light[e.id]+=((state==1?1:0)-m.light[e.id])*blend;
                m.draw(g,"b"+e.id+(state==2?"_2":"_0"),e.x,e.y,e.w,e.h);
                if(state!=2)m.fade(g,"b"+e.id+"_1",e.x,e.y,e.w,e.h,m.light[e.id]);
            }
            return true;
        }catch(ReflectiveOperationException ex){screens.remove(screen);ex.printStackTrace();return false;}
    }
}

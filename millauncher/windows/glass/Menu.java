package mil.space;
import java.lang.reflect.Method;
import java.util.*;

public final class Menu {
    public static void apply(Object screen) throws ReflectiveOperationException {
        Class<?> type=screen.getClass();
        boolean mapped=type.getName().startsWith("net.minecraft.class_");
        Class<?> widget=Class.forName(mapped?"net.minecraft.class_339":"net.minecraft.client.gui.components.AbstractWidget");
        int width=type.getField(mapped?"field_22789":"width").getInt(screen);
        int height=type.getField(mapped?"field_22790":"height").getInt(screen);
        List<?> items=(List<?>)type.getMethod(mapped?"method_25396":"children").invoke(screen);
        Method message=widget.getMethod(mapped?"method_25369":"getMessage");
        Method content=message.getReturnType().getMethod(mapped?"method_10851":"getContents");
        Method sx=widget.getMethod(mapped?"method_46421":"setX",int.class);
        Method sy=widget.getMethod(mapped?"method_46419":"setY",int.class);
        Method sw=widget.getMethod(mapped?"method_25358":"setWidth",int.class);
        Method sh=widget.getMethod(mapped?"method_53533":"setHeight",int.class);
        String[] keys={"menu.singleplayer","menu.multiplayer","menu.online","menu.options","menu.quit"};
        Map<String,Object> buttons=new HashMap<>();
        List<Object> tools=new ArrayList<>();
        for(Object item:items){
            if(!widget.isInstance(item)) continue;
            Object text=content.invoke(message.invoke(item));
            String key="";
            try {key=(String)text.getClass().getMethod(mapped?"method_11022":"getKey").invoke(text);}
            catch(NoSuchMethodException ignored){}
            if(Arrays.asList(keys).contains(key)||key.equals("title.credits")) buttons.put(key,item);
            else if(!key.equals("title.credits")&&!key.isEmpty()&&!key.contains("copyright")) tools.add(item);
        }
        if(!buttons.keySet().containsAll(Arrays.asList(keys)))return;
        if(!mapped){
            CanvasMenu.layout(screen,buttons,tools);
            for(Object item:items){
                if(widget.isInstance(item) && item!=buttons.get(keys[0]) && item!=buttons.get(keys[1]) && item!=buttons.get(keys[3])){
                    widget.getField("visible").setBoolean(item,false);
                    widget.getField("active").setBoolean(item,false);
                }
            }
            return;
        }
        int half=Math.min(142,Math.max(106,width/4)),gap=6;
        int h=Math.min(27,Math.max(18,(height-126)/3));
        int left=width/2-half-gap/2;
        int top=Math.min(height-3*h-2*gap-19,Math.max(86,height/2-h+6));
        for(int i=0;i<keys.length;i++){
            Object button=buttons.get(keys[i]);
            int row=(i+1)/2;
            sx.invoke(button,left+(i>0&&i%2==0?half+gap:0));
            sy.invoke(button,top+row*(h+gap));
            sw.invoke(button,i==0?2*half+gap:half);
            sh.invoke(button,h);
        }
        int x=width-30;
        for(Object item:tools){
            sx.invoke(item,x);sy.invoke(item,9);x-=25;
        }
    }
}

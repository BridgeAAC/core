package org.bridgeaac.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.PutDataRequest;
import com.google.android.gms.wearable.Wearable;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "WearSync")
public class WearSyncPlugin extends Plugin {
    static final String PATH = "/bridgeaac/phrases";
    private static final int MAX_PHRASES = 50;
    private static final int MAX_PHRASE_LENGTH = 500;

    @PluginMethod
    public void setPhrases(PluginCall call) {
        ArrayList<String> phrases = new ArrayList<>();
        JSArray raw = call.getArray("phrases", new JSArray());
        try {
            List<Object> items = raw.toList();
            for (Object item : items) {
                if (!(item instanceof String)) continue;
                String text = ((String) item).trim();
                if (text.isEmpty()) continue;
                phrases.add(text.length() > MAX_PHRASE_LENGTH ? text.substring(0, MAX_PHRASE_LENGTH) : text);
                if (phrases.size() >= MAX_PHRASES) break;
            }
        } catch (Exception ignored) {
        }

        String lang = call.getString("lang", "en");
        Double rate = call.getDouble("rate", 1.0);
        JSObject labels = call.getObject("labels", new JSObject());

        PutDataMapRequest request = PutDataMapRequest.create(PATH);
        request.getDataMap().putStringArrayList("phrases", phrases);
        request.getDataMap().putString("lang", lang == null ? "en" : lang);
        request.getDataMap().putFloat("rate", rate == null || rate.isNaN() || rate.isInfinite() ? 1f : rate.floatValue());
        request.getDataMap().putString("labels", labels == null ? "{}" : labels.toString());
        PutDataRequest data = request.asPutDataRequest().setUrgent();

        try {
            Wearable.getDataClient(getContext()).putDataItem(data);
        } catch (Exception ignored) {
        }
        call.resolve();
    }
}

package org.bridgeaac.wear

import androidx.wear.tiles.TileService
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.WearableListenerService

class PhoneSyncService : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        var changed = false
        events.forEach { event ->
            if (event.type == DataEvent.TYPE_CHANGED && event.dataItem.uri.path == PhraseSync.PATH) {
                PhraseSync.save(this, DataMapItem.fromDataItem(event.dataItem).dataMap)
                changed = true
            }
        }
        if (changed) TileService.getUpdater(this).requestUpdate(CoreWordsTileService::class.java)
    }
}

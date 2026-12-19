package org.bridgeaac.wear

import androidx.concurrent.futures.CallbackToFutureAdapter
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.sp
import androidx.wear.protolayout.LayoutElementBuilders
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.ListenableFuture

class CoreWordsTileService : TileService() {
    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> {
        val settings = PhraseSync.settings(PhraseSync.prefs(this))
        fun label(word: CoreWord) = settings.labels[word.key] ?: getString(word.label)

        val rows = coreWords.take(4).chunked(2).map { pair ->
            val row = LayoutElementBuilders.Row.Builder()
            pair.forEachIndexed { index, word ->
                if (index > 0) row.addContent(spacer(6f, 0f))
                row.addContent(button(label(word), word))
            }
            row.build()
        }
        val column = LayoutElementBuilders.Column.Builder()
        rows.forEachIndexed { index, row ->
            if (index > 0) column.addContent(spacer(0f, 6f))
            column.addContent(row)
        }

        val tile = TileBuilders.Tile.Builder()
            .setResourcesVersion(RESOURCES_VERSION)
            .setTileTimeline(TimelineBuilders.Timeline.fromLayoutElement(column.build()))
            .build()
        return CallbackToFutureAdapter.getFuture { it.set(tile) }
    }

    override fun onTileResourcesRequest(
        requestParams: RequestBuilders.ResourcesRequest,
    ): ListenableFuture<ResourceBuilders.Resources> =
        CallbackToFutureAdapter.getFuture {
            it.set(ResourceBuilders.Resources.Builder().setVersion(RESOURCES_VERSION).build())
        }

    private fun spacer(width: Float, height: Float): LayoutElementBuilders.LayoutElement =
        LayoutElementBuilders.Spacer.Builder().setWidth(dp(width)).setHeight(dp(height)).build()

    private fun button(text: String, word: CoreWord): LayoutElementBuilders.LayoutElement {
        val launch = ActionBuilders.LaunchAction.Builder()
            .setAndroidActivity(
                ActionBuilders.AndroidActivity.Builder()
                    .setPackageName(packageName)
                    .setClassName(MainActivity::class.java.name)
                    .addKeyToExtraMapping(MainActivity.EXTRA_WORD, ActionBuilders.AndroidStringExtra.Builder().setValue(word.key).build())
                    .build()
            )
            .build()
        val modifiers = ModifiersBuilders.Modifiers.Builder()
            .setBackground(
                ModifiersBuilders.Background.Builder()
                    .setColor(argb(word.color))
                    .setCorner(ModifiersBuilders.Corner.Builder().setRadius(dp(24f)).build())
                    .build()
            )
            .setClickable(ModifiersBuilders.Clickable.Builder().setId(word.key).setOnClick(launch).build())
            .setSemantics(ModifiersBuilders.Semantics.Builder().setContentDescription(text).build())
            .build()
        return LayoutElementBuilders.Box.Builder()
            .setWidth(dp(74f))
            .setHeight(dp(54f))
            .setModifiers(modifiers)
            .addContent(
                LayoutElementBuilders.Text.Builder()
                    .setText(text)
                    .setMaxLines(1)
                    .setFontStyle(
                        LayoutElementBuilders.FontStyle.Builder()
                            .setSize(sp(16f))
                            .setWeight(LayoutElementBuilders.FONT_WEIGHT_BOLD)
                            .setColor(argb(if (word.dark) 0xFF000000.toInt() else 0xFFFFFFFF.toInt()))
                            .build()
                    )
                    .build()
            )
            .build()
    }

    companion object {
        private const val RESOURCES_VERSION = "1"
    }
}

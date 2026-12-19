package org.bridgeaac.wear

import android.app.RemoteInput
import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.StringRes
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.items
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.PositionIndicator
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.Text
import androidx.wear.compose.material.TimeText
import androidx.wear.compose.material.ToggleChip
import androidx.wear.compose.material.ToggleChipDefaults
import androidx.wear.input.RemoteInputIntentHelper
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.Wearable
import androidx.wear.tiles.TileService

private const val INPUT_KEY = "text"

data class CoreWord(val key: String, @StringRes val label: Int, val color: Int, val dark: Boolean = false)

val coreWords = listOf(
    CoreWord("yes", R.string.yes, 0xFF16A34A.toInt()),
    CoreWord("no", R.string.no, 0xFFDC2626.toInt()),
    CoreWord("help", R.string.help, 0xFFF59E0B.toInt(), dark = true),
    CoreWord("stop", R.string.stop, 0xFFDB2777.toInt()),
    CoreWord("more", R.string.more, 0xFF2563EB.toInt()),
    CoreWord("bathroom", R.string.bathroom, 0xFF0D9488.toInt()),
)

class MainActivity : ComponentActivity(), DataClient.OnDataChangedListener {
    private lateinit var speaker: Speaker
    private lateinit var store: PhraseStore

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        speaker = Speaker(this)
        store = PhraseStore(this)
        applySettings()
        setContent {
            MaterialTheme {
                BridgeWatchApp(speaker, store)
            }
        }
        sayFrom(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        sayFrom(intent)
    }

    override fun onResume() {
        super.onResume()
        store.reload()
        applySettings()
        val client = Wearable.getDataClient(this)
        client.addListener(this)
        client.dataItems.addOnSuccessListener { items ->
            var found = false
            items.forEach { item ->
                if (item.uri.path == PhraseSync.PATH) {
                    PhraseSync.save(this, DataMapItem.fromDataItem(item).dataMap)
                    found = true
                }
            }
            items.release()
            if (found) refresh()
        }
    }

    override fun onPause() {
        Wearable.getDataClient(this).removeListener(this)
        super.onPause()
    }

    override fun onDataChanged(events: DataEventBuffer) {
        var changed = false
        events.forEach { event ->
            if (event.type == DataEvent.TYPE_CHANGED && event.dataItem.uri.path == PhraseSync.PATH) {
                PhraseSync.save(this, DataMapItem.fromDataItem(event.dataItem).dataMap)
                changed = true
            }
        }
        if (changed) {
            refresh()
            TileService.getUpdater(this).requestUpdate(CoreWordsTileService::class.java)
        }
    }

    override fun onDestroy() {
        speaker.shutdown()
        super.onDestroy()
    }

    private fun refresh() {
        store.reload()
        applySettings()
    }

    private fun applySettings() {
        speaker.configure(store.settings.language, store.settings.rate)
    }

    private fun sayFrom(intent: Intent?) {
        if (intent == null) return
        val key = intent.getStringExtra(EXTRA_WORD)
        val legacy = intent.getStringExtra(EXTRA_SAY)
        intent.removeExtra(EXTRA_WORD)
        intent.removeExtra(EXTRA_SAY)
        val labels = coreWords.associate { it.key to (store.label(it.key) ?: getString(it.label)) }
        val text = when {
            key != null -> labels[key]
            legacy != null -> legacy.takeIf { it in labels.values }
            else -> null
        } ?: return
        speaker.say(text)
    }

    companion object {
        const val EXTRA_WORD = "word"
        const val EXTRA_SAY = "say"
    }
}

private fun textInputIntent(label: String): Intent {
    val intent = RemoteInputIntentHelper.createActionRemoteInputIntent()
    RemoteInputIntentHelper.putRemoteInputsExtra(intent, listOf(RemoteInput.Builder(INPUT_KEY).setLabel(label).build()))
    return intent
}

private fun readInput(intent: Intent?): String? =
    intent?.let { RemoteInput.getResultsFromIntent(it)?.getCharSequence(INPUT_KEY)?.toString()?.trim() }
        ?.takeIf { it.isNotEmpty() }

@Composable
private fun BridgeWatchApp(speaker: Speaker, store: PhraseStore) {
    val listState = rememberScalingLazyListState()
    val haptics = LocalHapticFeedback.current
    var deleting by remember { mutableStateOf(false) }

    val say = { text: String ->
        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
        speaker.say(text)
    }

    val typeLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        readInput(result.data)?.let(say)
    }
    val addLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        readInput(result.data)?.let(store::add)
    }
    val keyboardLabel = store.label("keyboard") ?: stringResource(R.string.keyboard)
    val typePhraseLabel = stringResource(R.string.type_phrase)

    Scaffold(
        timeText = { TimeText() },
        positionIndicator = { PositionIndicator(scalingLazyListState = listState) },
    ) {
        ScalingLazyColumn(
            modifier = Modifier.fillMaxSize(),
            state = listState,
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            items(coreWords.chunked(2)) { pair ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    pair.forEach { word ->
                        val label = store.label(word.key) ?: stringResource(word.label)
                        Chip(
                            modifier = Modifier.weight(1f),
                            onClick = { say(label) },
                            colors = ChipDefaults.chipColors(
                                backgroundColor = Color(word.color),
                                contentColor = if (word.dark) Color.Black else Color.White,
                            ),
                            label = {
                                Text(
                                    label,
                                    modifier = Modifier.fillMaxWidth(),
                                    textAlign = TextAlign.Center,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                )
                            },
                        )
                    }
                }
            }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { typeLauncher.launch(textInputIntent(keyboardLabel)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    label = { Text(keyboardLabel) },
                )
            }
            item { ListHeader { Text(store.label("phrases") ?: stringResource(R.string.phrases)) } }
            items(store.synced.toList()) { phrase ->
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { if (!deleting) say(phrase) },
                    enabled = !deleting,
                    colors = ChipDefaults.primaryChipColors(),
                    label = { Text(phrase, maxLines = 3) },
                )
            }
            items(store.local.toList()) { phrase ->
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = {
                        if (deleting) {
                            store.remove(phrase)
                            if (store.local.isEmpty()) deleting = false
                        } else {
                            say(phrase)
                        }
                    },
                    colors = if (deleting) ChipDefaults.chipColors(backgroundColor = Color(0xFF7F1D1D)) else ChipDefaults.primaryChipColors(),
                    label = { Text(phrase, maxLines = 3) },
                )
            }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(),
                    onClick = { addLauncher.launch(textInputIntent(typePhraseLabel)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    label = { Text(stringResource(R.string.add_phrase)) },
                )
            }
            if (store.local.isNotEmpty()) {
                item {
                    ToggleChip(
                        modifier = Modifier.fillMaxWidth(),
                        checked = deleting,
                        onCheckedChange = { deleting = it },
                        label = { Text(stringResource(R.string.delete)) },
                        toggleControl = {
                            androidx.wear.compose.material.Switch(checked = deleting)
                        },
                        colors = ToggleChipDefaults.toggleChipColors(),
                    )
                }
            }
        }

        speaker.speaking?.let { text ->
            SpeakingOverlay(text = text, noVoice = speaker.ready == false, onDismiss = speaker::stop)
        }
    }
}

@Composable
private fun SpeakingOverlay(text: String, noVoice: Boolean, onDismiss: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
            .clickable(onClick = onDismiss)
            .padding(16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(text, fontSize = 26.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, color = Color.White)
            if (noVoice) {
                Text(
                    stringResource(R.string.no_voice),
                    fontSize = 12.sp,
                    textAlign = TextAlign.Center,
                    color = Color(0xFFCBD5E1),
                    modifier = Modifier.padding(top = 8.dp),
                )
            }
        }
    }
}

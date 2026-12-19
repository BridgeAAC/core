package org.bridgeaac.wear

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.google.android.gms.wearable.DataMap
import org.json.JSONArray
import org.json.JSONObject

data class SyncedSettings(val language: String?, val rate: Float, val labels: Map<String, String>)

object PhraseSync {
    const val PATH = "/bridgeaac/phrases"

    private const val PREFS = "bridgeaac"
    private const val KEY_SYNCED = "synced"
    private const val KEY_LANG = "lang"
    private const val KEY_RATE = "rate"
    private const val KEY_LABELS = "labels"
    private const val MAX = 50
    private const val MAX_PHRASE_LENGTH = 500
    private const val MAX_LABELS = 50
    private const val MAX_LABEL_LENGTH = 100

    fun safeRate(value: Float): Float = if (value.isFinite()) value else 1f

    fun cleanLabels(raw: JSONObject): JSONObject {
        val out = JSONObject()
        for (key in raw.keys().asSequence().take(MAX_LABELS)) {
            val value = raw.optString(key).trim()
            if (key.length <= MAX_LABEL_LENGTH && value.isNotEmpty()) out.put(key, value.take(MAX_LABEL_LENGTH))
        }
        return out
    }

    fun prefs(context: Context): SharedPreferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun save(context: Context, map: DataMap) {
        val phrases = (map.getStringArrayList("phrases") ?: arrayListOf())
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .map { it.take(MAX_PHRASE_LENGTH) }
            .take(MAX)
        val labels = runCatching { cleanLabels(JSONObject(map.getString("labels") ?: "{}")) }.getOrDefault(JSONObject())
        prefs(context).edit {
            putString(KEY_SYNCED, JSONArray(phrases).toString())
            putString(KEY_LANG, map.getString("lang"))
            putFloat(KEY_RATE, safeRate(map.getFloat("rate", 1f)))
            putString(KEY_LABELS, labels.toString())
        }
    }

    fun synced(prefs: SharedPreferences): List<String> = readList(prefs.getString(KEY_SYNCED, null))

    fun settings(prefs: SharedPreferences): SyncedSettings {
        val labels = runCatching {
            val json = JSONObject(prefs.getString(KEY_LABELS, null) ?: "{}")
            json.keys().asSequence().associateWith { json.optString(it) }.filterValues { it.isNotBlank() }
        }.getOrDefault(emptyMap())
        return SyncedSettings(prefs.getString(KEY_LANG, null), safeRate(prefs.getFloat(KEY_RATE, 1f)), labels)
    }

    fun readList(raw: String?): List<String> {
        if (raw == null) return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            List(array.length()) { array.getString(it) }.filter { it.isNotBlank() }
        }.getOrDefault(emptyList())
    }
}

class PhraseStore(context: Context) {
    private val prefs = PhraseSync.prefs(context)

    val local = mutableStateListOf<String>()
    val synced = mutableStateListOf<String>()
    var settings by mutableStateOf(SyncedSettings(null, 1f, emptyMap()))
        private set

    init {
        reload()
    }

    fun reload() {
        replace(local, PhraseSync.readList(prefs.getString(KEY_LOCAL, null)))
        replace(synced, PhraseSync.synced(prefs))
        settings = PhraseSync.settings(prefs)
    }

    fun label(key: String): String? = settings.labels[key]

    fun add(text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty() || local.contains(trimmed) || synced.contains(trimmed) || local.size >= MAX) return
        local.add(0, trimmed)
        save()
    }

    fun remove(text: String) {
        if (local.remove(text)) save()
    }

    private fun save() {
        prefs.edit { putString(KEY_LOCAL, JSONArray(local.toList()).toString()) }
    }

    private fun replace(target: MutableList<String>, items: List<String>) {
        if (target != items) {
            target.clear()
            target.addAll(items)
        }
    }

    companion object {
        private const val KEY_LOCAL = "phrases"
        private const val MAX = 50
    }
}

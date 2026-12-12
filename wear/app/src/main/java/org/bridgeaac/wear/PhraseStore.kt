package org.bridgeaac.wear

import android.content.Context
import androidx.compose.runtime.mutableStateListOf
import org.json.JSONArray

class PhraseStore(context: Context) {
    private val prefs = context.getSharedPreferences("bridgeaac", Context.MODE_PRIVATE)

    val phrases = mutableStateListOf<String>().apply { addAll(load()) }

    private fun load(): List<String> {
        val raw = prefs.getString(KEY, null) ?: return emptyList()
        return runCatching {
            val array = JSONArray(raw)
            List(array.length()) { array.getString(it) }.filter { it.isNotBlank() }
        }.getOrDefault(emptyList())
    }

    private fun save() {
        prefs.edit().putString(KEY, JSONArray(phrases.toList()).toString()).apply()
    }

    fun add(text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty() || phrases.contains(trimmed) || phrases.size >= MAX) return
        phrases.add(0, trimmed)
        save()
    }

    fun remove(text: String) {
        if (phrases.remove(text)) save()
    }

    companion object {
        private const val KEY = "phrases"
        private const val MAX = 50
    }
}

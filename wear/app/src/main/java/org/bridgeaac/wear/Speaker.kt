package org.bridgeaac.wear

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.util.Locale

class Speaker(context: Context) : TextToSpeech.OnInitListener {
    private val main = Handler(Looper.getMainLooper())
    private val audio = context.getSystemService(AudioManager::class.java)
    private val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build()
    private val focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
        .setAudioAttributes(attributes)
        .build()
    private val tts = TextToSpeech(context.applicationContext, this)
    private var counter = 0
    private var pending: String? = null
    private var language: String? = null
    private var appliedLanguage: String? = null
    private var rate = 1f

    var ready by mutableStateOf<Boolean?>(null)
        private set
    var speaking by mutableStateOf<String?>(null)
        private set

    override fun onInit(status: Int) {
        main.post {
            if (status != TextToSpeech.SUCCESS) {
                ready = false
                return@post
            }
            tts.setAudioAttributes(attributes)
            tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}
                override fun onDone(utteranceId: String?) = finished(utteranceId)
                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) = finished(utteranceId)
                override fun onError(utteranceId: String?, errorCode: Int) = finished(utteranceId)
            })
            ready = true
            pending?.let {
                pending = null
                speak(it)
            }
        }
    }

    fun configure(language: String?, rate: Float) {
        this.language = language?.takeIf { it.isNotBlank() }
        this.rate = (if (rate.isFinite()) rate else 1f).coerceIn(0.4f, 2f)
    }

    private fun applyLanguage() {
        val wanted = language
        if (wanted == appliedLanguage) return
        appliedLanguage = wanted
        val locale = wanted?.let { Locale.forLanguageTag(it) } ?: Locale.getDefault()
        val result = tts.setLanguage(locale)
        if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
            tts.setLanguage(Locale.getDefault())
        }
    }

    private fun finished(utteranceId: String?) {
        main.post {
            if (utteranceId == "u$counter") {
                speaking = null
                audio.abandonAudioFocusRequest(focus)
            }
        }
    }

    fun say(text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        speaking = trimmed
        when (ready) {
            true -> speak(trimmed)
            null -> pending = trimmed
            false -> Unit
        }
    }

    private fun speak(text: String) {
        applyLanguage()
        tts.setSpeechRate(rate)
        audio.requestAudioFocus(focus)
        counter += 1
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "u$counter")
    }

    fun stop() {
        pending = null
        if (ready == true) tts.stop()
        speaking = null
        audio.abandonAudioFocusRequest(focus)
    }

    fun shutdown() {
        audio.abandonAudioFocusRequest(focus)
        tts.shutdown()
    }
}

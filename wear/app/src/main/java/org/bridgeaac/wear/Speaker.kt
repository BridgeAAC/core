package org.bridgeaac.wear

import android.content.Context
import android.media.AudioAttributes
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
    private val tts = TextToSpeech(context.applicationContext, this)
    private var counter = 0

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
            val result = tts.setLanguage(Locale.getDefault())
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts.setLanguage(Locale.US)
            }
            tts.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}
                override fun onDone(utteranceId: String?) = finished(utteranceId)
                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) = finished(utteranceId)
                override fun onError(utteranceId: String?, errorCode: Int) = finished(utteranceId)
            })
            ready = true
        }
    }

    private fun finished(utteranceId: String?) {
        main.post {
            if (utteranceId == "u$counter") speaking = null
        }
    }

    fun say(text: String) {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return
        speaking = trimmed
        if (ready == true) {
            counter += 1
            tts.speak(trimmed, TextToSpeech.QUEUE_FLUSH, null, "u$counter")
        }
    }

    fun stop() {
        if (ready == true) tts.stop()
        speaking = null
    }

    fun shutdown() {
        tts.shutdown()
    }
}

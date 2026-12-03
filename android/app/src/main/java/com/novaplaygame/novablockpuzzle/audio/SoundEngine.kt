package com.novaplaygame.novablockpuzzle.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import com.novaplaygame.novablockpuzzle.model.GameSettings
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.random.Random

/**
 * Procedural synthesizer preserving the web game's cheerful marimba music loop,
 * block placement thud, sizzling "bjjillab" sparkle line clear fanfare, and haptic pulses.
 */
class SoundEngine(context: Context) {

    private val appContext = context.applicationContext
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    private var settings = GameSettings()
    private var musicJob: Job? = null
    private var isForegrounded = true
    private var isAdPaused = false

    private val sampleRate = 22050

    private val melodyNotes = doubleArrayOf(
        523.25, 0.0, 659.25, 783.99,
        659.25, 587.33, 523.25, 0.0,
        440.0, 523.25, 659.25, 0.0,
        587.33, 523.25, 440.0, 392.0
    )

    private val bassNotes = doubleArrayOf(
        130.81, 0.0, 130.81, 0.0,
        174.61, 0.0, 174.61, 0.0,
        110.0, 0.0, 110.0, 0.0,
        196.0, 0.0, 146.83, 0.0
    )

    private val placeSamples: ShortArray by lazy { synthesizePlaceSfx() }
    private val clearSingleSamples: ShortArray by lazy { synthesizeClearSfx(lines = 1) }
    private val clearMultiSamples: ShortArray by lazy { synthesizeClearSfx(lines = 3) }
    private val gameOverSamples: ShortArray by lazy { synthesizeGameOverSfx() }
    private val musicLoopSamples: ShortArray by lazy { synthesizeMusicLoop() }

    private val vibrator: Vibrator? by lazy {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vm = appContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            vm?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            appContext.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    fun updateSettings(newSettings: GameSettings) {
        val wasMusicOn = settings.musicEnabled
        settings = newSettings
        if (newSettings.musicEnabled && !wasMusicOn) {
            startMusicIfAllowed()
        } else if (!newSettings.musicEnabled) {
            stopMusic()
        }
    }

    fun onAppForegrounded() {
        isForegrounded = true
        startMusicIfAllowed()
    }

    fun onAppBackgrounded() {
        isForegrounded = false
        stopMusic()
    }

    fun setAdPlaying(playing: Boolean) {
        isAdPaused = playing
        if (playing) {
            stopMusic()
        } else {
            startMusicIfAllowed()
        }
    }

    fun startMusicIfAllowed() {
        if (!settings.musicEnabled || !isForegrounded || isAdPaused) return
        if (musicJob?.isActive == true) return

        musicJob = scope.launch {
            val bufferBytes = musicLoopSamples.size * 2
            var track: AudioTrack? = null
            try {
                track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(bufferBytes)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()

                track.write(musicLoopSamples, 0, musicLoopSamples.size)
                track.setLoopPoints(0, musicLoopSamples.size, -1)
                track.play()

                while (isActive && settings.musicEnabled && isForegrounded && !isAdPaused) {
                    kotlinx.coroutines.delay(150)
                }
            } catch (_: Exception) {
                // Gracefully ignore audio hardware contention
            } finally {
                try {
                    track?.pause()
                    track?.flush()
                    track?.stop()
                    track?.release()
                } catch (_: Exception) {
                }
            }
        }
    }

    fun stopMusic() {
        musicJob?.cancel()
        musicJob = null
    }

    fun playPlace() {
        vibrate(durationMs = 18L)
        if (!settings.soundEnabled || !isForegrounded) return
        playOneShot(placeSamples, AudioAttributes.CONTENT_TYPE_SONIFICATION)
    }

    fun playClear(linesCount: Int) {
        vibrate(durationMs = (24L + linesCount * 10L).coerceAtMost(70L))
        if (!settings.soundEnabled || !isForegrounded) return
        val samples = if (linesCount >= 2) clearMultiSamples else clearSingleSamples
        playOneShot(samples, AudioAttributes.CONTENT_TYPE_SONIFICATION)
    }

    fun playGameOver() {
        vibrate(durationMs = 45L)
        if (!settings.soundEnabled || !isForegrounded) return
        playOneShot(gameOverSamples, AudioAttributes.CONTENT_TYPE_SONIFICATION)
    }

    fun release() {
        stopMusic()
        scope.cancel()
    }

    private fun vibrate(durationMs: Long) {
        if (!settings.vibrationEnabled || !isForegrounded) return
        val vib = vibrator ?: return
        if (!vib.hasVibrator()) return
        val intensity = settings.vibrationIntensity.coerceIn(0.2f, 1.0f)
        val scaledDuration = (durationMs * (0.55f + intensity * 0.65f)).toLong().coerceAtLeast(10L)

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val amplitude = (intensity * 255).roundToInt().coerceIn(25, 255)
                vib.vibrate(VibrationEffect.createOneShot(scaledDuration, amplitude))
            } else {
                @Suppress("DEPRECATION")
                vib.vibrate(scaledDuration)
            }
        } catch (_: Exception) {
        }
    }

    private fun playOneShot(samples: ShortArray, contentType: Int) {
        scope.launch {
            var track: AudioTrack? = null
            try {
                track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(contentType)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(samples.size * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()

                track.write(samples, 0, samples.size)
                track.play()
                val durationMs = (samples.size * 1000L) / sampleRate + 60L
                kotlinx.coroutines.delay(durationMs)
            } catch (_: Exception) {
            } finally {
                try {
                    track?.stop()
                    track?.release()
                } catch (_: Exception) {
                }
            }
        }
    }

    private fun synthesizeMusicLoop(): ShortArray {
        val stepSeconds = 0.26
        val totalSamples = (melodyNotes.size * stepSeconds * sampleRate).roundToInt()
        val buffer = DoubleArray(totalSamples)

        for (step in melodyNotes.indices) {
            val startIdx = (step * stepSeconds * sampleRate).roundToInt()
            val melFreq = melodyNotes[step]
            val bassFreq = bassNotes[step]

            if (melFreq > 0.0) {
                val noteLen = (0.24 * sampleRate).roundToInt()
                for (i in 0 until noteLen) {
                    val idx = startIdx + i
                    if (idx >= totalSamples) break
                    val t = i.toDouble() / sampleRate
                    val env = if (t < 0.015) t / 0.015 else exp(-14.0 * (t - 0.015))
                    buffer[idx] += sin(2.0 * PI * melFreq * t) * 0.14 * env
                }
            }

            if (bassFreq > 0.0) {
                val bassLen = (0.33 * sampleRate).roundToInt()
                for (i in 0 until bassLen) {
                    val idx = startIdx + i
                    if (idx >= totalSamples) break
                    val t = i.toDouble() / sampleRate
                    val env = if (t < 0.02) t / 0.02 else exp(-10.0 * (t - 0.02))
                    // Triangle-like soft bass
                    val phase = (bassFreq * t) % 1.0
                    val tri = 4.0 * kotlin.math.abs(phase - 0.5) - 1.0
                    buffer[idx] += tri * 0.10 * env
                }
            }
        }

        return bufferToPcm16(buffer)
    }

    private fun synthesizePlaceSfx(): ShortArray {
        val len = (0.095 * sampleRate).roundToInt()
        val buf = DoubleArray(len)
        var phase = 0.0
        for (i in 0 until len) {
            val t = i.toDouble() / sampleRate
            val freq = 240.0 * exp(-8.5 * t).coerceAtLeast(0.45)
            phase += freq / sampleRate
            val tri = 4.0 * kotlin.math.abs((phase % 1.0) - 0.5) - 1.0
            val env = exp(-28.0 * t)
            buf[i] = tri * 0.42 * env
        }
        return bufferToPcm16(buf)
    }

    private fun synthesizeClearSfx(lines: Int): ShortArray {
        val totalLen = (0.48 * sampleRate).roundToInt()
        val buf = DoubleArray(totalLen)
        val rng = Random(42 + lines)

        // 1. Sizzling sparkle fizzle texture
        val fizzLen = (0.24 * sampleRate).roundToInt()
        for (i in 0 until fizzLen) {
            val ratio = i.toDouble() / fizzLen
            val env = (1.0 - ratio).pow(1.35)
            buf[i] += (rng.nextDouble() * 2.0 - 1.0) * 0.18 * env
        }

        // 2. Crystalline sparkle micro-pops
        val sparkles = doubleArrayOf(1480.0, 1975.0, 2349.0, 2793.0, 3135.0)
        sparkles.forEachIndexed { idx, freq ->
            val start = ((idx * 0.032) * sampleRate).roundToInt()
            val len = (0.06 * sampleRate).roundToInt()
            for (i in 0 until len) {
                val p = start + i
                if (p >= totalLen) break
                val t = i.toDouble() / sampleRate
                val env = exp(-42.0 * t)
                buf[p] += sin(2.0 * PI * freq * t) * 0.14 * env
            }
        }

        // 3. Dedicated celebratory arpeggio + bass hit
        val lead = doubleArrayOf(392.0, 523.25, 659.25, 783.99, 1046.5)
        val count = if (lines >= 2) 5 else 4
        for (idx in 0 until count) {
            val start = ((0.025 + idx * 0.055) * sampleRate).roundToInt()
            val len = (0.28 * sampleRate).roundToInt()
            val f = lead[idx] * (if (lines >= 3) 1.08 else 1.0)
            for (i in 0 until len) {
                val p = start + i
                if (p >= totalLen) break
                val t = i.toDouble() / sampleRate
                val env = if (t < 0.012) t / 0.012 else exp(-11.0 * t)
                buf[p] += sin(2.0 * PI * f * t) * 0.24 * env
            }
        }

        val bassStart = (0.02 * sampleRate).roundToInt()
        val bassLen = (0.26 * sampleRate).roundToInt()
        for (i in 0 until bassLen) {
            val p = bassStart + i
            if (p >= totalLen) break
            val t = i.toDouble() / sampleRate
            val env = exp(-10.0 * t)
            buf[p] += sin(2.0 * PI * 164.8 * t) * 0.26 * env
        }

        return bufferToPcm16(buf)
    }

    private fun synthesizeGameOverSfx(): ShortArray {
        val notes = doubleArrayOf(329.63, 293.66, 246.94, 196.0)
        val totalLen = (0.72 * sampleRate).roundToInt()
        val buf = DoubleArray(totalLen)
        notes.forEachIndexed { idx, freq ->
            val start = ((idx * 0.11) * sampleRate).roundToInt()
            val len = (0.28 * sampleRate).roundToInt()
            for (i in 0 until len) {
                val p = start + i
                if (p >= totalLen) break
                val t = i.toDouble() / sampleRate
                val env = exp(-9.5 * t)
                val saw = 2.0 * ((freq * t) % 1.0) - 1.0
                buf[p] += saw * 0.18 * env
            }
        }
        return bufferToPcm16(buf)
    }

    private fun bufferToPcm16(input: DoubleArray): ShortArray {
        return ShortArray(input.size) { i ->
            val clamped = input[i].coerceIn(-0.98, 0.98)
            (clamped * Short.MAX_VALUE).roundToInt().toShort()
        }
    }
}

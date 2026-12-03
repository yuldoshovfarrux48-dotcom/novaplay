package com.novaplaygame.novablockpuzzle.data

import android.content.Context
import com.novaplaygame.novablockpuzzle.game.PuzzleEngine
import com.novaplaygame.novablockpuzzle.model.BlockColor
import com.novaplaygame.novablockpuzzle.model.GameSettings
import com.novaplaygame.novablockpuzzle.model.PuzzlePiece
import org.json.JSONArray
import org.json.JSONObject

data class SavedRun(
    val grid: List<List<BlockColor?>>,
    val tray: List<PuzzlePiece?>,
    val score: Int,
    val combo: Int,
    val isGameOver: Boolean
)

class GameStorage(context: Context) {

    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun getBestScore(): Int = prefs.getInt(KEY_BEST_SCORE, 0).coerceAtLeast(0)

    fun saveBestScore(score: Int) {
        prefs.edit().putInt(KEY_BEST_SCORE, score.coerceAtLeast(0)).apply()
    }

    fun hasCompletedTutorial(): Boolean = prefs.getBoolean(KEY_TUTORIAL_DONE, false)

    fun markTutorialCompleted() {
        prefs.edit().putBoolean(KEY_TUTORIAL_DONE, true).apply()
    }

    fun getGameOverCount(): Int = prefs.getInt(KEY_GAME_OVER_COUNT, 0).coerceAtLeast(0)

    fun incrementGameOverCount(): Int {
        val next = getGameOverCount() + 1
        prefs.edit().putInt(KEY_GAME_OVER_COUNT, next).apply()
        return next
    }

    fun getSettings(): GameSettings = GameSettings(
        soundEnabled = prefs.getBoolean(KEY_SOUND, true),
        musicEnabled = prefs.getBoolean(KEY_MUSIC, true),
        vibrationEnabled = prefs.getBoolean(KEY_VIBRATION, true),
        vibrationIntensity = prefs.getFloat(KEY_VIBRATION_INTENSITY, 0.7f).coerceIn(0.2f, 1.0f)
    )

    fun saveSettings(settings: GameSettings) {
        prefs.edit()
            .putBoolean(KEY_SOUND, settings.soundEnabled)
            .putBoolean(KEY_MUSIC, settings.musicEnabled)
            .putBoolean(KEY_VIBRATION, settings.vibrationEnabled)
            .putFloat(KEY_VIBRATION_INTENSITY, settings.vibrationIntensity.coerceIn(0.2f, 1.0f))
            .apply()
    }

    fun saveActiveRun(run: SavedRun) {
        try {
            val root = JSONObject()
            root.put("score", run.score)
            root.put("combo", run.combo)
            root.put("isGameOver", run.isGameOver)

            val gridJson = JSONArray()
            for (row in run.grid) {
                val rowArr = JSONArray()
                for (cell in row) {
                    rowArr.put(cell?.key ?: JSONObject.NULL)
                }
                gridJson.put(rowArr)
            }
            root.put("grid", gridJson)

            val trayJson = JSONArray()
            for (piece in run.tray) {
                if (piece == null) {
                    trayJson.put(JSONObject.NULL)
                } else {
                    val pObj = JSONObject()
                    pObj.put("id", piece.id)
                    pObj.put("color", piece.color.key)
                    val matArr = JSONArray()
                    for (r in piece.matrix) {
                        val rArr = JSONArray()
                        for (v in r) rArr.put(v)
                        matArr.put(rArr)
                    }
                    pObj.put("matrix", matArr)
                    trayJson.put(pObj)
                }
            }
            root.put("tray", trayJson)

            prefs.edit().putString(KEY_SAVED_RUN, root.toString()).apply()
        } catch (_: Exception) {
            // Keep preferences resilient if serialization ever hits a transient error
        }
    }

    fun loadActiveRun(): SavedRun? {
        val raw = prefs.getString(KEY_SAVED_RUN, null) ?: return null
        return try {
            val root = JSONObject(raw)
            val score = root.optInt("score", 0).coerceAtLeast(0)
            val combo = root.optInt("combo", 0).coerceAtLeast(0)
            val isGameOver = root.optBoolean("isGameOver", false)

            val gridArr = root.getJSONArray("grid")
            if (gridArr.length() != PuzzleEngine.GRID_SIZE) return null
            val grid = List(PuzzleEngine.GRID_SIZE) { r ->
                val rowArr = gridArr.getJSONArray(r)
                if (rowArr.length() != PuzzleEngine.GRID_SIZE) return null
                List(PuzzleEngine.GRID_SIZE) { c ->
                    val key = if (rowArr.isNull(c)) null else rowArr.optString(c)
                    BlockColor.fromKey(key)
                }
            }

            val trayArr = root.getJSONArray("tray")
            val tray = List(3) { idx ->
                if (idx >= trayArr.length() || trayArr.isNull(idx)) {
                    null
                } else {
                    val pObj = trayArr.getJSONObject(idx)
                    val color = BlockColor.fromKey(pObj.optString("color")) ?: BlockColor.CYAN
                    val matArr = pObj.getJSONArray("matrix")
                    val matrix = List(matArr.length()) { mr ->
                        val rArr = matArr.getJSONArray(mr)
                        List(rArr.length()) { mc -> rArr.optInt(mc, 0) }
                    }
                    PuzzlePiece(
                        id = PuzzleEngine.nextPieceId(),
                        matrix = matrix,
                        color = color
                    )
                }
            }

            SavedRun(
                grid = grid,
                tray = tray,
                score = score,
                combo = combo,
                isGameOver = isGameOver
            )
        } catch (_: Exception) {
            null
        }
    }

    fun clearActiveRun() {
        prefs.edit().remove(KEY_SAVED_RUN).apply()
    }

    companion object {
        private const val PREFS_NAME = "nova_block_puzzle_prefs"
        private const val KEY_BEST_SCORE = "best_score"
        private const val KEY_TUTORIAL_DONE = "tutorial_done"
        private const val KEY_GAME_OVER_COUNT = "game_over_count"
        private const val KEY_SOUND = "sound_enabled"
        private const val KEY_MUSIC = "music_enabled"
        private const val KEY_VIBRATION = "vibration_enabled"
        private const val KEY_VIBRATION_INTENSITY = "vibration_intensity"
        private const val KEY_SAVED_RUN = "saved_run_json"
    }
}

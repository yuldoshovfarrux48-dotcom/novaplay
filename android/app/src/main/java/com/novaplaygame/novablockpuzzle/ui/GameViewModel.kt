package com.novaplaygame.novablockpuzzle.ui

import android.app.Application
import androidx.compose.ui.graphics.Color
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.novaplaygame.novablockpuzzle.ads.AdConfig
import com.novaplaygame.novablockpuzzle.audio.SoundEngine
import com.novaplaygame.novablockpuzzle.data.GameStorage
import com.novaplaygame.novablockpuzzle.data.SavedRun
import com.novaplaygame.novablockpuzzle.game.PuzzleEngine
import com.novaplaygame.novablockpuzzle.model.BurstParticle
import com.novaplaygame.novablockpuzzle.model.GameSettings
import com.novaplaygame.novablockpuzzle.model.GameUiState
import com.novaplaygame.novablockpuzzle.model.GridAnchor
import com.novaplaygame.novablockpuzzle.model.PraiseBanner
import com.novaplaygame.novablockpuzzle.model.PuzzlePiece
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.random.Random

class GameViewModel(application: Application) : AndroidViewModel(application) {

    private val storage = GameStorage(application)
    val soundEngine = SoundEngine(application)

    private val _uiState = MutableStateFlow(buildInitialState())
    val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

    private val _showSplash = MutableStateFlow(true)
    val showSplash: StateFlow<Boolean> = _showSplash.asStateFlow()

    private val _showSettings = MutableStateFlow(false)
    val showSettings: StateFlow<Boolean> = _showSettings.asStateFlow()

    private var isPlacingLocked = false

    init {
        soundEngine.updateSettings(_uiState.value.settings)
        viewModelScope.launch {
            delay(1450)
            _showSplash.value = false
            soundEngine.startMusicIfAllowed()
        }
    }

    private fun buildInitialState(): GameUiState {
        val settings = storage.getSettings()
        val bestScore = storage.getBestScore()

        if (!storage.hasCompletedTutorial()) {
            val (tutGrid, tutTray) = PuzzleEngine.createTutorialBoardAndTray()
            return GameUiState(
                grid = tutGrid,
                tray = tutTray,
                score = 0,
                bestScore = bestScore,
                combo = 0,
                isTutorialActive = true,
                settings = settings
            )
        }

        val saved = storage.loadActiveRun()
        if (saved != null && !saved.isGameOver) {
            return GameUiState(
                grid = saved.grid,
                tray = saved.tray,
                score = saved.score,
                bestScore = maxOf(bestScore, saved.score),
                combo = saved.combo,
                isTutorialActive = false,
                isGameOver = false,
                settings = settings
            )
        }

        val freshGrid = PuzzleEngine.emptyGrid()
        return GameUiState(
            grid = freshGrid,
            tray = PuzzleEngine.createPuzzleTray(freshGrid),
            score = 0,
            bestScore = bestScore,
            combo = 0,
            isTutorialActive = false,
            settings = settings
        )
    }

    fun placePiece(
        trayIndex: Int,
        anchor: GridAnchor,
        onRequestInterstitialAfterGameOver: () -> Unit
    ): Boolean {
        if (isPlacingLocked) return false
        val current = _uiState.value
        val piece = current.tray.getOrNull(trayIndex) ?: return false
        if (!PuzzleEngine.canPlacePiece(current.grid, piece.matrix, anchor.row, anchor.col)) {
            return false
        }

        val nextGrid = current.grid.map { it.toMutableList() }
        for (r in piece.matrix.indices) {
            for (c in piece.matrix[r].indices) {
                if (piece.matrix[r][c] == 1) {
                    nextGrid[anchor.row + r][anchor.col + c] = piece.color
                }
            }
        }

        val fullRows = (0 until PuzzleEngine.GRID_SIZE).filter { r -> nextGrid[r].all { it != null } }
        val fullCols = (0 until PuzzleEngine.GRID_SIZE).filter { c ->
            (0 until PuzzleEngine.GRID_SIZE).all { r -> nextGrid[r][c] != null }
        }
        val linesCleared = fullRows.size + fullCols.size

        val nextTray = current.tray.toMutableList()
        nextTray[trayIndex] = null

        if (linesCleared > 0) {
            isPlacingLocked = true
            val nextCombo = current.combo + 1
            val lineBonus = linesCleared * linesCleared * 15 * nextCombo
            val feverBonus = if (nextCombo >= 3) (lineBonus * 0.5).toInt() else 0
            val pointsEarned = piece.cellCount + lineBonus + feverBonus
            val nextScore = if (current.isTutorialActive) 0 else current.score + pointsEarned
            val updatedBest = maxOf(current.bestScore, nextScore)
            if (updatedBest > current.bestScore) {
                storage.saveBestScore(updatedBest)
            }

            val clearCells = mutableSetOf<Pair<Int, Int>>()
            val bursts = mutableListOf<BurstParticle>()

            fun addBurstsForCell(r: Int, c: Int) {
                if (!clearCells.add(r to c)) return
                val cellColor = nextGrid[r][c] ?: return
                for (k in 0 until 4) {
                    val angle = ((2.0 * PI * k) / 4.0 + Random.nextDouble(-0.35, 0.35)).toFloat()
                    bursts.add(
                        BurstParticle(
                            row = r,
                            col = c,
                            color = cellColor,
                            angleRad = angle,
                            speedMultiplier = Random.nextFloat() * 0.9f + 0.7f,
                            sizeRatio = Random.nextFloat() * 0.16f + 0.22f
                        )
                    )
                }
            }

            for (r in fullRows) {
                for (c in 0 until PuzzleEngine.GRID_SIZE) addBurstsForCell(r, c)
            }
            for (c in fullCols) {
                for (r in 0 until PuzzleEngine.GRID_SIZE) addBurstsForCell(r, c)
            }

            val praiseWord = when {
                current.isTutorialActive -> "Wonderful"
                linesCleared == 1 -> "Good"
                linesCleared == 2 -> "Great"
                else -> "Wonderful"
            }

            val praiseColor = when (praiseWord) {
                "Good" -> Color(0xFF67E8F9)
                "Great" -> Color(0xFF4ADE80)
                else -> Color(0xFFFACC15)
            }

            soundEngine.playClear(linesCleared)

            val beatPreviousBest = nextScore > 0 && updatedBest > current.bestScore
            val bannerId = System.currentTimeMillis()

            _uiState.update {
                it.copy(
                    grid = nextGrid.map { row -> row.toList() },
                    tray = nextTray,
                    score = nextScore,
                    bestScore = updatedBest,
                    combo = nextCombo,
                    isNewBest = it.isNewBest || beatPreviousBest,
                    clearingCells = clearCells,
                    clearingRows = fullRows,
                    clearingCols = fullCols,
                    burstParticles = bursts,
                    praiseBanner = PraiseBanner(
                        id = bannerId,
                        title = praiseWord,
                        pointsDelta = pointsEarned,
                        accentColor = praiseColor
                    )
                )
            }

            viewModelScope.launch {
                delay(280)
                val clearedGrid = nextGrid.map { it.toMutableList() }
                for (r in fullRows) {
                    for (c in 0 until PuzzleEngine.GRID_SIZE) clearedGrid[r][c] = null
                }
                for (c in fullCols) {
                    for (r in 0 until PuzzleEngine.GRID_SIZE) clearedGrid[r][c] = null
                }

                if (current.isTutorialActive) {
                    // Show "Wonderful" cleanly, then launch normal 8x8 game!
                    _uiState.update {
                        it.copy(
                            grid = clearedGrid.map { r -> r.toList() },
                            clearingCells = emptySet(),
                            clearingRows = emptyList(),
                            clearingCols = emptyList()
                        )
                    }
                    delay(850)
                    storage.markTutorialCompleted()
                    val freshGrid = PuzzleEngine.emptyGrid()
                    val freshTray = PuzzleEngine.createPuzzleTray(freshGrid)
                    _uiState.update {
                        it.copy(
                            grid = freshGrid,
                            tray = freshTray,
                            score = 0,
                            combo = 0,
                            isTutorialActive = false,
                            burstParticles = emptyList(),
                            praiseBanner = null
                        )
                    }
                    persistCurrentRun()
                    isPlacingLocked = false
                } else {
                    val immutableCleared = clearedGrid.map { it.toList() }
                    val allUsed = nextTray.all { it == null }
                    val finalTray: List<PuzzlePiece?> =
                        if (allUsed) PuzzleEngine.createPuzzleTray(immutableCleared) else nextTray
                    val gameOver = !PuzzleEngine.canAnyPieceFit(immutableCleared, finalTray)

                    _uiState.update {
                        it.copy(
                            grid = immutableCleared,
                            tray = finalTray,
                            clearingCells = emptySet(),
                            clearingRows = emptyList(),
                            clearingCols = emptyList(),
                            isGameOver = gameOver
                        )
                    }

                    if (gameOver) {
                        handleGameOverReached(onRequestInterstitialAfterGameOver)
                    } else {
                        persistCurrentRun()
                    }

                    delay(260)
                    _uiState.update { it.copy(burstParticles = emptyList()) }
                    isPlacingLocked = false

                    delay(650)
                    _uiState.update { state ->
                        if (state.praiseBanner?.id == bannerId) state.copy(praiseBanner = null)
                        else state
                    }
                }
            }
        } else {
            // Normal placement without line clear
            val nextScore = current.score + piece.cellCount
            val updatedBest = maxOf(current.bestScore, nextScore)
            val beatPreviousBest = nextScore > 0 && updatedBest > current.bestScore
            if (updatedBest > current.bestScore) {
                storage.saveBestScore(updatedBest)
            }
            soundEngine.playPlace()

            val immutableNext = nextGrid.map { it.toList() }
            val allUsed = nextTray.all { it == null }
            val finalTray: List<PuzzlePiece?> =
                if (allUsed) PuzzleEngine.createPuzzleTray(immutableNext) else nextTray
            val gameOver = !PuzzleEngine.canAnyPieceFit(immutableNext, finalTray)

            _uiState.update {
                it.copy(
                    grid = immutableNext,
                    tray = finalTray,
                    score = nextScore,
                    bestScore = updatedBest,
                    combo = 0,
                    isGameOver = gameOver,
                    isNewBest = it.isNewBest || beatPreviousBest
                )
            }

            if (gameOver) {
                handleGameOverReached(onRequestInterstitialAfterGameOver)
            } else {
                persistCurrentRun()
            }
        }

        return true
    }

    private fun handleGameOverReached(onRequestInterstitial: () -> Unit) {
        soundEngine.playGameOver()
        storage.clearActiveRun()
        val count = storage.incrementGameOverCount()
        if (count % AdConfig.INTERSTITIAL_EVERY_N_GAME_OVERS == 0) {
            onRequestInterstitial()
        }
    }

    fun restartGame() {
        isPlacingLocked = false
        val freshGrid = PuzzleEngine.emptyGrid()
        val freshTray = PuzzleEngine.createPuzzleTray(freshGrid)
        val best = storage.getBestScore()
        _uiState.update {
            it.copy(
                grid = freshGrid,
                tray = freshTray,
                score = 0,
                bestScore = best,
                combo = 0,
                isTutorialActive = false,
                isGameOver = false,
                isNewBest = false,
                clearingCells = emptySet(),
                clearingRows = emptyList(),
                clearingCols = emptyList(),
                burstParticles = emptyList(),
                praiseBanner = null
            )
        }
        _showSettings.value = false
        persistCurrentRun()
    }

    fun openSettings() {
        _showSettings.value = true
    }

    fun closeSettings() {
        _showSettings.value = false
    }

    fun toggleSound() {
        updateSettings { it.copy(soundEnabled = !it.soundEnabled) }
    }

    fun toggleMusic() {
        updateSettings { it.copy(musicEnabled = !it.musicEnabled) }
    }

    fun toggleVibration() {
        updateSettings { it.copy(vibrationEnabled = !it.vibrationEnabled) }
    }

    fun setVibrationIntensity(intensity: Float) {
        updateSettings { it.copy(vibrationIntensity = intensity.coerceIn(0.2f, 1.0f)) }
    }

    private fun updateSettings(transform: (GameSettings) -> GameSettings) {
        val next = transform(_uiState.value.settings)
        storage.saveSettings(next)
        soundEngine.updateSettings(next)
        _uiState.update { it.copy(settings = next) }
    }

    fun persistCurrentRun() {
        val s = _uiState.value
        if (s.isTutorialActive) return
        if (s.isGameOver) {
            storage.clearActiveRun()
            return
        }
        storage.saveActiveRun(
            SavedRun(
                grid = s.grid,
                tray = s.tray,
                score = s.score,
                combo = s.combo,
                isGameOver = false
            )
        )
    }

    override fun onCleared() {
        persistCurrentRun()
        soundEngine.release()
        super.onCleared()
    }
}

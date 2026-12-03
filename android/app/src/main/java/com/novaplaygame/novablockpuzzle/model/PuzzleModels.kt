package com.novaplaygame.novablockpuzzle.model

import androidx.compose.ui.graphics.Color

enum class BlockColor(
    val key: String,
    val faceLight: Color,
    val faceMain: Color,
    val faceDark: Color,
    val topBevel: Color,
    val leftBevel: Color,
    val rightBevel: Color,
    val bottomBevel: Color,
    val glow: Color
) {
    CYAN(
        key = "cyan",
        faceLight = Color(0xFF9CF5FF),
        faceMain = Color(0xFF1EDBFF),
        faceDark = Color(0xFF00AEEF),
        topBevel = Color(0xFFD6FBFF),
        leftBevel = Color(0xFF67E8FF),
        rightBevel = Color(0xFF008ED6),
        bottomBevel = Color(0xFF005FA3),
        glow = Color(0xFF7CEEFF)
    ),
    AMBER(
        key = "amber",
        faceLight = Color(0xFFFFF799),
        faceMain = Color(0xFFFFD624),
        faceDark = Color(0xFFF5A300),
        topBevel = Color(0xFFFFFCD6),
        leftBevel = Color(0xFFFFE347),
        rightBevel = Color(0xFFDF8900),
        bottomBevel = Color(0xFFAD5C00),
        glow = Color(0xFFFFF47D)
    ),
    EMERALD(
        key = "emerald",
        faceLight = Color(0xFFB4FF99),
        faceMain = Color(0xFF3EE820),
        faceDark = Color(0xFF13B806),
        topBevel = Color(0xFFE0FFD6),
        leftBevel = Color(0xFF6AF244),
        rightBevel = Color(0xFF0F9E06),
        bottomBevel = Color(0xFF086B02),
        glow = Color(0xFF92FF75)
    ),
    ROSE(
        key = "rose",
        faceLight = Color(0xFFFF9991),
        faceMain = Color(0xFFFF3B30),
        faceDark = Color(0xFFD90F0A),
        topBevel = Color(0xFFFFD1CC),
        leftBevel = Color(0xFFFF5D52),
        rightBevel = Color(0xFFC40C08),
        bottomBevel = Color(0xFF8A0404),
        glow = Color(0xFFFF7D75)
    ),
    BLUE(
        key = "blue",
        faceLight = Color(0xFF9ECEFF),
        faceMain = Color(0xFF3087FF),
        faceDark = Color(0xFF0E54DE),
        topBevel = Color(0xFFD4E9FF),
        leftBevel = Color(0xFF59A5FF),
        rightBevel = Color(0xFF0D46C4),
        bottomBevel = Color(0xFF062B8A),
        glow = Color(0xFF7DBAFF)
    ),
    ORANGE(
        key = "orange",
        faceLight = Color(0xFFFFD194),
        faceMain = Color(0xFFFF8E1F),
        faceDark = Color(0xFFE65A00),
        topBevel = Color(0xFFFFE8C4),
        leftBevel = Color(0xFFFFA138),
        rightBevel = Color(0xFFCC4800),
        bottomBevel = Color(0xFF912D00),
        glow = Color(0xFFFFBF69)
    ),
    VIOLET(
        key = "violet",
        faceLight = Color(0xFFF0B8FF),
        faceMain = Color(0xFFC652FF),
        faceDark = Color(0xFF951CE6),
        topBevel = Color(0xFFF8DEFF),
        leftBevel = Color(0xFFD673FF),
        rightBevel = Color(0xFF7D17C9),
        bottomBevel = Color(0xFF520991),
        glow = Color(0xFFE49EFF)
    );

    companion object {
        fun fromKey(key: String?): BlockColor? = entries.firstOrNull { it.key == key }
    }
}

data class PuzzlePiece(
    val id: Long,
    val matrix: List<List<Int>>,
    val color: BlockColor
) {
    val rows: Int get() = matrix.size
    val cols: Int get() = if (matrix.isEmpty()) 0 else matrix[0].size
    val cellCount: Int
        get() = matrix.sumOf { row -> row.count { it == 1 } }
}

data class GridAnchor(
    val row: Int,
    val col: Int
)

data class BurstParticle(
    val row: Int,
    val col: Int,
    val color: BlockColor,
    val angleRad: Float,
    val speedMultiplier: Float,
    val sizeRatio: Float
)

data class PraiseBanner(
    val id: Long,
    val title: String,
    val pointsDelta: Int,
    val accentColor: Color
)

data class GameSettings(
    val soundEnabled: Boolean = true,
    val musicEnabled: Boolean = true,
    val vibrationEnabled: Boolean = true,
    val vibrationIntensity: Float = 0.7f
)

data class GameUiState(
    val grid: List<List<BlockColor?>>,
    val tray: List<PuzzlePiece?>,
    val score: Int = 0,
    val bestScore: Int = 0,
    val combo: Int = 0,
    val isTutorialActive: Boolean = false,
    val tutorialCompletedToast: Boolean = false,
    val isGameOver: Boolean = false,
    val isNewBest: Boolean = false,
    val clearingCells: Set<Pair<Int, Int>> = emptySet(),
    val clearingRows: List<Int> = emptyList(),
    val clearingCols: List<Int> = emptyList(),
    val burstParticles: List<BurstParticle> = emptyList(),
    val praiseBanner: PraiseBanner? = null,
    val settings: GameSettings = GameSettings()
)

package com.novaplaygame.novablockpuzzle.game

import com.novaplaygame.novablockpuzzle.model.BlockColor
import com.novaplaygame.novablockpuzzle.model.GridAnchor
import com.novaplaygame.novablockpuzzle.model.PuzzlePiece
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.random.Random

object PuzzleEngine {

    const val GRID_SIZE = 8

    private data class WeightedShape(
        val matrix: List<List<Int>>,
        val weight: Double
    )

    private val SHAPES: List<WeightedShape> = listOf(
        // Singles & lines
        WeightedShape(listOf(listOf(1)), 7.0),
        WeightedShape(listOf(listOf(1, 1)), 12.0),
        WeightedShape(listOf(listOf(1), listOf(1)), 12.0),
        WeightedShape(listOf(listOf(1, 1, 1)), 14.0),
        WeightedShape(listOf(listOf(1), listOf(1), listOf(1)), 14.0),
        WeightedShape(listOf(listOf(1, 1, 1, 1)), 6.0),
        WeightedShape(listOf(listOf(1), listOf(1), listOf(1), listOf(1)), 6.0),
        WeightedShape(listOf(listOf(1, 1, 1, 1, 1)), 1.5),
        WeightedShape(listOf(listOf(1), listOf(1), listOf(1), listOf(1), listOf(1)), 1.5),

        // Squares & rectangles
        WeightedShape(listOf(listOf(1, 1), listOf(1, 1)), 14.0),
        WeightedShape(
            listOf(
                listOf(1, 1, 1),
                listOf(1, 1, 1),
                listOf(1, 1, 1)
            ),
            1.8
        ),
        WeightedShape(listOf(listOf(1, 1, 1), listOf(1, 1, 1)), 2.2),
        WeightedShape(listOf(listOf(1, 1), listOf(1, 1), listOf(1, 1)), 2.2),

        // Small 2x2 corners
        WeightedShape(listOf(listOf(1, 0), listOf(1, 1)), 10.0),
        WeightedShape(listOf(listOf(0, 1), listOf(1, 1)), 10.0),
        WeightedShape(listOf(listOf(1, 1), listOf(1, 0)), 10.0),
        WeightedShape(listOf(listOf(1, 1), listOf(0, 1)), 10.0),

        // Classic tetrominoes
        WeightedShape(listOf(listOf(1, 1, 1), listOf(0, 1, 0)), 6.0),
        WeightedShape(listOf(listOf(0, 1, 0), listOf(1, 1, 1)), 6.0),
        WeightedShape(listOf(listOf(1, 0), listOf(1, 1), listOf(1, 0)), 5.0),
        WeightedShape(listOf(listOf(0, 1), listOf(1, 1), listOf(0, 1)), 5.0),
        WeightedShape(listOf(listOf(1, 0), listOf(1, 0), listOf(1, 1)), 5.0),
        WeightedShape(listOf(listOf(0, 1), listOf(0, 1), listOf(1, 1)), 5.0),
        WeightedShape(listOf(listOf(1, 1, 0), listOf(0, 1, 1)), 2.5),
        WeightedShape(listOf(listOf(0, 1, 1), listOf(1, 1, 0)), 2.5),

        // 3x3 L-corners
        WeightedShape(listOf(listOf(1, 0, 0), listOf(1, 0, 0), listOf(1, 1, 1)), 1.5),
        WeightedShape(listOf(listOf(0, 0, 1), listOf(0, 0, 1), listOf(1, 1, 1)), 1.5),
        WeightedShape(listOf(listOf(1, 1, 1), listOf(1, 0, 0), listOf(1, 0, 0)), 1.5),
        WeightedShape(listOf(listOf(1, 1, 1), listOf(0, 0, 1), listOf(0, 0, 1)), 1.5)
    )

    private var pieceIdSeq = 1L

    fun nextPieceId(): Long = pieceIdSeq++

    fun emptyGrid(): List<List<BlockColor?>> =
        List(GRID_SIZE) { List(GRID_SIZE) { null } }

    fun canPlacePiece(
        grid: List<List<BlockColor?>>,
        matrix: List<List<Int>>,
        startRow: Int,
        startCol: Int
    ): Boolean {
        for (r in matrix.indices) {
            for (c in matrix[r].indices) {
                if (matrix[r][c] == 0) continue
                val nr = startRow + r
                val nc = startCol + c
                if (nr !in 0 until GRID_SIZE || nc !in 0 until GRID_SIZE) return false
                if (grid[nr][nc] != null) return false
            }
        }
        return true
    }

    fun canPieceFitAnywhere(grid: List<List<BlockColor?>>, piece: PuzzlePiece): Boolean {
        for (r in 0..(GRID_SIZE - piece.rows)) {
            for (c in 0..(GRID_SIZE - piece.cols)) {
                if (canPlacePiece(grid, piece.matrix, r, c)) return true
            }
        }
        return false
    }

    fun canAnyPieceFit(grid: List<List<BlockColor?>>, tray: List<PuzzlePiece?>): Boolean =
        tray.any { piece -> piece != null && canPieceFitAnywhere(grid, piece) }

    fun findCompletedLinesAfterPlace(
        grid: List<List<BlockColor?>>,
        matrix: List<List<Int>>,
        startRow: Int,
        startCol: Int
    ): Pair<List<Int>, List<Int>> {
        val fullRows = mutableListOf<Int>()
        val fullCols = mutableListOf<Int>()

        for (r in 0 until GRID_SIZE) {
            var rowFull = true
            val pr = r - startRow
            for (c in 0 until GRID_SIZE) {
                if (grid[r][c] != null) continue
                val pc = c - startCol
                if (pr in matrix.indices && pc in matrix[pr].indices && matrix[pr][pc] == 1) continue
                rowFull = false
                break
            }
            if (rowFull) fullRows.add(r)
        }

        for (c in 0 until GRID_SIZE) {
            var colFull = true
            val pc = c - startCol
            for (r in 0 until GRID_SIZE) {
                if (grid[r][c] != null) continue
                val pr = r - startRow
                if (pr in matrix.indices && pc in matrix[pr].indices && matrix[pr][pc] == 1) continue
                colFull = false
                break
            }
            if (colFull) fullCols.add(c)
        }

        return fullRows to fullCols
    }

    fun applyPlaceAndClear(
        grid: List<List<BlockColor?>>,
        matrix: List<List<Int>>,
        startRow: Int,
        startCol: Int,
        color: BlockColor
    ): Pair<List<List<BlockColor?>>, Int> {
        val mutable = grid.map { it.toMutableList() }
        for (r in matrix.indices) {
            for (c in matrix[r].indices) {
                if (matrix[r][c] == 1) {
                    mutable[startRow + r][startCol + c] = color
                }
            }
        }

        val fullRows = (0 until GRID_SIZE).filter { r -> mutable[r].all { it != null } }
        val fullCols = (0 until GRID_SIZE).filter { c -> (0 until GRID_SIZE).all { r -> mutable[r][c] != null } }

        fullRows.forEach { r ->
            for (c in 0 until GRID_SIZE) mutable[r][c] = null
        }
        fullCols.forEach { c ->
            for (r in 0 until GRID_SIZE) mutable[r][c] = null
        }

        return mutable.map { it.toList() } to (fullRows.size + fullCols.size)
    }

    fun snapAnchor(
        grid: List<List<BlockColor?>>,
        piece: PuzzlePiece,
        exactRow: Float,
        exactCol: Float
    ): GridAnchor? {
        val baseRow = exactRow.roundToInt()
        val baseCol = exactCol.roundToInt()

        if (canPlacePiece(grid, piece.matrix, baseRow, baseCol)) {
            return GridAnchor(baseRow, baseCol)
        }

        var best: GridAnchor? = null
        var bestDist = Float.MAX_VALUE
        for (dr in -1..1) {
            for (dc in -1..1) {
                if (dr == 0 && dc == 0) continue
                val r = baseRow + dr
                val c = baseCol + dc
                val dist = hypot((r - exactRow).toDouble(), (c - exactCol).toDouble()).toFloat()
                if (dist <= 0.72f && dist < bestDist && canPlacePiece(grid, piece.matrix, r, c)) {
                    bestDist = dist
                    best = GridAnchor(r, c)
                }
            }
        }
        return best
    }

    private fun countUnits(matrix: List<List<Int>>): Int =
        matrix.sumOf { row -> row.count { it == 1 } }

    private fun boardFillRatio(grid: List<List<BlockColor?>>): Double {
        val filled = grid.sumOf { row -> row.count { it != null } }
        return filled.toDouble() / (GRID_SIZE * GRID_SIZE)
    }

    private fun pickWeightedShape(fillRatio: Double, maxCells: Int): List<List<Int>> {
        val candidates = SHAPES.filter { countUnits(it.matrix) <= maxCells }.map { shape ->
            val cells = countUnits(shape.matrix)
            val mod = when {
                fillRatio >= 0.45 -> if (cells >= 5) 0.08 else if (cells <= 3) 2.1 else 0.85
                fillRatio >= 0.28 -> if (cells >= 5) 0.35 else if (cells <= 3) 1.45 else 1.0
                else -> if (cells >= 5) 0.85 else 1.0
            }
            shape.matrix to maxOf(0.15, shape.weight * mod)
        }
        val pool = if (candidates.isNotEmpty()) candidates else SHAPES.map { it.matrix to it.weight }
        val totalWeight = pool.sumOf { it.second }
        var r = Random.nextDouble() * totalWeight
        for ((matrix, weight) in pool) {
            r -= weight
            if (r <= 0.0) return matrix
        }
        return SHAPES.first().matrix
    }

    private data class PlacementEval(val row: Int, val col: Int, val clearedLines: Int, val score: Int)

    private fun findBestPlacement(grid: List<List<BlockColor?>>, matrix: List<List<Int>>): PlacementEval? {
        val pRows = matrix.size
        val pCols = matrix[0].size
        var best: PlacementEval? = null
        for (r in 0..(GRID_SIZE - pRows)) {
            for (c in 0..(GRID_SIZE - pCols)) {
                if (!canPlacePiece(grid, matrix, r, c)) continue
                val (fullRows, fullCols) = findCompletedLinesAfterPlace(grid, matrix, r, c)
                val cleared = fullRows.size + fullCols.size
                var score = cleared * 200
                if (r == 0 || r + pRows == GRID_SIZE) score += 3
                if (c == 0 || c + pCols == GRID_SIZE) score += 3
                for (pr in matrix.indices) {
                    for (pc in matrix[pr].indices) {
                        if (matrix[pr][pc] == 0) continue
                        val gr = r + pr
                        val gc = c + pc
                        if (gr > 0 && grid[gr - 1][gc] != null) score += 2
                        if (gr < GRID_SIZE - 1 && grid[gr + 1][gc] != null) score += 2
                        if (gc > 0 && grid[gr][gc - 1] != null) score += 2
                        if (gc < GRID_SIZE - 1 && grid[gr][gc + 1] != null) score += 2
                    }
                }
                if (best == null || score > best.score) {
                    best = PlacementEval(r, c, cleared, score)
                }
            }
        }
        return best
    }

    fun createPuzzleTray(grid: List<List<BlockColor?>> = emptyGrid()): List<PuzzlePiece> {
        var simGrid = grid
        val selected = mutableListOf<PuzzlePiece>()
        var largeCount = 0
        var compactCount = 0

        for (slot in 0 until 3) {
            val fillRatio = boardFillRatio(simGrid)
            val mustPickCompact = (slot == 2 && compactCount == 0)
            val maxCells = when {
                mustPickCompact -> 3
                fillRatio >= 0.35 || largeCount >= 1 -> 4
                fillRatio >= 0.25 -> 5
                else -> 9
            }

            var chosenMatrix: List<List<Int>>? = null
            var chosenPlacement: PlacementEval? = null

            for (attempt in 0 until 18) {
                val candidate = pickWeightedShape(fillRatio, maxCells)
                val cells = countUnits(candidate)
                if (cells >= 5 && (largeCount >= 1 || fillRatio >= 0.35)) continue
                if (cells >= 6 && fillRatio >= 0.25) continue

                val placement = findBestPlacement(simGrid, candidate) ?: continue
                if (fillRatio >= 0.28 && placement.clearedLines == 0 && attempt < 10) {
                    if (chosenMatrix == null) {
                        chosenMatrix = candidate
                        chosenPlacement = placement
                    }
                    continue
                }
                chosenMatrix = candidate
                chosenPlacement = placement
                break
            }

            if (chosenMatrix == null) {
                for (fallback in SHAPES.sortedBy { countUnits(it.matrix) }) {
                    val placement = findBestPlacement(simGrid, fallback.matrix)
                    if (placement != null) {
                        chosenMatrix = fallback.matrix
                        chosenPlacement = placement
                        break
                    }
                }
            }

            if (chosenMatrix != null && chosenPlacement != null) {
                val cells = countUnits(chosenMatrix)
                if (cells >= 5) largeCount++
                if (cells <= 3) compactCount++
                val color = BlockColor.entries[Random.nextInt(BlockColor.entries.size)]
                val piece = PuzzlePiece(id = nextPieceId(), matrix = chosenMatrix, color = color)
                selected.add(piece)
                simGrid = applyPlaceAndClear(
                    simGrid,
                    chosenMatrix,
                    chosenPlacement.row,
                    chosenPlacement.col,
                    color
                ).first
            } else {
                compactCount++
                val color = BlockColor.entries[Random.nextInt(BlockColor.entries.size)]
                selected.add(PuzzlePiece(id = nextPieceId(), matrix = listOf(listOf(1)), color = color))
            }
        }

        return selected.shuffled()
    }

    /**
     * First-launch tutorial board: almost completely filled 8x8 board leaving a clean
     * rectangular 2x3 gap in the center (rows 3..4, cols 2..4).
     * Placing the matching 2x3 piece from the tray clears 5 lines (> 2 lines -> "Wonderful").
     */
    fun createTutorialBoardAndTray(): Pair<List<List<BlockColor?>>, List<PuzzlePiece?>> {
        val palette = listOf(
            BlockColor.CYAN,
            BlockColor.EMERALD,
            BlockColor.BLUE,
            BlockColor.ORANGE,
            BlockColor.VIOLET,
            BlockColor.ROSE
        )
        val grid = MutableList(GRID_SIZE) { r ->
            MutableList<BlockColor?>(GRID_SIZE) { c ->
                val inCenterGap = (r in 3..4) && (c in 2..4)
                val outerCornerAccent = (r == 0 || r == 7) && (c == 0 || c == 7)
                when {
                    inCenterGap -> null
                    outerCornerAccent -> null
                    else -> palette[(r * 3 + c) % palette.size]
                }
            }
        }

        val tutorialPiece = PuzzlePiece(
            id = nextPieceId(),
            matrix = listOf(
                listOf(1, 1, 1),
                listOf(1, 1, 1)
            ),
            color = BlockColor.AMBER
        )

        return grid.map { it.toList() } to listOf(null, tutorialPiece, null)
    }

    fun tutorialTargetAnchor(): GridAnchor = GridAnchor(row = 3, col = 2)

    fun isSameColorPaletteClose(a: Int, b: Int): Boolean = abs(a - b) <= 1
}

package com.novaplaygame.novablockpuzzle.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.TouchApp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.novaplaygame.novablockpuzzle.ads.AdsController
import com.novaplaygame.novablockpuzzle.ads.BannerAdSlot
import com.novaplaygame.novablockpuzzle.game.PuzzleEngine
import com.novaplaygame.novablockpuzzle.model.GameUiState
import com.novaplaygame.novablockpuzzle.model.GridAnchor
import com.novaplaygame.novablockpuzzle.model.PuzzlePiece
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

private data class ActiveDragState(
    val trayIndex: Int,
    val piece: PuzzlePiece,
    val fingerRoot: Offset,
    val liftPx: Float
)

@Composable
fun GameScreen(
    uiState: GameUiState,
    adsController: AdsController,
    onPlacePiece: (trayIndex: Int, anchor: GridAnchor) -> Boolean,
    onOpenSettings: () -> Unit,
    onReplay: () -> Unit
) {
    val density = LocalDensity.current
    var boardOriginRoot by remember { mutableStateOf(Offset.Zero) }
    var boardWidthPx by remember { mutableStateOf(1f) }
    var activeDrag by remember { mutableStateOf<ActiveDragState?>(null) }
    var traySlotCenters by remember { mutableStateOf<Map<Int, Offset>>(emptyMap()) }

    val burstProgress = remember { Animatable(0f) }
    LaunchedEffect(uiState.burstParticles) {
        if (uiState.burstParticles.isNotEmpty()) {
            burstProgress.snapTo(0f)
            burstProgress.animateTo(
                targetValue = 1f,
                animationSpec = tween(durationMillis = 480, easing = FastOutSlowInEasing)
            )
        }
    }

    val cellSizePx = boardWidthPx / PuzzleEngine.GRID_SIZE

    val hoverAnchor: GridAnchor? = remember(activeDrag, boardOriginRoot, cellSizePx, uiState.grid) {
        val drag = activeDrag ?: return@remember null
        if (cellSizePx <= 1f) return@remember null
        val targetX = drag.fingerRoot.x
        val targetY = drag.fingerRoot.y - drag.liftPx
        val boardEnd = boardOriginRoot.x + boardWidthPx
        val boardBottom = boardOriginRoot.y + boardWidthPx
        if (
            targetX < boardOriginRoot.x - cellSizePx * 0.85f ||
            targetX > boardEnd + cellSizePx * 0.85f ||
            targetY < boardOriginRoot.y - cellSizePx * 0.85f ||
            targetY > boardBottom + cellSizePx * 0.85f
        ) {
            return@remember null
        }

        val exactCol = (targetX - boardOriginRoot.x - (drag.piece.cols * cellSizePx) / 2f) / cellSizePx
        val exactRow = (targetY - boardOriginRoot.y - (drag.piece.rows * cellSizePx) / 2f) / cellSizePx
        PuzzleEngine.snapAnchor(uiState.grid, drag.piece, exactRow, exactCol)
    }
    val latestHoverAnchor by rememberUpdatedState(hoverAnchor)
    val latestOnPlacePiece by rememberUpdatedState(onPlacePiece)

    val previewLines = remember(hoverAnchor, activeDrag, uiState.grid) {
        val anchor = hoverAnchor
        val piece = activeDrag?.piece
        if (anchor == null || piece == null) {
            emptyList<Int>() to emptyList<Int>()
        } else {
            PuzzleEngine.findCompletedLinesAfterPlace(uiState.grid, piece.matrix, anchor.row, anchor.col)
        }
    }

    val highlightMask = remember(previewLines) {
        val set = mutableSetOf<Pair<Int, Int>>()
        for (r in previewLines.first) {
            for (c in 0 until PuzzleEngine.GRID_SIZE) set.add(r to c)
        }
        for (c in previewLines.second) {
            for (r in 0 until PuzzleEngine.GRID_SIZE) set.add(r to c)
        }
        set
    }

    val ghostCells = remember(hoverAnchor, activeDrag) {
        val anchor = hoverAnchor
        val piece = activeDrag?.piece
        if (anchor == null || piece == null) emptySet()
        else buildSet {
            for (r in piece.matrix.indices) {
                for (c in piece.matrix[r].indices) {
                    if (piece.matrix[r][c] == 1) {
                        add((anchor.row + r) to (anchor.col + c))
                    }
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF1D4ED8),
                        Color(0xFF10205A),
                        Color(0xFF0A1332)
                    )
                )
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Top Score Bar: Crown Best (left), Current Score (center), Gear Settings (right)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color(0xFF131E3A).copy(alpha = 0.85f))
                        .border(1.dp, Color(0xFFFACC15).copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                        .padding(horizontal = 12.dp, vertical = 7.dp)
                ) {
                    CrownIcon(modifier = Modifier.size(20.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "%,d".format(uiState.bestScore),
                        color = Color(0xFFFDE047),
                        fontSize = 16.sp,
                        fontWeight = FontWeight.ExtraBold
                    )
                }

                Text(
                    text = "%,d".format(uiState.score),
                    style = TextStyle(
                        color = Color.White,
                        fontSize = 36.sp,
                        fontWeight = FontWeight.Black,
                        shadow = Shadow(
                            color = Color(0xBB091026),
                            offset = Offset(0f, 5f),
                            blurRadius = 3f
                        )
                    )
                )

                IconButton(
                    onClick = onOpenSettings,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color(0xFF131E3A).copy(alpha = 0.88f))
                        .border(1.dp, Color.White.copy(alpha = 0.22f), RoundedCornerShape(14.dp))
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Settings,
                        contentDescription = "Settings",
                        tint = Color.White
                    )
                }
            }

            if (uiState.isTutorialActive) {
                Text(
                    text = "Drag the block into the center gap!",
                    color = Color(0xFFFDE047),
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(bottom = 4.dp)
                )
            }

            // Responsive Play Area (8x8 Board + 3-Piece Tray) never overlapping bottom banner ad
            BoxWithConstraints(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 4.dp),
                contentAlignment = Alignment.Center
            ) {
                val maxBoardDp = minOf(maxWidth - 8.dp, maxHeight * 0.67f, 460.dp)
                val trayHeightDp = minOf(128.dp, maxOf(88.dp, maxHeight * 0.24f))

                Column(
                    modifier = Modifier.fillMaxSize(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceEvenly
                ) {
                    // 8x8 Board Card
                    Box(
                        modifier = Modifier
                            .size(maxBoardDp)
                            .clip(RoundedCornerShape(18.dp))
                            .background(Color(0xFF0C1536))
                            .border(2.dp, Color(0xFF60A5FA).copy(alpha = 0.45f), RoundedCornerShape(18.dp))
                            .padding(8.dp)
                    ) {
                        Canvas(
                            modifier = Modifier
                                .fillMaxSize()
                                .onGloballyPositioned { coords ->
                                    boardOriginRoot = coords.positionInRoot()
                                    boardWidthPx = coords.size.width.toFloat().coerceAtLeast(1f)
                                }
                        ) {
                            val cs = size.width / PuzzleEngine.GRID_SIZE
                            for (r in 0 until PuzzleEngine.GRID_SIZE) {
                                for (c in 0 until PuzzleEngine.GRID_SIZE) {
                                    val tl = Offset(c * cs, r * cs)
                                    val cellColor = uiState.grid[r][c]
                                    val isClearing = (r to c) in uiState.clearingCells
                                    val isHighlight = (r to c) in highlightMask

                                    if (cellColor != null) {
                                        drawJewelBlock(
                                            topLeft = tl,
                                            cellSize = cs,
                                            color = cellColor,
                                            isClearing = isClearing,
                                            highlightRing = isHighlight
                                        )
                                    } else if ((r to c) in ghostCells && activeDrag != null) {
                                        drawEmptyCell(tl, cs)
                                        drawJewelBlock(
                                            topLeft = tl,
                                            cellSize = cs,
                                            color = activeDrag!!.piece.color,
                                            isGhost = true
                                        )
                                    } else {
                                        drawEmptyCell(tl, cs)
                                    }
                                }
                            }

                            // Color-matched clearing sweep beams
                            for (r in uiState.clearingRows) {
                                drawRoundRect(
                                    color = Color.White.copy(alpha = 0.48f),
                                    topLeft = Offset(0f, r * cs + cs * 0.15f),
                                    size = Size(size.width, cs * 0.7f),
                                    cornerRadius = CornerRadius(cs * 0.25f)
                                )
                            }
                            for (c in uiState.clearingCols) {
                                drawRoundRect(
                                    color = Color.White.copy(alpha = 0.48f),
                                    topLeft = Offset(c * cs + cs * 0.15f, 0f),
                                    size = Size(cs * 0.7f, size.height),
                                    cornerRadius = CornerRadius(cs * 0.25f)
                                )
                            }

                            // Bursting & fading colored shards for cleared blocks
                            if (uiState.burstParticles.isNotEmpty()) {
                                val t = burstProgress.value
                                val fadeAlpha = (1f - t).coerceIn(0f, 1f)
                                for (p in uiState.burstParticles) {
                                    val cx = (p.col + 0.5f) * cs
                                    val cy = (p.row + 0.5f) * cs
                                    val dist = cs * 1.35f * p.speedMultiplier * t
                                    val px = cx + cos(p.angleRad) * dist
                                    val py = cy + sin(p.angleRad) * dist + (t * t * cs * 0.35f)
                                    val shardSize = cs * p.sizeRatio * (1f - t * 0.45f)
                                    drawRoundRect(
                                        color = p.color.faceMain.copy(alpha = fadeAlpha),
                                        topLeft = Offset(px - shardSize / 2f, py - shardSize / 2f),
                                        size = Size(shardSize, shardSize),
                                        cornerRadius = CornerRadius(3f)
                                    )
                                    drawRoundRect(
                                        color = p.color.topBevel.copy(alpha = fadeAlpha * 0.85f),
                                        topLeft = Offset(px - shardSize / 4f, py - shardSize / 4f),
                                        size = Size(shardSize * 0.5f, shardSize * 0.5f),
                                        cornerRadius = CornerRadius(2f)
                                    )
                                }
                            }
                        }

                        // Motivational Line Clear Popup ("Good", "Great", "Wonderful")
                        androidx.compose.animation.AnimatedVisibility(
                            visible = uiState.praiseBanner != null,
                            enter = fadeIn(tween(120)) + scaleIn(initialScale = 0.65f, animationSpec = tween(180)),
                            exit = fadeOut(tween(240)) + scaleOut(targetScale = 1.08f, animationSpec = tween(240)),
                            modifier = Modifier.align(Alignment.Center)
                        ) {
                            uiState.praiseBanner?.let { banner ->
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(20.dp))
                                        .background(Color(0xD90A1332))
                                        .border(2.dp, banner.accentColor, RoundedCornerShape(20.dp))
                                        .padding(horizontal = 24.dp, vertical = 10.dp)
                                ) {
                                    Text(
                                        text = banner.title,
                                        color = banner.accentColor,
                                        fontSize = 30.sp,
                                        fontWeight = FontWeight.Black
                                    )
                                    if (!uiState.isTutorialActive) {
                                        Text(
                                            text = "+${banner.pointsDelta}",
                                            color = Color.White,
                                            fontSize = 15.sp,
                                            fontWeight = FontWeight.ExtraBold
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 3-Piece Tray Below Board
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(trayHeightDp)
                            .clip(RoundedCornerShape(18.dp))
                            .background(Color(0xFF0E1A42).copy(alpha = 0.88f))
                            .border(1.5.dp, Color(0xFF60A5FA).copy(alpha = 0.35f), RoundedCornerShape(18.dp))
                            .padding(horizontal = 8.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        for (idx in 0 until 3) {
                            val piece = uiState.tray.getOrNull(idx)
                            val isCurrentlyDragged = activeDrag?.trayIndex == idx
                            val liftPx = with(density) { 64.dp.toPx() }

                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxSize()
                                    .onGloballyPositioned { coords: LayoutCoordinates ->
                                        val pos = coords.positionInRoot()
                                        val center = Offset(
                                            pos.x + coords.size.width / 2f,
                                            pos.y + coords.size.height / 2f
                                        )
                                        if (traySlotCenters[idx] != center) {
                                            traySlotCenters = traySlotCenters + (idx to center)
                                        }
                                    }
                                    .then(
                                        if (piece != null && !uiState.isGameOver) {
                                            Modifier.pointerInput(piece.id, boardOriginRoot, boardWidthPx) {
                                                detectDragGestures(
                                                    onDragStart = { localOffset ->
                                                        val slotCenter = traySlotCenters[idx]
                                                        val startRoot = if (slotCenter != null) {
                                                            Offset(
                                                                slotCenter.x - size.width / 2f + localOffset.x,
                                                                slotCenter.y - size.height / 2f + localOffset.y
                                                            )
                                                        } else {
                                                            Offset.Zero
                                                        }
                                                        activeDrag = ActiveDragState(
                                                            trayIndex = idx,
                                                            piece = piece,
                                                            fingerRoot = startRoot,
                                                            liftPx = liftPx
                                                        )
                                                    },
                                                    onDrag = { change, dragAmount ->
                                                        change.consume()
                                                        activeDrag = activeDrag?.let { cur ->
                                                            cur.copy(fingerRoot = cur.fingerRoot + dragAmount)
                                                        }
                                                    },
                                                    onDragEnd = {
                                                        val snap = latestHoverAnchor
                                                        val drag = activeDrag
                                                        activeDrag = null
                                                        if (drag != null && snap != null) {
                                                            latestOnPlacePiece(drag.trayIndex, snap)
                                                        }
                                                    },
                                                    onDragCancel = {
                                                        activeDrag = null
                                                    }
                                                )
                                            }
                                        } else {
                                            Modifier
                                        }
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                if (piece != null && !isCurrentlyDragged) {
                                    PiecePreviewCanvas(
                                        piece = piece,
                                        maxSlotHeightPx = with(density) { (trayHeightDp - 14.dp).toPx() }
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Dedicated Bottom AdMob Banner Slot (never overlaps board or tray)
            BannerAdSlot(adsController = adsController)
        }

        // Floating Dragged Piece Rendered Directly Under Elevated Finger Position
        activeDrag?.let { drag ->
            val cs = cellSizePx.coerceAtLeast(24f)
            val totalW = drag.piece.cols * cs
            val totalH = drag.piece.rows * cs
            val drawTopLeft = Offset(
                drag.fingerRoot.x - totalW / 2f,
                drag.fingerRoot.y - drag.liftPx - totalH / 2f
            )
            Canvas(
                modifier = Modifier
                    .offset {
                        IntOffset(drawTopLeft.x.roundToInt(), drawTopLeft.y.roundToInt())
                    }
                    .size(
                        width = with(density) { totalW.toDp() },
                        height = with(density) { totalH.toDp() }
                    )
            ) {
                for (r in drag.piece.matrix.indices) {
                    for (c in drag.piece.matrix[r].indices) {
                        if (drag.piece.matrix[r][c] == 1) {
                            drawJewelBlock(
                                topLeft = Offset(c * cs, r * cs),
                                cellSize = cs,
                                color = drag.piece.color,
                                highlightRing = true
                            )
                        }
                    }
                }
            }
        }

        // First-Launch Tutorial Animated Finger Dragging from Tray into Center Gap
        if (uiState.isTutorialActive && activeDrag == null) {
            val startCenter = traySlotCenters[1]
            val targetAnchor = PuzzleEngine.tutorialTargetAnchor()
            val cs = cellSizePx
            if (startCenter != null && cs > 4f) {
                val endCenter = Offset(
                    boardOriginRoot.x + (targetAnchor.col + 1.5f) * cs,
                    boardOriginRoot.y + (targetAnchor.row + 1.0f) * cs
                )
                TutorialFingerOverlay(
                    fromRoot = startCenter,
                    toRoot = endCenter
                )
            }
        }

        // Game Over Modal
        if (uiState.isGameOver) {
            GameOverDialog(
                finalScore = uiState.score,
                bestScore = uiState.bestScore,
                isNewBest = uiState.isNewBest,
                onReplay = onReplay
            )
        }
    }
}

@Composable
private fun PiecePreviewCanvas(
    piece: PuzzlePiece,
    maxSlotHeightPx: Float
) {
    val maxDim = maxOf(piece.rows, piece.cols).coerceAtLeast(1)
    val cellPx = minOf(maxSlotHeightPx / maxDim, 54f).coerceAtLeast(18f)
    val density = LocalDensity.current
    val widthDp = with(density) { (piece.cols * cellPx).toDp() }
    val heightDp = with(density) { (piece.rows * cellPx).toDp() }

    Canvas(modifier = Modifier.size(width = widthDp, height = heightDp)) {
        for (r in piece.matrix.indices) {
            for (c in piece.matrix[r].indices) {
                if (piece.matrix[r][c] == 1) {
                    drawJewelBlock(
                        topLeft = Offset(c * cellPx, r * cellPx),
                        cellSize = cellPx,
                        color = piece.color
                    )
                }
            }
        }
    }
}

@Composable
private fun TutorialFingerOverlay(
    fromRoot: Offset,
    toRoot: Offset
) {
    val transition = rememberInfiniteTransition(label = "tutorial_finger")
    val progress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1500, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "finger_glide"
    )

    val x = fromRoot.x + (toRoot.x - fromRoot.x) * progress
    val y = fromRoot.y + (toRoot.y - fromRoot.y) * progress
    val alpha = if (progress > 0.85f) (1f - progress) / 0.15f else 1f

    Box(
        modifier = Modifier
            .offset { IntOffset((x - 36f).roundToInt(), (y - 12f).roundToInt()) }
            .size(56.dp)
            .clip(RoundedCornerShape(28.dp))
            .background(Color(0xFF0F172A).copy(alpha = 0.55f * alpha)),
        contentAlignment = Alignment.Center
    ) {
        Icon(
            imageVector = Icons.Rounded.TouchApp,
            contentDescription = "Drag Piece Tutorial",
            tint = Color(0xFFFDE047).copy(alpha = alpha),
            modifier = Modifier.size(38.dp)
        )
    }
}

@Composable
private fun CrownIcon(modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val crownPath = Path().apply {
            moveTo(w * 0.10f, h * 0.78f)
            lineTo(w * 0.08f, h * 0.28f)
            lineTo(w * 0.34f, h * 0.50f)
            lineTo(w * 0.50f, h * 0.16f)
            lineTo(w * 0.66f, h * 0.50f)
            lineTo(w * 0.92f, h * 0.28f)
            lineTo(w * 0.90f, h * 0.78f)
            close()
        }
        drawPath(path = crownPath, color = Color(0xFFFACC15))
        drawRect(
            color = Color(0xFFF59E0B),
            topLeft = Offset(w * 0.10f, h * 0.80f),
            size = Size(w * 0.80f, h * 0.12f)
        )
    }
}

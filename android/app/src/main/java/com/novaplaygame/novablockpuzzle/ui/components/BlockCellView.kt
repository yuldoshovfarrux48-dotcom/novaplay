package com.novaplaygame.novablockpuzzle.ui.components

import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import com.novaplaygame.novablockpuzzle.model.BlockColor

fun DrawScope.drawEmptyCell(topLeft: Offset, cellSize: Float) {
    val pad = cellSize * 0.045f
    val x = topLeft.x + pad
    val y = topLeft.y + pad
    val s = cellSize - pad * 2f
    val radius = CornerRadius(maxOf(3f, s * 0.14f))

    drawRoundRect(
        color = Color(0xFF15244E),
        topLeft = Offset(x, y),
        size = Size(s, s),
        cornerRadius = radius
    )
    drawRoundRect(
        color = Color(0xFF0A122C),
        topLeft = Offset(x, y),
        size = Size(s, s),
        cornerRadius = radius,
        style = Stroke(width = maxOf(1.5f, s * 0.04f))
    )
}

fun DrawScope.drawJewelBlock(
    topLeft: Offset,
    cellSize: Float,
    color: BlockColor,
    alpha: Float = 1f,
    isGhost: Boolean = false,
    isClearing: Boolean = false,
    highlightRing: Boolean = false
) {
    val pad = cellSize * 0.045f
    val bx = topLeft.x + pad
    val by = topLeft.y + pad
    val bs = cellSize - pad * 2f
    val rad = maxOf(3f, bs * 0.13f)

    if (isClearing) {
        drawRoundRect(
            brush = Brush.radialGradient(
                colors = listOf(Color.White, color.glow, color.faceMain),
                center = Offset(bx + bs * 0.5f, by + bs * 0.5f),
                radius = bs * 0.72f
            ),
            topLeft = Offset(bx, by),
            size = Size(bs, bs),
            cornerRadius = CornerRadius(rad),
            alpha = alpha
        )
        drawRoundRect(
            color = Color.White,
            topLeft = Offset(bx, by),
            size = Size(bs, bs),
            cornerRadius = CornerRadius(rad),
            style = Stroke(width = maxOf(2f, bs * 0.08f)),
            alpha = alpha
        )
        return
    }

    if (isGhost) {
        drawRoundRect(
            color = color.faceMain.copy(alpha = 0.25f * alpha),
            topLeft = Offset(bx, by),
            size = Size(bs, bs),
            cornerRadius = CornerRadius(rad)
        )
        drawRoundRect(
            color = color.glow.copy(alpha = 0.92f * alpha),
            topLeft = Offset(bx + 1f, by + 1f),
            size = Size(bs - 2f, bs - 2f),
            cornerRadius = CornerRadius(rad),
            style = Stroke(width = maxOf(2f, bs * 0.085f))
        )
        return
    }

    val bevel = maxOf(3f, bs * 0.155f)
    val ix = bx + bevel
    val iy = by + bevel
    val iSize = bs - bevel * 2f

    // Top bevel trapezoid
    drawPath(
        path = Path().apply {
            moveTo(bx, by)
            lineTo(bx + bs, by)
            lineTo(ix + iSize, iy)
            lineTo(ix, iy)
            close()
        },
        color = color.topBevel,
        alpha = alpha
    )

    // Left bevel trapezoid
    drawPath(
        path = Path().apply {
            moveTo(bx, by)
            lineTo(ix, iy)
            lineTo(ix, iy + iSize)
            lineTo(bx, by + bs)
            close()
        },
        color = color.leftBevel,
        alpha = alpha
    )

    // Right bevel trapezoid
    drawPath(
        path = Path().apply {
            moveTo(bx + bs, by)
            lineTo(bx + bs, by + bs)
            lineTo(ix + iSize, iy + iSize)
            lineTo(ix + iSize, iy)
            close()
        },
        color = color.rightBevel,
        alpha = alpha
    )

    // Bottom bevel trapezoid
    drawPath(
        path = Path().apply {
            moveTo(bx, by + bs)
            lineTo(ix, iy + iSize)
            lineTo(ix + iSize, iy + iSize)
            lineTo(bx + bs, by + bs)
            close()
        },
        color = color.bottomBevel,
        alpha = alpha
    )

    // Luminous inner face gradient
    drawRect(
        brush = Brush.linearGradient(
            colors = listOf(color.faceLight, color.faceMain, color.faceDark),
            start = Offset(ix, iy),
            end = Offset(ix + iSize, iy + iSize)
        ),
        topLeft = Offset(ix, iy),
        size = Size(iSize, iSize),
        alpha = alpha
    )

    // Upper-left diagonal crystal reflection
    drawPath(
        path = Path().apply {
            moveTo(ix, iy)
            lineTo(ix + iSize * 0.85f, iy)
            lineTo(ix, iy + iSize * 0.85f)
            close()
        },
        color = Color.White.copy(alpha = 0.28f * alpha)
    )

    // Corner glint dot
    drawCircle(
        color = Color.White.copy(alpha = 0.9f * alpha),
        radius = maxOf(1.6f, bs * 0.065f),
        center = Offset(ix + maxOf(3f, iSize * 0.16f), iy + maxOf(3f, iSize * 0.16f))
    )

    if (highlightRing) {
        drawRoundRect(
            color = Color.White,
            topLeft = Offset(bx, by),
            size = Size(bs, bs),
            cornerRadius = CornerRadius(rad),
            style = Stroke(width = maxOf(2.5f, bs * 0.09f))
        )
    }
}

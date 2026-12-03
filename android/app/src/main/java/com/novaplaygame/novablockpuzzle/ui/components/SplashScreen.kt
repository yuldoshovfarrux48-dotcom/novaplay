package com.novaplaygame.novablockpuzzle.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.novaplaygame.novablockpuzzle.model.BlockColor

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SplashScreen() {
    val infiniteTransition = rememberInfiniteTransition(label = "splash_spin")
    val rotationDeg by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1200, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "puzzle_rotation"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF1D4ED8),
                        Color(0xFF172D7A),
                        Color(0xFF0B1538)
                    )
                )
            )
            .padding(horizontal = 24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            val words = listOf(
                listOf(
                    'N' to Color(0xFFFDE047),
                    'O' to Color(0xFF7DD3FC),
                    'V' to Color(0xFFF87171),
                    'A' to Color(0xFF6EE7B7)
                ),
                listOf(
                    'P' to Color(0xFFFFFFFF),
                    'L' to Color(0xFFFDBA74),
                    'A' to Color(0xFFD8B4FE),
                    'Y' to Color(0xFFFDE047)
                ),
                listOf(
                    'G' to Color(0xFF67E8F9),
                    'A' to Color(0xFF4ADE80),
                    'M' to Color(0xFFFBBF24),
                    'E' to Color(0xFFF87171)
                )
            )

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                words.forEach { wordLetters ->
                    Row {
                        wordLetters.forEach { (ch, color) ->
                            Text(
                                text = ch.toString(),
                                style = TextStyle(
                                    color = color,
                                    fontSize = 36.sp,
                                    fontWeight = FontWeight.Black,
                                    shadow = Shadow(
                                        color = Color(0xAA0A1026),
                                        offset = Offset(0f, 6f),
                                        blurRadius = 4f
                                    )
                                )
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(34.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center
            ) {
                Canvas(
                    modifier = Modifier
                        .size(34.dp)
                        .graphicsLayer { rotationZ = rotationDeg }
                ) {
                    val half = size.width / 2f
                    drawJewelBlock(Offset(0f, 0f), half, BlockColor.CYAN)
                    drawJewelBlock(Offset(half, 0f), half, BlockColor.AMBER)
                    drawJewelBlock(Offset(0f, half), half, BlockColor.EMERALD)
                    drawJewelBlock(Offset(half, half), half, BlockColor.ROSE)
                }

                Spacer(modifier = Modifier.width(12.dp))

                Text(
                    text = "Loading",
                    color = Color(0xFFE0F2FE),
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp
                )
            }
        }
    }
}

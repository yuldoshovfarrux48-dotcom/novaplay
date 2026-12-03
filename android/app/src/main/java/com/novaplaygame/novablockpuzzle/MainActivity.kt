package com.novaplaygame.novablockpuzzle

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.novaplaygame.novablockpuzzle.ads.AdsController
import com.novaplaygame.novablockpuzzle.config.AppConstants
import com.novaplaygame.novablockpuzzle.ui.GameViewModel
import com.novaplaygame.novablockpuzzle.ui.components.GameScreen
import com.novaplaygame.novablockpuzzle.ui.components.SettingsDialog
import com.novaplaygame.novablockpuzzle.ui.components.SplashScreen

class MainActivity : ComponentActivity() {

    private val viewModel: GameViewModel by viewModels()
    private lateinit var adsController: AdsController

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        adsController = AdsController(applicationContext)
        adsController.initializeWithConsent(this)

        setContent {
            val showSplash by viewModel.showSplash.collectAsState()
            val uiState by viewModel.uiState.collectAsState()
            val showSettings by viewModel.showSettings.collectAsState()
            val lifecycleOwner = LocalLifecycleOwner.current

            DisposableEffect(lifecycleOwner) {
                val observer = LifecycleEventObserver { _, event ->
                    when (event) {
                        Lifecycle.Event.ON_RESUME -> {
                            viewModel.soundEngine.onAppForegrounded()
                        }
                        Lifecycle.Event.ON_PAUSE,
                        Lifecycle.Event.ON_STOP -> {
                            viewModel.persistCurrentRun()
                            viewModel.soundEngine.onAppBackgrounded()
                        }
                        else -> Unit
                    }
                }
                lifecycleOwner.lifecycle.addObserver(observer)
                onDispose {
                    lifecycleOwner.lifecycle.removeObserver(observer)
                }
            }

            if (showSplash) {
                SplashScreen()
            } else {
                GameScreen(
                    uiState = uiState,
                    adsController = adsController,
                    onPlacePiece = { trayIdx, anchor ->
                        viewModel.placePiece(
                            trayIndex = trayIdx,
                            anchor = anchor,
                            onRequestInterstitialAfterGameOver = {
                                adsController.showInterstitialIfReady(
                                    activity = this@MainActivity,
                                    onWillShow = { viewModel.soundEngine.setAdPlaying(true) },
                                    onFinished = { viewModel.soundEngine.setAdPlaying(false) }
                                )
                            }
                        )
                    },
                    onOpenSettings = { viewModel.openSettings() },
                    onReplay = { viewModel.restartGame() }
                )

                if (showSettings) {
                    SettingsDialog(
                        settings = uiState.settings,
                        onToggleSound = { viewModel.toggleSound() },
                        onToggleMusic = { viewModel.toggleMusic() },
                        onToggleVibration = { viewModel.toggleVibration() },
                        onVibrationIntensityChange = { viewModel.setVibrationIntensity(it) },
                        onReplay = { viewModel.restartGame() },
                        onOpenPrivacyPolicy = {
                            val intent = Intent(
                                Intent.ACTION_VIEW,
                                Uri.parse(AppConstants.PRIVACY_POLICY_URL)
                            )
                            runCatching { startActivity(intent) }
                        },
                        onDismiss = { viewModel.closeSettings() }
                    )
                }
            }
        }
    }
}

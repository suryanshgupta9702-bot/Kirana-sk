package com.example

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.view.ViewGroup
import android.webkit.MimeTypeMap
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.example.ui.theme.MyApplicationTheme
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import kotlin.math.max

class MainActivity : ComponentActivity() {

    private var pendingExportContent: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MyApplicationTheme {
                KiranaPosRoot(
                    getPendingExport = { pendingExportContent },
                    setPendingExport = { pendingExportContent = it }
                )
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun KiranaPosRoot(
    getPendingExport: () -> String?,
    setPendingExport: (String?) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var showScanner by remember { mutableStateOf(false) }
    var scannerPurpose by remember { mutableStateOf("billing") }

    val cameraPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            showScanner = true
        } else {
            Toast.makeText(context, "Camera permission is needed to scan barcodes.", Toast.LENGTH_SHORT).show()
        }
    }

    val bluetoothPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { perms ->
        val granted = perms.values.all { it }
        if (granted) {
            webViewRef?.evaluateJavascript("window.KiranaApp && window.KiranaApp.refreshBluetoothPrinters()", null)
        } else {
            Toast.makeText(context, "Bluetooth permission is required for 80mm BT thermal printers.", Toast.LENGTH_SHORT).show()
        }
    }

    val saveJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri: Uri? ->
        val content = getPendingExport()
        setPendingExport(null)
        if (uri != null && content != null) {
            try {
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(content.toByteArray(Charsets.UTF_8))
                }
                Toast.makeText(context, "Backup exported successfully!", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(context, "Export failed: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    val saveCsvLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("text/csv")
    ) { uri: Uri? ->
        val content = getPendingExport()
        setPendingExport(null)
        if (uri != null && content != null) {
            try {
                context.contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(content.toByteArray(Charsets.UTF_8))
                }
                Toast.makeText(context, "CSV report exported!", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(context, "CSV export failed: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    val openJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            try {
                val text = context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                if (!text.isNullOrBlank()) {
                    val quoted = JSONObject.quote(text)
                    webViewRef?.evaluateJavascript(
                        "window.KiranaApp && window.KiranaApp.onNativeBackupImported($quoted)",
                        null
                    )
                }
            } catch (e: Exception) {
                Toast.makeText(context, "Failed to read backup: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        if (uri != null) {
            val dataUrl = encodeResizedImageDataUrl(context, uri)
            if (dataUrl != null) {
                val quoted = JSONObject.quote(dataUrl)
                webViewRef?.evaluateJavascript(
                    "window.KiranaApp && window.KiranaApp.onNativeImagePicked($quoted)",
                    null
                )
            } else {
                Toast.makeText(context, "Could not load selected image.", Toast.LENGTH_SHORT).show()
            }
        }
    }

    // Proper Android Back-Button handling delegated to WebView POS state
    BackHandler {
        if (showScanner) {
            showScanner = false
            return@BackHandler
        }
        val wv = webViewRef
        if (wv != null) {
            wv.evaluateJavascript("window.KiranaApp ? window.KiranaApp.handleAndroidBack() : 'exit'") { result ->
                val clean = result?.trim('"')
                if (clean == "exit") {
                    (context as? ComponentActivity)?.finish()
                }
            }
        } else {
            (context as? ComponentActivity)?.finish()
        }
    }

    Scaffold(
        modifier = Modifier.fillMaxSize(),
        contentWindowInsets = WindowInsets.safeDrawing
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        layoutParams = ViewGroup.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.databaseEnabled = true
                        settings.allowFileAccess = false
                        settings.allowContentAccess = true
                        settings.useWideViewPort = true
                        settings.loadWithOverviewMode = true
                        settings.cacheMode = WebSettings.LOAD_DEFAULT
                        settings.mediaPlaybackRequiresUserGesture = false
                        isFocusable = true
                        isFocusableInTouchMode = true
                        requestFocus()

                        val bridge = AndroidPosBridge(
                            context = ctx,
                            scope = scope,
                            onOpenScanner = { purpose ->
                                scannerPurpose = purpose
                                val camGranted = ContextCompat.checkSelfPermission(
                                    ctx,
                                    Manifest.permission.CAMERA
                                ) == PackageManager.PERMISSION_GRANTED
                                if (camGranted) {
                                    showScanner = true
                                } else {
                                    cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                                }
                            },
                            onRequestBluetoothPermission = {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                                    bluetoothPermissionLauncher.launch(
                                        arrayOf(
                                            Manifest.permission.BLUETOOTH_CONNECT,
                                            Manifest.permission.BLUETOOTH_SCAN
                                        )
                                    )
                                }
                            },
                            onPrintHtml80mm = { html, jobName ->
                                ThermalPrinterHelper.printHtml80mm(ctx, html, jobName)
                            },
                            onSaveJsonBackup = { filename, content ->
                                setPendingExport(content)
                                saveJsonLauncher.launch(filename)
                            },
                            onOpenJsonBackup = {
                                openJsonLauncher.launch(arrayOf("application/json", "*/*"))
                            },
                            onSaveCsv = { filename, content ->
                                setPendingExport(content)
                                saveCsvLauncher.launch(filename)
                            },
                            onPickImage = {
                                photoPickerLauncher.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                )
                            }
                        )
                        addJavascriptInterface(bridge, "AndroidPOS")

                        webViewClient = object : WebViewClient() {
                            override fun shouldInterceptRequest(
                                view: WebView?,
                                request: WebResourceRequest?
                            ): WebResourceResponse? {
                                val url = request?.url ?: return null
                                if (url.host == "appassets.androidplatform.net") {
                                    val rawPath = (url.path ?: "").removePrefix("/").removePrefix("assets/")
                                    val assetPath = if (rawPath.isBlank()) "index.html" else rawPath
                                    return try {
                                        val stream = ctx.assets.open(assetPath)
                                        val mime = guessMimeType(assetPath)
                                        WebResourceResponse(mime, "UTF-8", stream)
                                    } catch (_: Exception) {
                                        null
                                    }
                                }
                                return super.shouldInterceptRequest(view, request)
                            }
                        }

                        loadUrl("https://appassets.androidplatform.net/assets/index.html")
                        webViewRef = this
                    }
                }
            )

            if (showScanner) {
                BarcodeScannerDialog(
                    onBarcodeDetected = { code ->
                        showScanner = false
                        val qCode = JSONObject.quote(code)
                        val qPurpose = JSONObject.quote(scannerPurpose)
                        webViewRef?.evaluateJavascript(
                            "window.KiranaScanner && (window.KiranaScanner.onBarcodeDetected ? window.KiranaScanner.onBarcodeDetected($qCode, $qPurpose, 'camera') : window.KiranaScanner.onNativeBarcodeScanned($qCode, $qPurpose))",
                            null
                        )
                    },
                    onDismiss = { showScanner = false }
                )
            }
        }
    }
}

private fun guessMimeType(path: String): String {
    return when {
        path.endsWith(".html") -> "text/html"
        path.endsWith(".css") -> "text/css"
        path.endsWith(".js") -> "application/javascript"
        path.endsWith(".json") -> "application/json"
        path.endsWith(".svg") -> "image/svg+xml"
        path.endsWith(".png") -> "image/png"
        path.endsWith(".jpg") || path.endsWith(".jpeg") -> "image/jpeg"
        else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(
            path.substringAfterLast('.', "")
        ) ?: "application/octet-stream"
    }
}

private fun encodeResizedImageDataUrl(context: android.content.Context, uri: Uri): String? {
    return try {
        val original = context.contentResolver.openInputStream(uri)?.use {
            BitmapFactory.decodeStream(it)
        } ?: return null
        val maxDim = 280
        val scale = maxDim.toFloat() / max(original.width, original.height).toFloat()
        val resized = if (scale < 1f) {
            Bitmap.createScaledBitmap(
                original,
                (original.width * scale).toInt().coerceAtLeast(1),
                (original.height * scale).toInt().coerceAtLeast(1),
                true
            )
        } else {
            original
        }
        val out = ByteArrayOutputStream()
        resized.compress(Bitmap.CompressFormat.JPEG, 78, out)
        val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        "data:image/jpeg;base64,$b64"
    } catch (_: Exception) {
        null
    }
}

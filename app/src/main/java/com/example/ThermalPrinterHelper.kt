package com.example

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.print.PrintAttributes
import android.print.PrintManager
import android.util.Base64
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

object ThermalPrinterHelper {

    private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

    fun hasBluetoothConnectPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.BLUETOOTH_CONNECT
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    @SuppressLint("MissingPermission")
    fun getPairedPrintersJson(context: Context): String {
        val arr = JSONArray()
        if (!hasBluetoothConnectPermission(context)) {
            return arr.toString()
        }
        val btManager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val adapter: BluetoothAdapter? = btManager?.adapter
        val bonded = adapter?.bondedDevices ?: emptySet()
        for (device in bonded) {
            val obj = JSONObject()
            obj.put("name", device.name ?: "Bluetooth Printer")
            obj.put("address", device.address ?: "")
            arr.put(obj)
        }
        return arr.toString()
    }

    @SuppressLint("MissingPermission")
    fun printEscPos(context: Context, base64Bytes: String, btAddress: String): Result<Unit> {
        if (!hasBluetoothConnectPermission(context)) {
            return Result.failure(IllegalStateException("Bluetooth permission not granted."))
        }
        if (btAddress.isBlank()) {
            return Result.failure(IllegalArgumentException("No Bluetooth printer selected in Settings."))
        }
        val btManager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val adapter = btManager?.adapter
            ?: return Result.failure(IllegalStateException("Bluetooth adapter unavailable."))
        if (!adapter.isEnabled) {
            return Result.failure(IllegalStateException("Please turn on Bluetooth to print."))
        }
        val device = adapter.getRemoteDevice(btAddress)
        val rawBytes = Base64.decode(base64Bytes, Base64.DEFAULT)

        return try {
            adapter.cancelDiscovery()
            device.createRfcommSocketToServiceRecord(SPP_UUID).use { socket ->
                socket.connect()
                socket.outputStream.use { out ->
                    out.write(rawBytes)
                    out.flush()
                }
            }
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    fun printHtml80mm(context: Context, fullHtml: String, jobName: String) {
        val printWebView = WebView(context)
        printWebView.settings.javaScriptEnabled = false
        printWebView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
                val adapter = printWebView.createPrintDocumentAdapter(jobName)
                // Strictly 80mm thermal paper size (80mm = 3150 mils width)
                val thermalMedia = PrintAttributes.MediaSize(
                    "THERMAL_80MM",
                    "80mm Thermal Roll",
                    3150,
                    11811
                )
                val attrs = PrintAttributes.Builder()
                    .setMediaSize(thermalMedia)
                    .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                    .build()
                printManager.print("Kirana80mm_$jobName", adapter, attrs)
            }
        }
        printWebView.loadDataWithBaseURL(null, fullHtml, "text/html", "UTF-8", null)
    }
}

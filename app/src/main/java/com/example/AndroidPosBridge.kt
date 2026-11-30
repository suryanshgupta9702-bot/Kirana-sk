package com.example

import android.content.Context
import android.webkit.JavascriptInterface
import android.widget.Toast
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONObject

class AndroidPosBridge(
    private val context: Context,
    private val scope: CoroutineScope,
    private val onOpenScanner: (purpose: String) -> Unit,
    private val onRequestBluetoothPermission: () -> Unit,
    private val onPrintHtml80mm: (html: String, jobName: String) -> Unit,
    private val onSaveJsonBackup: (filename: String, content: String) -> Unit,
    private val onOpenJsonBackup: () -> Unit,
    private val onSaveCsv: (filename: String, content: String) -> Unit,
    private val onPickImage: () -> Unit
) {

    @JavascriptInterface
    fun openBarcodeScanner(purpose: String?) {
        scope.launch(Dispatchers.Main) {
            onOpenScanner(purpose ?: "billing")
        }
    }

    @JavascriptInterface
    fun getPairedBluetoothPrinters(): String {
        if (!ThermalPrinterHelper.hasBluetoothConnectPermission(context)) {
            scope.launch(Dispatchers.Main) {
                onRequestBluetoothPermission()
            }
            return "[]"
        }
        return ThermalPrinterHelper.getPairedPrintersJson(context)
    }

    @JavascriptInterface
    fun printThermalEscPos(base64Bytes: String, btAddress: String): String {
        if (!ThermalPrinterHelper.hasBluetoothConnectPermission(context)) {
            scope.launch(Dispatchers.Main) {
                onRequestBluetoothPermission()
            }
            return JSONObject().put("ok", false).put("error", "Grant Bluetooth permission and try again.").toString()
        }
        val res = ThermalPrinterHelper.printEscPos(context, base64Bytes, btAddress)
        return if (res.isSuccess) {
            JSONObject().put("ok", true).toString()
        } else {
            JSONObject().put("ok", false).put("error", res.exceptionOrNull()?.message ?: "Bluetooth print error").toString()
        }
    }

    @JavascriptInterface
    fun printHtml80mm(html: String, jobName: String) {
        scope.launch(Dispatchers.Main) {
            onPrintHtml80mm(html, jobName)
        }
    }

    @JavascriptInterface
    fun saveJsonBackup(filename: String, jsonContent: String) {
        scope.launch(Dispatchers.Main) {
            onSaveJsonBackup(filename, jsonContent)
        }
    }

    @JavascriptInterface
    fun openJsonBackup() {
        scope.launch(Dispatchers.Main) {
            onOpenJsonBackup()
        }
    }

    @JavascriptInterface
    fun saveCsvFile(filename: String, csvContent: String) {
        scope.launch(Dispatchers.Main) {
            onSaveCsv(filename, csvContent)
        }
    }

    @JavascriptInterface
    fun pickImage() {
        scope.launch(Dispatchers.Main) {
            onPickImage()
        }
    }

    @JavascriptInterface
    fun showNativeToast(message: String) {
        scope.launch(Dispatchers.Main) {
            Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
        }
    }
}

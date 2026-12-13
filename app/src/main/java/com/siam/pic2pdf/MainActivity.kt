package com.siam.pic2pdf

import android.app.Activity
import android.os.Bundle
import android.webkit.*
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.pdf.PdfDocument
import android.provider.MediaStore
import android.content.ContentValues
import android.database.Cursor
import android.util.Base64
import android.widget.Toast
import android.net.Uri
import org.json.JSONArray
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var chooser: ValueCallback<Array<Uri>>? = null
    private var pendingCamera: ValueCallback<Array<Uri>>? = null

    @Suppress("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowFileAccess = true
        web.addJavascriptInterface(Bridge(), "NativeApp")
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView?, callback: ValueCallback<Array<Uri>>?, params: FileChooserParams?): Boolean {
                chooser?.onReceiveValue(null); chooser = callback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE); type = "image/*"
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                }
                startActivityForResult(intent, 77); return true
            }
        }
        web.loadUrl("file:///android_asset/index.html")
        setContentView(web)
    }

    @Deprecated("Legacy API for broad Android compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 77) {
            val list = mutableListOf<Uri>()
            if (resultCode == RESULT_OK && data != null) {
                data.clipData?.let { c -> for (i in 0 until c.itemCount) list.add(c.getItemAt(i).uri) }
                    ?: data.data?.let { list.add(it) }
            }
            chooser?.onReceiveValue(if (list.isEmpty()) null else list.toTypedArray()); chooser = null
        }
    }

    inner class Bridge {
        @JavascriptInterface fun createPdf(json: String, name: String, quality: Int, landscape: Boolean) {
            runOnUiThread {
                try {
                    val arr = JSONArray(json); val pdf = PdfDocument()
                    val pageW = if (landscape) 842 else 595
                    val pageH = if (landscape) 595 else 842
                    for (i in 0 until arr.length()) {
                        val raw = arr.getString(i).substringAfter(",")
                        val bytes = Base64.decode(raw, Base64.DEFAULT)
                        val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: throw Exception("Image decode failed")
                        val info = PdfDocument.PageInfo.Builder(pageW, pageH, i + 1).create()
                        val page = pdf.startPage(info); page.canvas.drawColor(android.graphics.Color.WHITE)
                        val box = RectF(20f, 20f, pageW-20f, pageH-20f)
                        val scale = minOf(box.width()/bitmap.width, box.height()/bitmap.height)
                        val w=bitmap.width*scale; val h=bitmap.height*scale
                        val dst=RectF((pageW-w)/2,(pageH-h)/2,(pageW+w)/2,(pageH+h)/2)
                        page.canvas.drawBitmap(bitmap,null,dst,Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
                        pdf.finishPage(page); bitmap.recycle()
                    }
                    val safe=name.replace(Regex("[^A-Za-z0-9_-]"),"_").ifBlank{"Document"}.take(60)
                    val stamp=SimpleDateFormat("yyyyMMdd_HHmmss",Locale.US).format(Date())
                    val filename="${safe}_$stamp.pdf"
                    val values=ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME,filename)
                        put(MediaStore.Downloads.MIME_TYPE,"application/pdf")
                        put(MediaStore.Downloads.IS_PENDING,1)
                    }
                    val uri=contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values) ?: throw Exception("Cannot create file")
                    contentResolver.openOutputStream(uri)?.use{pdf.writeTo(it)} ?: throw Exception("Cannot write PDF")
                    values.clear(); values.put(MediaStore.Downloads.IS_PENDING,0)
                    contentResolver.update(uri,values,null,null); pdf.close()
                    web.evaluateJavascript("pdfDone('${filename}',${arr.length()})",null)
                } catch(e:Exception) {
                    web.evaluateJavascript("pdfFailed('${(e.message?: "Error").replace("'","")}')",null)
                }
            }
        }

        @JavascriptInterface fun createMixedPdf(json: String, name: String) {
            runOnUiThread {
                try {
                    val arr = JSONArray(json)
                    val pdf = PdfDocument()
                    val pageW = 595; val pageH = 842
                    val margin = 42f; val maxW = pageW - margin * 2
                    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.BLACK; textSize = 12f }
                    var pageNumber = 0
                    var page: PdfDocument.Page? = null
                    var y = 0f
                    var pageHasContent = false
                    fun newPage() {
                        page?.let { pdf.finishPage(it) }
                        pageNumber++
                        val info = PdfDocument.PageInfo.Builder(pageW, pageH, pageNumber).create()
                        page = pdf.startPage(info)
                        page!!.canvas.drawColor(android.graphics.Color.WHITE)
                        y = margin
                        pageHasContent = false
                    }
                    fun ensureSpace(height: Float) { if (page == null || y + height > pageH - margin) newPage() }
                    newPage()
                    for (i in 0 until arr.length()) {
                        val block = arr.getJSONObject(i)
                        when (block.optString("type")) {
                            "pageStart" -> { if (pageHasContent) newPage() }
                            "break" -> { if (pageHasContent) newPage() }
                            "breakline" -> { y += 9f; ensureSpace(8f) }
                            "image" -> {
                                val raw = block.optString("data")
                                if (raw.startsWith("data:")) {
                                    val bytes = Base64.decode(raw.substringAfter(","), Base64.DEFAULT)
                                    val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                                    if (bitmap != null) {
                                        val scale = minOf(maxW / bitmap.width, 300f / bitmap.height, 1f)
                                        val w = bitmap.width * scale; val h = bitmap.height * scale
                                        ensureSpace(h + 16f)
                                        val dst = RectF((pageW-w)/2f, y, (pageW+w)/2f, y+h)
                                        page!!.canvas.drawBitmap(bitmap, null, dst, Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG))
                                        y += h + 14f; pageHasContent = true; bitmap.recycle()
                                    }
                                }
                            }
                            "text" -> {
                                val text = block.optString("text").replace("\n", " ")
                                val tag = block.optString("tag")
                                paint.textSize = block.optDouble("size", when(tag) { "h1" -> 22.0; "h2" -> 18.0; "h3" -> 15.0; else -> 12.0 }).toFloat().coerceIn(6f, 40f)
                                val words = text.split(Regex("\\s+")); var line = ""
                                val lineHeight = paint.textSize * 1.55f
                                for (word in words) {
                                    val test = if (line.isEmpty()) word else "$line $word"
                                    if (paint.measureText(test) > maxW && line.isNotEmpty()) {
                                        ensureSpace(lineHeight); page!!.canvas.drawText(line, margin, y, paint); y += lineHeight; pageHasContent = true; line = word
                                    } else line = test
                                }
                                if (line.isNotEmpty()) { ensureSpace(lineHeight); page!!.canvas.drawText(line, margin, y, paint); y += lineHeight; pageHasContent = true }
                                y += 4f
                            }
                        }
                    }
                    page?.let { pdf.finishPage(it) }
                    val safe = name.replace(Regex("[^A-Za-z0-9_-]"), "_").ifBlank { "Document" }.take(60)
                    val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
                    val filename = "${safe}_${stamp}.pdf"
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, filename)
                        put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: throw Exception("Cannot create file")
                    contentResolver.openOutputStream(uri)?.use { pdf.writeTo(it) } ?: throw Exception("Cannot write PDF")
                    values.clear(); values.put(MediaStore.Downloads.IS_PENDING, 0)
                    contentResolver.update(uri, values, null, null)
                    pdf.close()
                    web.evaluateJavascript("pdfDone('${filename}',${pageNumber})", null)
                } catch (e: Exception) {
                    web.evaluateJavascript("pdfFailed('${(e.message ?: "Error").replace("'", "") }')", null)
                }
            }
        }

        @JavascriptInterface fun openPdf(filename: String) {
            runOnUiThread {
                try {
                    val uri = findPdfUri(filename) ?: throw Exception("PDF not found in Downloads")
                    val intent = Intent(Intent.ACTION_VIEW).apply {
                        setDataAndType(uri, "application/pdf")
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(intent, "Open PDF"))
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, e.message ?: "Cannot open PDF", Toast.LENGTH_LONG).show()
                }
            }
        }

        @JavascriptInterface fun sharePdf(filename: String) {
            runOnUiThread {
                try {
                    val uri = findPdfUri(filename) ?: throw Exception("PDF not found in Downloads")
                    val intent = Intent(Intent.ACTION_SEND).apply {
                        type = "application/pdf"
                        putExtra(Intent.EXTRA_STREAM, uri)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(intent, "Share PDF"))
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, e.message ?: "Cannot share PDF", Toast.LENGTH_LONG).show()
                }
            }
        }

        private fun findPdfUri(filename: String): Uri? {
            val projection = arrayOf(MediaStore.Downloads._ID)
            val selection = "${MediaStore.Downloads.DISPLAY_NAME} = ?"
            contentResolver.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, projection, selection, arrayOf(filename), null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val id = cursor.getLong(cursor.getColumnIndexOrThrow(MediaStore.Downloads._ID))
                    return Uri.withAppendedPath(MediaStore.Downloads.EXTERNAL_CONTENT_URI, id.toString())
                }
            }
            return null
        }

        @JavascriptInterface fun toast(message:String) { runOnUiThread { Toast.makeText(this@MainActivity,message,Toast.LENGTH_SHORT).show() } }
    }

    override fun onBackPressed() {
        if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed()
    }
}

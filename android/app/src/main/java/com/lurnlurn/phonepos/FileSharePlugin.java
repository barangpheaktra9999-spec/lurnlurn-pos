package com.lurnlurn.phonepos;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Save / share files from the app (the WebView cannot do this itself).
 *  - save():  { data(base64), name, mime } -> saves into Downloads (image or pdf)   [Android 10+]
 *  - share(): { data(base64), name, mime } -> opens the Android share sheet
 *  - pdf():   { data(base64 PNG), name, mode: 'save' | 'share' } -> wraps the picture in a one-page PDF
 */
@CapacitorPlugin(name = "FileShare")
public class FileSharePlugin extends Plugin {

    private byte[] bytes(PluginCall call) {
        String d = call.getString("data", "");
        return Base64.decode(d, Base64.DEFAULT);
    }

    // a safe file name: letters, digits, dot, dash, underscore only
    private String safeName(PluginCall call, String fallback) {
        String n = call.getString("name", fallback);
        n = n.replaceAll("[^A-Za-z0-9._-]", "_");
        return n.isEmpty() ? fallback : n;
    }

    /** Saves bytes in the public Downloads folder. Returns the content uri. */
    private Uri saveToDownloads(byte[] data, String name, String mime) throws Exception {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw new Exception("unsupported");
        ContentResolver cr = getContext().getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/LurnLurn POS");
        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new Exception("save failed");
        try (OutputStream out = cr.openOutputStream(uri)) {
            if (out == null) throw new Exception("save failed");
            out.write(data);
        }
        return uri;
    }

    private void openShareSheet(byte[] data, String name, String mime, String title) throws Exception {
        Context ctx = getContext();
        File dir = new File(ctx.getCacheDir(), "share");
        if (!dir.exists() && !dir.mkdirs()) throw new Exception("share failed");
        File f = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(f)) { out.write(data); }
        Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType(mime);
        send.putExtra(Intent.EXTRA_STREAM, uri);
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        Intent chooser = Intent.createChooser(send, title);
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(chooser);
    }

    /** One page PDF, as wide as the picture (scaled to 360 pt = about 5 inch). */
    private byte[] toPdf(byte[] png) throws Exception {
        Bitmap bmp = BitmapFactory.decodeByteArray(png, 0, png.length);
        if (bmp == null) throw new Exception("bad image");
        int pageW = 360;
        int pageH = Math.max(1, Math.round(bmp.getHeight() * (pageW / (float) bmp.getWidth())));
        PdfDocument doc = new PdfDocument();
        PdfDocument.Page page = doc.startPage(new PdfDocument.PageInfo.Builder(pageW, pageH, 1).create());
        Canvas c = page.getCanvas();
        c.drawColor(Color.WHITE);
        c.drawBitmap(Bitmap.createScaledBitmap(bmp, pageW, pageH, true), 0, 0, null);
        doc.finishPage(page);
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        doc.writeTo(out);
        doc.close();
        return out.toByteArray();
    }

    @PluginMethod
    public void save(PluginCall call) {
        try {
            String mime = call.getString("mime", "image/png");
            Uri uri = saveToDownloads(bytes(call), safeName(call, "file"), mime);
            JSObject r = new JSObject();
            r.put("uri", uri.toString());
            call.resolve(r);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void share(PluginCall call) {
        try {
            openShareSheet(bytes(call), safeName(call, "file"), call.getString("mime", "image/png"), call.getString("title", "Share"));
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void pdf(PluginCall call) {
        try {
            byte[] pdf = toPdf(bytes(call));
            String name = safeName(call, "receipt.pdf");
            if ("share".equals(call.getString("mode", "save"))) {
                openShareSheet(pdf, name, "application/pdf", call.getString("title", "Share"));
            } else {
                saveToDownloads(pdf, name, "application/pdf");
            }
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }
}

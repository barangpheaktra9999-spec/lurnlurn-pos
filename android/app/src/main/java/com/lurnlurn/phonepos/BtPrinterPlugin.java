package com.lurnlurn.phonepos;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.Context;
import android.os.Build;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.OutputStream;
import java.util.Set;
import java.util.UUID;

/**
 * Minimal Bluetooth (classic SPP) receipt printer plugin.
 *  - list():  paired Bluetooth devices  -> { devices: [{ name, address }] }
 *  - print(): { address, data(base64) } -> sends raw ESC/POS bytes
 * The printer must be paired first in Android's Bluetooth settings.
 */
@CapacitorPlugin(
    name = "BtPrinter",
    permissions = {
        @Permission(strings = { Manifest.permission.BLUETOOTH_CONNECT }, alias = "bluetooth")
    }
)
public class BtPrinterPlugin extends Plugin {
    // Standard "serial port" service id used by almost every mini printer.
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");

    private boolean needsPermission() {
        return Build.VERSION.SDK_INT >= 31 && getPermissionState("bluetooth") != PermissionState.GRANTED;
    }

    private BluetoothAdapter adapter() {
        BluetoothManager m = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        return m == null ? null : m.getAdapter();
    }

    @PluginMethod
    public void list(PluginCall call) {
        if (needsPermission()) {
            requestPermissionForAlias("bluetooth", call, "listPermsDone");
            return;
        }
        doList(call);
    }

    @PermissionCallback
    private void listPermsDone(PluginCall call) {
        if (needsPermission()) { call.reject("permission"); return; }
        doList(call);
    }

    @SuppressLint("MissingPermission")
    private void doList(PluginCall call) {
        BluetoothAdapter ad = adapter();
        if (ad == null) { call.reject("nobluetooth"); return; }
        if (!ad.isEnabled()) { call.reject("off"); return; }
        JSArray arr = new JSArray();
        Set<BluetoothDevice> bonded = ad.getBondedDevices();
        if (bonded != null) {
            for (BluetoothDevice d : bonded) {
                JSObject o = new JSObject();
                o.put("name", d.getName() == null ? d.getAddress() : d.getName());
                o.put("address", d.getAddress());
                arr.put(o);
            }
        }
        JSObject res = new JSObject();
        res.put("devices", arr);
        call.resolve(res);
    }

    @PluginMethod
    public void print(PluginCall call) {
        if (needsPermission()) {
            requestPermissionForAlias("bluetooth", call, "printPermsDone");
            return;
        }
        doPrint(call);
    }

    @PermissionCallback
    private void printPermsDone(PluginCall call) {
        if (needsPermission()) { call.reject("permission"); return; }
        doPrint(call);
    }

    @SuppressLint("MissingPermission")
    private void doPrint(final PluginCall call) {
        final String address = call.getString("address");
        final String b64 = call.getString("data");
        if (address == null || b64 == null) { call.reject("args"); return; }
        final BluetoothAdapter ad = adapter();
        if (ad == null) { call.reject("nobluetooth"); return; }
        if (!ad.isEnabled()) { call.reject("off"); return; }
        if (!BluetoothAdapter.checkBluetoothAddress(address)) { call.reject("args"); return; }

        // Bluetooth is slow: do it off the main thread.
        new Thread(() -> {
            BluetoothSocket socket = null;
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                BluetoothDevice dev = ad.getRemoteDevice(address);
                ad.cancelDiscovery();
                socket = dev.createRfcommSocketToServiceRecord(SPP);
                socket.connect();
                OutputStream out = socket.getOutputStream();
                // Small chunks + tiny pauses: cheap printers have tiny buffers.
                int chunk = 512;
                for (int i = 0; i < bytes.length; i += chunk) {
                    out.write(bytes, i, Math.min(chunk, bytes.length - i));
                    out.flush();
                    Thread.sleep(30);
                }
                Thread.sleep(600); // let the printer finish before we hang up
                call.resolve();
            } catch (Exception e) {
                call.reject("connect: " + e.getClass().getSimpleName());
            } finally {
                try { if (socket != null) socket.close(); } catch (Exception ignored) { }
            }
        }).start();
    }
}

package ru.calendar.personal;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;


import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 1;
    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;

    private void requestNotifPermIfNeeded(){
        try{
            if(Build.VERSION.SDK_INT>=33){
                // reflection чтобы компилилось на SDK 30
                String perm=(String)Class.forName("android.Manifest$permission").getField("POST_NOTIFICATIONS").get(null);
                java.lang.reflect.Method m=Activity.class.getMethod("requestPermissions", String[].class, int.class);
                m.invoke(this, new Object[]{ new String[]{ perm }, 1001 });
            }
        }catch(Throwable ignored){}
    }
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createChannel();
        requestNotifPermIfNeeded();
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        try { s.setAllowUniversalAccessFromFileURLs(true); } catch (Throwable ignored) {}
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView wv, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Выберите файл карт (.json)"), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) { filePathCallback = null; return false; }
            }
        });
        web.addJavascriptInterface(new SaveBridge(), "AndroidSave");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
    }

    private void createChannel(){
        try{
            if(Build.VERSION.SDK_INT>=26){
                NotificationChannel ch=new NotificationChannel("pc_nb","Напоминания", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Начало и конец окон");
                ((NotificationManager)getSystemService(Context.NOTIFICATION_SERVICE)).createNotificationChannel(ch);
            }
        }catch(Throwable ignored){}
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (filePathCallback != null) {
                Uri uri = (resultCode == RESULT_OK && data != null && data.getData() != null) ? data.getData() : null;
                filePathCallback.onReceiveValue(uri != null ? new Uri[]{uri} : null);
                filePathCallback = null;
            }
        } else super.onActivityResult(requestCode, resultCode, data);
    }
    @Override
    public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    private void toast(final String m){ runOnUiThread(() -> Toast.makeText(MainActivity.this, m, Toast.LENGTH_LONG).show()); }
    private String mimeFor(String name){ String n=name==null?"":name.toLowerCase(Locale.ROOT); if(n.endsWith(".json")) return "application/json"; if(n.endsWith(".html")||n.endsWith(".htm")) return "text/html"; if(n.endsWith(".txt")) return "text/plain"; return "text/html"; }
    private boolean saveBytesToDownloads(String name, byte[] bytes, String mime){
        try{
            String nm=(name==null||name.isEmpty())?"файл.pdf":name;
            if(Build.VERSION.SDK_INT>=29){
                ContentResolver cr=getContentResolver(); ContentValues cv=new ContentValues();
                cv.put(MediaStore.Downloads.DISPLAY_NAME,nm); cv.put(MediaStore.Downloads.MIME_TYPE,mime); cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri=cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,cv); if(uri==null) return false;
                OutputStream os=cr.openOutputStream(uri); if(os==null) return false; os.write(bytes); os.flush(); os.close(); return true;
            } else {
                File dir=Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS); if(!dir.exists()) dir.mkdirs();
                File f=new File(dir,nm); FileOutputStream fos=new FileOutputStream(f); fos.write(bytes); fos.flush(); fos.close(); return f.exists();
            }
        }catch(Exception e){ return false; }
    }
    private boolean saveToDownloads(String name, String content){ try{ return saveBytesToDownloads(name, content.getBytes("UTF-8"), mimeFor(name)); }catch(Exception e){ return false; } }

    public static class AlarmReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent){
            String text=intent.getStringExtra("text");
            String voice=intent.getStringExtra("voice");
            String label=intent.getStringExtra("label");
            if(text==null) text="пора поделать";
            if(voice==null) voice=text;
            // проверка mute
            try{
                // читаем из SharedPreferences WebView localStorage нет, читаем через файл настроек
                // просто проверяем флаг в SharedPreferences
                if(ctx.getSharedPreferences("pc", Context.MODE_PRIVATE).getBoolean("mute", false)) return;
            }catch(Throwable ignored){}
            // уведомление — совместимо с API 24+
            try{
                NotificationManager nm=(NotificationManager)ctx.getSystemService(Context.NOTIFICATION_SERVICE);
                android.app.Notification.Builder b;
                if(Build.VERSION.SDK_INT>=26){
                    b=new android.app.Notification.Builder(ctx,"pc_nb");
                } else {
                    b=new android.app.Notification.Builder(ctx);
                }
                b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                    .setContentTitle(label!=null?label:"Персональный календарь")
                    .setContentText(text)
                    .setAutoCancel(true);
                try{ b.setPriority(0); }catch(Throwable ignored){}
                // tap открывает приложение
                Intent launch=new Intent(ctx, MainActivity.class); launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent pi=PendingIntent.getActivity(ctx, (int)System.currentTimeMillis(), launch, PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                b.setContentIntent(pi);
                nm.notify((int)System.currentTimeMillis(), b.build());
            }catch(Throwable ignored){}
            // озвучка — мужской расслабленный (готовые файлы), фолбэк на TTS
            final String ttsText = voice;
            boolean played=false;
            try{
                String asset = "voice_start.mp3";
                if(ttsText!=null && ttsText.contains("время прошло")) asset="voice_end.mp3";
                else if(ttsText!=null && ttsText.contains("напоминаю")) asset="voice_remind.mp3";
                AssetFileDescriptor afd = ctx.getAssets().openFd(asset);
                MediaPlayer mp = new MediaPlayer();
                mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                afd.close();
                mp.setOnCompletionListener(m->{ try{ m.release(); }catch(Throwable ignored){} });
                mp.setOnPreparedListener(m-> m.start());
                mp.prepareAsync();
                played=true;
            }catch(Throwable ignored){}
            if(!played){
                try{
                    final String ttsText2=voice;
                    final TextToSpeech[] holder=new TextToSpeech[1];
                    holder[0]=new TextToSpeech(ctx.getApplicationContext(), status->{
                        if(status==TextToSpeech.SUCCESS){
                            try{
                                Locale ru=new Locale("ru","RU");
                                int res=holder[0].setLanguage(ru);
                                if(res==TextToSpeech.LANG_MISSING_DATA || res==TextToSpeech.LANG_NOT_SUPPORTED){
                                    holder[0].setLanguage(Locale.getDefault());
                                }
                                holder[0].setSpeechRate(0.9f);
                                holder[0].speak(ttsText2, TextToSpeech.QUEUE_FLUSH, null, "pc_nb");
                                new Handler(Looper.getMainLooper()).postDelayed(()->{
                                    try{ holder[0].stop(); holder[0].shutdown(); }catch(Throwable ignored){}
                                }, 5000);
                            }catch(Throwable ignored){}
                        }
                    });
                }catch(Throwable ignored){}
            }
        }
    }

    private class SaveBridge {
        @JavascriptInterface public void saveFile(String name, String content){ if(content==null) return; boolean ok=saveToDownloads(name, content); toast(ok?"✓ Сохранено в «Загрузки»: "+(name==null||name.isEmpty()?"файл":name):"Не удалось сохранить файл."); }
        @JavascriptInterface public void saveBase64(String name, String b64){ if(b64==null) return; try{ byte[] bytes=android.util.Base64.decode(b64, android.util.Base64.DEFAULT); boolean ok=saveBytesToDownloads(name, bytes, "application/pdf"); toast(ok?"✓ Сохранено в «Загрузки»: "+(name==null||name.isEmpty()?"файл":name):"Не удалось сохранить файл."); }catch(Exception e){ toast("Не удалось сохранить файл."); } }
        @JavascriptInterface public void scheduleNB(long startMs, long endMs, String label){
            try{
                AlarmManager am=(AlarmManager)getSystemService(Context.ALARM_SERVICE);
                // проверка exact alarm разрешения на 12+ — через reflection чтобы компилилось на 30
                try{
                    if(Build.VERSION.SDK_INT>=31){
                        Object can=(AlarmManager.class.getMethod("canScheduleExactAlarms").invoke(am));
                        if(can instanceof Boolean && !((Boolean)can)){
                            toast("Разреши точные будильники в настройках — пока поставлю неточно");
                            Intent i1=new Intent(MainActivity.this, AlarmReceiver.class); i1.putExtra("text","пора поделать"); i1.putExtra("voice","пора поделать"); i1.putExtra("label","Персональный календарь");
                            PendingIntent pi1=PendingIntent.getBroadcast(MainActivity.this, (int)(startMs%100000000), i1, PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                            am.set(AlarmManager.RTC_WAKEUP, startMs, pi1);
                            Intent i2=new Intent(MainActivity.this, AlarmReceiver.class); i2.putExtra("text","время прошло"); i2.putExtra("voice","время прошло"); i2.putExtra("label","Персональный календарь");
                            PendingIntent pi2=PendingIntent.getBroadcast(MainActivity.this, (int)(endMs%100000000)+1, i2, PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                            am.set(AlarmManager.RTC_WAKEUP, endMs, pi2);
                            return;
                        }
                    }
                }catch(Throwable ignored){}
                // start — только голос
                Intent i1=new Intent(MainActivity.this, AlarmReceiver.class); i1.putExtra("text","пора поделать"); i1.putExtra("voice","пора поделать"); i1.putExtra("label","Персональный календарь");
                PendingIntent pi1=PendingIntent.getBroadcast(MainActivity.this, (int)(startMs%100000000), i1, PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, startMs, pi1);
                // end — только голос
                Intent i2=new Intent(MainActivity.this, AlarmReceiver.class); i2.putExtra("text","время прошло"); i2.putExtra("voice","время прошло"); i2.putExtra("label","Персональный календарь");
                PendingIntent pi2=PendingIntent.getBroadcast(MainActivity.this, (int)(endMs%100000000)+1, i2, PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endMs, pi2);
            }catch(Exception e){ toast("Не удалось поставить напоминание: "+e.getMessage()); }
        }
        @JavascriptInterface public void scheduleNote(long whenMs, String text){
            try{
                AlarmManager am=(AlarmManager)getSystemService(Context.ALARM_SERVICE);
                Intent i=new Intent(MainActivity.this, AlarmReceiver.class); i.putExtra("text","напоминаю"); i.putExtra("voice","напоминаю"); i.putExtra("label", text!=null?text:"Заметка");
                PendingIntent pi=PendingIntent.getBroadcast(MainActivity.this, (int)(whenMs%100000000)+99, i, PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                try{ am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenMs, pi); }catch(Throwable e){ am.set(AlarmManager.RTC_WAKEUP, whenMs, pi); }
            }catch(Exception e){}
        }
        @JavascriptInterface public void setMute(boolean mute){
            try{ getSharedPreferences("pc", MODE_PRIVATE).edit().putBoolean("mute", mute).apply(); }catch(Throwable ignored){}
        }
        @JavascriptInterface public boolean isMute(){ try{ return getSharedPreferences("pc", MODE_PRIVATE).getBoolean("mute", false); }catch(Throwable ignored){ return false; } }
    }
}

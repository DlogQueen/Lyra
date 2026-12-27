package com.bytemedevstudio.lyra;
import android.app.*;
import android.os.*;
import android.content.*;
import android.webkit.*;
import android.net.Uri;
import java.io.*;
import java.util.Locale;

public class Main extends Activity {
 WebView web;
 ValueCallback<Uri[]> files;
 String encrypted;
 static final String HOME="https://appassets.androidplatform.net/index.html";
 protected void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
  web=new WebView(this);setContentView(web);
  web.setBackgroundColor(0xff090c19);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    if(r.isForMainFrame()&&HOME.equals(r.getUrl().toString()))try{
     return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));
    }catch(IOException ignored){}
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(files!=null)files.onReceiveValue(null);files=cb;
    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),2);
    return true;
   }
  });
  web.addJavascriptInterface(new Bridge(),"LyraPhone");
  web.loadUrl(HOME);
  Reminder.schedule(this);
 }
 void refresh(){web.evaluateJavascript("if(window.updateAlarm) updateAlarm()",null);}
 public class Bridge {
  @JavascriptInterface public String status(){
   int t=Reminder.time(Main.this);
   if(t<0)return "Daily reminder off";
   return Reminder.allowed(Main.this)?String.format(Locale.US,"Daily reminder around %02d:%02d",t/60,t%60):"Notifications blocked. Enable them in Android settings for Lyra.";
  }
  @JavascriptInterface public void set(int minute){
   if(minute< -1||minute>=1440)return;
   runOnUiThread(()->{
    Reminder.prefs(Main.this).edit().putInt("minute",minute).apply();
    Reminder.schedule(Main.this);
    if(minute>=0&&Build.VERSION.SDK_INT>=33&&!Reminder.allowed(Main.this))
     requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},3);
    refresh();
   });
  }
  @JavascriptInterface public void backup(String value){
   runOnUiThread(()->{
    encrypted=value;
    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
     .setType("application/json").putExtra(Intent.EXTRA_TITLE,"Lyra-"+System.currentTimeMillis()+".json"),1);
   });
  }
 }
 public void onRequestPermissionsResult(int id,String[] p,int[] r){super.onRequestPermissionsResult(id,p,r);refresh();}
 protected void onResume(){super.onResume();if(web!=null)refresh();}
 protected void onActivityResult(int id,int code,Intent data){
  super.onActivityResult(id,code,data);
  Uri uri=code==RESULT_OK&&data!=null?data.getData():null;
  if(id==2&&files!=null){files.onReceiveValue(uri==null?null:new Uri[]{uri});files=null;}
  if(id==1){
   String copy=encrypted;encrypted=null;
   if(uri==null||copy==null)return;
   new Thread(()->{
    try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
     out.write(copy.getBytes("UTF-8"));out.flush();
    }catch(Exception e){toast("Backup failed. Try another folder.");return;}
    toast("Encrypted backup saved");
   }).start();
  }
 }
 void toast(String t){runOnUiThread(()->android.widget.Toast.makeText(this,t,android.widget.Toast.LENGTH_LONG).show());}
 protected void onDestroy(){web.destroy();super.onDestroy();}
}

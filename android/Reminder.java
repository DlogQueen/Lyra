package com.bytemedevstudio.lyra;
import android.app.*;
import android.content.*;
import java.util.Calendar;

public class Reminder extends BroadcastReceiver {
 static final String CHANNEL="practice";
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("schedule",0);}
 static int time(Context c){return prefs(c).getInt("minute",-1);}
 static void schedule(Context c){
  PendingIntent alarm=PendingIntent.getBroadcast(c,1,new Intent(c,Reminder.class).setAction("practice"),PendingIntent.FLAG_IMMUTABLE);
  AlarmManager am=c.getSystemService(AlarmManager.class);
  am.cancel(alarm);
  int t=time(c);
  if(t<0)return;
  Calendar next=Calendar.getInstance();
  next.set(Calendar.HOUR_OF_DAY,t/60);next.set(Calendar.MINUTE,t%60);
  next.set(Calendar.SECOND,0);next.set(Calendar.MILLISECOND,0);
  if(next.getTimeInMillis()<=System.currentTimeMillis()) next.add(Calendar.DATE,1);
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),alarm);
 }
 static boolean allowed(Context c){
  NotificationManager n=c.getSystemService(NotificationManager.class);
  n.createNotificationChannel(new NotificationChannel(CHANNEL,"Daily practice",NotificationManager.IMPORTANCE_DEFAULT));
  return n.areNotificationsEnabled() && n.getNotificationChannel(CHANNEL).getImportance()!=0;
 }
 public void onReceive(Context c,Intent i){
  schedule(c);
  if(!"practice".equals(i.getAction())||time(c)<0||!allowed(c))return;
  PendingIntent open=PendingIntent.getActivity(c,0,new Intent(c,Main.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
  c.getSystemService(NotificationManager.class).notify(1,new Notification.Builder(c,CHANNEL)
   .setSmallIcon(R.drawable.lyra).setContentTitle("Lyra • Daily check-in")
   .setContentText("Try a sound round and back up your journal.").setAutoCancel(true).setContentIntent(open).build());
 }
}

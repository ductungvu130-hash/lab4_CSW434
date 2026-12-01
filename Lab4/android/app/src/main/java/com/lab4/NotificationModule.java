package com.lab4;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import com.facebook.react.bridge.ActivityEventListener;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.modules.core.DeviceEventManagerModule;

/** Native foreground notifications. Background notifications are handled by FCM. */
public class NotificationModule extends ReactContextBaseJavaModule implements ActivityEventListener {
  public static final String CHANNEL_ID = "notes";
  private static final String EXTRA_ID = "lab4.notification_id";
  private volatile int listenerCount = 0;

  public NotificationModule(ReactApplicationContext context) {
    super(context);
    context.addActivityEventListener(this);
  }

  @Override public String getName() { return "NotificationModule"; }

  public static void ensureChannel(Context context) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel channel = new NotificationChannel(
        CHANNEL_ID, "New notes", NotificationManager.IMPORTANCE_HIGH);
      channel.setDescription("Notifications when a new note is added to Firestore");
      context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }
  }

  @ReactMethod public void createChannel(Promise promise) {
    ensureChannel(getReactApplicationContext());
    promise.resolve(null);
  }

  @ReactMethod public void displayNotification(String title, String body, String messageId, Promise promise) {
    try {
      Context context = getReactApplicationContext();
      if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
          != PackageManager.PERMISSION_GRANTED) {
        promise.resolve(null);
        return;
      }
      ensureChannel(context);
      Intent intent = new Intent(context, MainActivity.class)
        .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
        .setAction("com.lab4.OPEN_NOTE." + messageId)
        .putExtra(EXTRA_ID, messageId);
      PendingIntent pendingIntent = PendingIntent.getActivity(context, messageId.hashCode(), intent,
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      Notification.Builder builder = Build.VERSION.SDK_INT >= 26
        ? new Notification.Builder(context, CHANNEL_ID) : new Notification.Builder(context);
      Notification notification = builder.setSmallIcon(R.drawable.ic_notification)
        .setColor(0xFF294E40).setContentTitle(title).setContentText(body)
        .setStyle(new Notification.BigTextStyle().bigText(body))
        .setContentIntent(pendingIntent).setAutoCancel(true)
        .setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL).build();
      context.getSystemService(NotificationManager.class).notify(messageId.hashCode(), notification);
      promise.resolve(null);
    } catch (Exception error) {
      promise.reject("notification-error", error);
    }
  }

  @ReactMethod public void getInitialNotification(Promise promise) {
    Activity activity = getCurrentActivity();
    Intent intent = activity == null ? null : activity.getIntent();
    String id = intent == null ? null : intent.getStringExtra(EXTRA_ID);
    if (intent != null) { intent.removeExtra(EXTRA_ID); }
    promise.resolve(id);
  }

  @ReactMethod public void addListener(String eventName) { listenerCount++; }
  @ReactMethod public void removeListeners(double count) {
    listenerCount = Math.max(0, listenerCount - (int) count);
  }

  @Override public void onNewIntent(Intent intent) {
    String id = intent.getStringExtra(EXTRA_ID);
    Activity activity = getCurrentActivity();
    if (activity != null) { activity.setIntent(intent); }
    if (id != null && listenerCount > 0) {
      getReactApplicationContext().getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
        .emit("notificationOpened", id);
      intent.removeExtra(EXTRA_ID);
    }
  }

  @Override public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {}

  @Override public void invalidate() {
    getReactApplicationContext().removeActivityEventListener(this);
    super.invalidate();
  }
}

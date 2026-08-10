# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Capacitor's native<->JS bridge calls plugin methods via reflection based on
# these annotations — without these rules R8 strips/renames them once
# minifyEnabled is on, breaking every plugin (push notifications, FCM,
# haptics, etc.) silently at runtime. Copied verbatim from
# node_modules/@capacitor/android/capacitor/proguard-rules.pro (the
# @capacitor/push-notifications and @capacitor-community/fcm packages ship no
# consumer-rules.pro of their own, so this general Plugin-subclass keep is
# what covers them too).
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * {
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.Permission <methods>;
    @com.getcapacitor.PluginMethod public <methods>;
}
-keep public class * extends com.getcapacitor.Plugin { *; }

# @capacitor-firebase/authentication's native Android code references every
# provider it supports (Facebook, GitHub, Microsoft...) unconditionally, even
# though we only use Google Sign-In — the Facebook SDK itself is never added
# as a dependency, so R8 can't resolve these classes and fails the build with
# "Missing classes detected" otherwise. -dontwarn (not -keep, since the
# classes truly don't exist) tells R8 these are optional call paths that will
# simply never execute at runtime. Copied from the exact rules R8 itself
# generated at android/app/build/outputs/mapping/release/missing_rules.txt.
-dontwarn com.facebook.CallbackManager$Factory
-dontwarn com.facebook.CallbackManager
-dontwarn com.facebook.FacebookCallback
-dontwarn com.facebook.login.LoginManager
-dontwarn com.facebook.login.widget.LoginButton

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

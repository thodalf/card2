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
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions
# The rules above only keep classes *annotated with* @CapacitorPlugin or
# *extending* Plugin — they never explicitly keep Bridge/PluginHandle/the
# annotation interfaces themselves. That gap is exactly what still crashed
# after adding -keepattributes: Bridge.getPermissionStates() does
# `plugin.getPluginHandle().getPluginAnnotation().permissions()`
# (Bridge.java:1214-1217, real Capacitor core source) — PluginHandle's own
# constructor guarantees pluginAnnotation is non-null or throws
# InvalidPluginException instead, so a plain NPE there past a successful
# build means some piece of that chain (Bridge, PluginHandle, or the
# CapacitorPlugin/Permission annotation types) got altered by R8 despite
# looking "kept" from outside. Rather than keep guessing which specific
# piece, keep the entire com.getcapacitor core package intact — it's small,
# the size cost is negligible next to eliminating this class of crash.
-keep class com.getcapacitor.** { *; }
-keepclassmembers class com.getcapacitor.** { *; }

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

# Google Sign-In only crashes in the minified release build, never in debug
# (minifyEnabled false there) — the classic signature of R8 stripping/renaming
# something these libraries need intact. GoogleAuthProviderHandler.java (this
# plugin's actual native source, node_modules/@capacitor-firebase/authentication/
# android/.../handlers/GoogleAuthProviderHandler.java) drives account selection
# through androidx.credentials' CredentialManager, then
# GoogleIdTokenCredential.createFrom() reads the result back out of a Bundle
# by field name/type — exactly the kind of access R8 can silently break
# without a build-time warning, unlike the Facebook case above where the
# classes are missing outright. Keep every class in these packages intact.
-keep class androidx.credentials.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }
-keep class com.google.android.gms.auth.api.identity.** { *; }
-keep class com.google.android.gms.auth.api.signin.** { *; }
-keep class com.google.firebase.auth.** { *; }

# MainActivity calls EdgeToEdge.enable(), which is what Play Console's
# "edge-to-edge may not display for all users" recommendation asks for. R8
# renamed that class (androidx.activity.EdgeToEdge -> androidx.activity.v in
# the 1.0.20 build) and the recommendation was still shown for that build.
# Keeping the class and its enable() methods under their real names leaves the
# call recognisable in the DEX. An attempt, not a documented fix: it costs one
# tiny class, drop it if the recommendation is unaffected.
-keep class androidx.activity.EdgeToEdge { *; }

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

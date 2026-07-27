# 保留 JS 桥接类
-keep class com.example.nutrition.JsBridge { *; }
-keepclassmembers class com.example.nutrition.JsBridge {
    @android.webkit.JavascriptInterface <methods>;
}

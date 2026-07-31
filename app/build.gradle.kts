plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.example.nutrition"
    compileSdk = 34

    defaultConfig {
        minSdk = 24
        targetSdk = 34
        versionCode = 5
        versionName = "5.0"
    }

    // 四项目产品风味
    flavorDimensions += "project"
    productFlavors {
        create("healthrecord") {
            dimension = "project"
            applicationId = "com.nutrition.healthrecord"
            versionName = "5.0-A"
            resValue("string", "app_name", "个人健康记录")
        }
        create("ailogger") {
            dimension = "project"
            applicationId = "com.nutrition.ailogger"
            versionName = "5.0-B"
            resValue("string", "app_name", "AI智能录入")
        }
        create("menuanalyzer") {
            dimension = "project"
            applicationId = "com.nutrition.menuanalyzer"
            versionName = "5.0-C"
            resValue("string", "app_name", "菜单营养分析")
        }
        create("nutritionisthub") {
            dimension = "project"
            applicationId = "com.nutrition.nutritionisthub"
            versionName = "5.0-D"
            resValue("string", "app_name", "营养师工作站")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    kotlinOptions { jvmTarget = "1.8" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("com.google.code.gson:gson:2.10.1")
}

// 根据产品风味选择不同前端目录
afterEvaluate {
    tasks.named("preBuild") {
        doFirst {
            val flavor = project.gradle.startParameter.taskRequests.toString()
            val srcDir = when {
                flavor.contains("Ailogger") -> file("../frontend-b")
                flavor.contains("Menuanalyzer") -> file("../frontend-c")
                flavor.contains("Nutritionisthub") -> file("../frontend-d")
                else -> file("../frontend-a")
            }
            copy {
                from(srcDir)
                into(file("src/main/assets/frontend"))
            }
        }
    }
}

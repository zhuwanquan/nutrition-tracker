package com.example.nutrition

import android.util.Log
import android.webkit.JavascriptInterface
import org.json.JSONObject

class JsBridge(private val dbHelper: DatabaseHelper) {

    companion object { private const val TAG = "JsBridge" }

    // ==================== 食物库 ====================

    @JavascriptInterface
    fun seedFoods(jsonData: String): String = try {
        if (dbHelper.isFoodsTableEmpty()) dbHelper.seedFoods(jsonData)
        success("seeded")
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun isFoodsEmpty(): String = try {
        success(mapOf("isEmpty" to dbHelper.isFoodsTableEmpty()))
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun searchFoods(keyword: String): String = try {
        dbHelper.searchFoods(keyword).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun getFoodsByCategory(category: String): String = try {
        dbHelper.getFoodsByCategory(category).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun getAllFoods(): String = try {
        dbHelper.getAllFoods().toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun addCustomFood(jsonData: String): String = try {
        dbHelper.addCustomFood(jsonData).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun updateFood(id: Long, jsonData: String): String = try {
        success(mapOf("success" to dbHelper.updateFood(id, jsonData)))
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun deleteFood(id: Long): String = try {
        success(mapOf("success" to dbHelper.deleteFood(id)))
    } catch (e: Exception) { error(e) }

    // ==================== 餐食记录 ====================

    @JavascriptInterface
    fun addMealRecord(jsonData: String): String = try {
        dbHelper.addMealRecord(jsonData).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun getMealsByDate(date: String): String = try {
        dbHelper.getMealsByDate(date).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun getDailyStats(date: String): String = try {
        dbHelper.getDailyStats(date).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun deleteMealRecord(id: Long): String = try {
        success(mapOf("success" to dbHelper.deleteMealRecord(id)))
    } catch (e: Exception) { error(e) }

    // ==================== 营养目标 ====================

    @JavascriptInterface
    fun getDailyGoal(date: String): String = try {
        dbHelper.getDailyGoal(date)?.toString() ?: "{}"
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun setDailyGoal(jsonData: String): String = try {
        success(mapOf("success" to dbHelper.setDailyGoal(jsonData)))
    } catch (e: Exception) { error(e) }

    // ==================== 营养目标 ====================

    @JavascriptInterface
    fun getProfile(): String = try {
        dbHelper.getProfile()?.toString() ?: "{}"
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun saveProfile(jsonData: String): String = try {
        success(mapOf("success" to dbHelper.saveProfile(jsonData)))
    } catch (e: Exception) { error(e) }

    // ==================== 对话历史 ====================

    @JavascriptInterface
    fun addChatMessage(role: String, content: String): String = try {
        dbHelper.addChatMessage(role, content).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun getChatHistory(): String = try {
        dbHelper.getChatHistory().toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun clearChatHistory(): String = try {
        success(mapOf("success" to dbHelper.clearChatHistory()))
    } catch (e: Exception) { error(e) }

    // ==================== 应用设置 ====================

    @JavascriptInterface
    fun getSetting(key: String): String = try {
        dbHelper.getSetting(key) ?: ""
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun setSetting(key: String, value: String): String = try {
        success(mapOf("success" to dbHelper.setSetting(key, value)))
    } catch (e: Exception) { error(e) }

    // ==================== 历史 ====================

    @JavascriptInterface
    fun getRecordedDates(): String = try {
        dbHelper.getRecordedDates().toString()
    } catch (e: Exception) { error(e) }

    // ==================== 复合菜品 ====================

    @JavascriptInterface
    fun saveRecipe(jsonData: String): String = try {
        dbHelper.saveRecipe(jsonData).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun getRecipe(compositeFoodId: Long): String = try {
        dbHelper.getRecipe(compositeFoodId).toString()
    } catch (e: Exception) { error(e) }

    // ==================== 份量估算 ====================

    @JavascriptInterface
    fun getPortionEstimates(): String = try {
        dbHelper.getPortionEstimates().toString()
    } catch (e: Exception) { error(e) }

    // ==================== 批量导入导出 ====================

    @JavascriptInterface
    fun bulkImportFoods(jsonData: String, overwrite: Boolean): String = try {
        dbHelper.bulkImportFoods(jsonData, overwrite).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun exportFoodsAsCSV(): String = try {
        dbHelper.exportFoodsAsCSV()
    } catch (e: Exception) { error(e) }

    // ==================== 备份恢复 ====================

    @JavascriptInterface
    fun exportFullBackup(): String = try {
        dbHelper.exportFullBackup()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun importFullBackup(jsonData: String): String = try {
        dbHelper.importFullBackup(jsonData).toString()
    } catch (e: Exception) { error(e) }

    @JavascriptInterface
    fun checkDataIntegrity(): String = try {
        dbHelper.checkDataIntegrity().toString()
    } catch (e: Exception) { error(e) }

    fun close() { dbHelper.close() }

    private fun success(data: Any): String = try {
        when (data) {
            is Map<*, *> -> JSONObject().apply { data.forEach { (k, v) -> put(k.toString(), v) } }.toString()
            is String -> JSONObject().put("success", true).put("message", data).toString()
            else -> JSONObject().put("success", true).put("data", data).toString()
        }
    } catch (e: Exception) { """{"success":true}""" }

    private fun error(e: Exception): String {
        Log.e(TAG, "Bridge error", e)
        return """{"error":true,"message":"${e.message?.replace("\"", "\\\"")}"}"""
    }
}

package com.example.nutrition

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import org.json.JSONArray
import org.json.JSONObject

class DatabaseHelper(context: Context) :
    SQLiteOpenHelper(context, DATABASE_NAME, null, DATABASE_VERSION) {

    companion object {
        private const val DATABASE_NAME = "nutrition.db"
        private const val DATABASE_VERSION = 4

        const val TABLE_FOODS = "foods"
        const val TABLE_MEAL_RECORDS = "meal_records"
        const val TABLE_DAILY_GOALS = "daily_goals"
        const val TABLE_USER_PROFILE = "user_profile"
        const val TABLE_CHAT_HISTORY = "chat_history"
        const val TABLE_APP_SETTINGS = "app_settings"
        const val TABLE_FOOD_RECIPES = "food_recipes"
        const val TABLE_PORTION_ESTIMATES = "portion_estimates"

        // v2 完整营养素字段
        private const val CREATE_FOODS = """
            CREATE TABLE $TABLE_FOODS (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                foodCode TEXT,
                name TEXT NOT NULL,
                category TEXT NOT NULL DEFAULT '其他',
                edible REAL NOT NULL DEFAULT 100,
                water REAL NOT NULL DEFAULT 0,
                energyKCal REAL NOT NULL DEFAULT 0,
                energyKJ REAL NOT NULL DEFAULT 0,
                protein REAL NOT NULL DEFAULT 0,
                fat REAL NOT NULL DEFAULT 0,
                CHO REAL NOT NULL DEFAULT 0,
                dietaryFiber REAL NOT NULL DEFAULT 0,
                cholesterol REAL NOT NULL DEFAULT 0,
                ash REAL NOT NULL DEFAULT 0,
                vitaminA REAL NOT NULL DEFAULT 0,
                carotene REAL NOT NULL DEFAULT 0,
                retinol REAL NOT NULL DEFAULT 0,
                thiamin REAL NOT NULL DEFAULT 0,
                riboflavin REAL NOT NULL DEFAULT 0,
                niacin REAL NOT NULL DEFAULT 0,
                vitaminC REAL NOT NULL DEFAULT 0,
                vitaminE REAL NOT NULL DEFAULT 0,
                calcium REAL NOT NULL DEFAULT 0,
                phosphorus REAL NOT NULL DEFAULT 0,
                potassium REAL NOT NULL DEFAULT 0,
                sodium REAL NOT NULL DEFAULT 0,
                magnesium REAL NOT NULL DEFAULT 0,
                iron REAL NOT NULL DEFAULT 0,
                zinc REAL NOT NULL DEFAULT 0,
                selenium REAL NOT NULL DEFAULT 0,
                copper REAL NOT NULL DEFAULT 0,
                manganese REAL NOT NULL DEFAULT 0,
                is_custom INTEGER NOT NULL DEFAULT 0,
                data_source TEXT NOT NULL DEFAULT 'CFCT',
                is_composite INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
            )
        """

        private const val CREATE_FOOD_RECIPES = """
            CREATE TABLE $TABLE_FOOD_RECIPES (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                composite_food_id INTEGER NOT NULL,
                ingredient_food_id INTEGER NOT NULL,
                ingredient_name TEXT NOT NULL,
                amount REAL NOT NULL DEFAULT 0,
                cooked_total_weight REAL,
                cooking_method TEXT DEFAULT '炒',
                FOREIGN KEY (composite_food_id) REFERENCES $TABLE_FOODS(id) ON DELETE CASCADE,
                FOREIGN KEY (ingredient_food_id) REFERENCES $TABLE_FOODS(id) ON DELETE CASCADE
            )
        """

        private const val CREATE_PORTION_ESTIMATES = """
            CREATE TABLE $TABLE_PORTION_ESTIMATES (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                description TEXT NOT NULL,
                grams REAL NOT NULL DEFAULT 0,
                category TEXT DEFAULT '通用'
            )
        """

        private const val PORTION_SEED_DATA = """
            INSERT INTO $TABLE_PORTION_ESTIMATES (description, grams, category) VALUES
            ('一碗米饭(熟)', 150, '主食'),
            ('一小碗粥', 250, '主食'),
            ('一个馒头(标准)', 100, '主食'),
            ('一片全麦面包', 40, '主食'),
            ('一盘炒青菜', 200, '蔬菜'),
            ('一小碟凉拌菜', 80, '蔬菜'),
            ('一汤勺食用油', 10, '油脂'),
            ('一茶匙盐', 5, '调味'),
            ('一茶匙白糖', 5, '调味'),
            ('一个鸡蛋(去壳)', 50, '蛋奶'),
            ('一杯牛奶', 250, '蛋奶'),
            ('一根香蕉(去皮)', 100, '水果'),
            ('一个苹果(中等)', 200, '水果'),
            ('一把花生(带壳)', 50, '坚果'),
            ('一份手掌大肉', 100, '肉类'),
            ('一筷子菜', 15, '通用'),
            ('少许/适量', 5, '通用'),
            ('一小把', 30, '通用'),
            ('一汤勺酱油', 15, '调味'),
            ('一火锅漏勺', 80, '通用')
        """

        private const val CREATE_MEAL_RECORDS = """
            CREATE TABLE $TABLE_MEAL_RECORDS (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                meal_type TEXT NOT NULL,
                food_id INTEGER,
                food_name TEXT NOT NULL,
                amount REAL NOT NULL DEFAULT 0,
                calories REAL NOT NULL DEFAULT 0,
                protein REAL NOT NULL DEFAULT 0,
                fat REAL NOT NULL DEFAULT 0,
                carbs REAL NOT NULL DEFAULT 0,
                dietaryFiber REAL NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
                FOREIGN KEY (food_id) REFERENCES $TABLE_FOODS(id) ON DELETE SET NULL
            )
        """

        private const val CREATE_DAILY_GOALS = """
            CREATE TABLE $TABLE_DAILY_GOALS (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL UNIQUE,
                calories REAL NOT NULL DEFAULT 2000,
                protein REAL NOT NULL DEFAULT 60,
                fat REAL NOT NULL DEFAULT 60,
                carbs REAL NOT NULL DEFAULT 250,
                dietaryFiber REAL NOT NULL DEFAULT 25,
                sodium REAL NOT NULL DEFAULT 2000
            )
        """

        private const val CREATE_INDEX_DATE =
            "CREATE INDEX idx_meal_date ON $TABLE_MEAL_RECORDS(date)"
        private const val CREATE_INDEX_FOOD_CATEGORY =
            "CREATE INDEX idx_food_category ON $TABLE_FOODS(category)"

        private const val CREATE_USER_PROFILE = """
            CREATE TABLE $TABLE_USER_PROFILE (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                age INTEGER NOT NULL DEFAULT 25,
                gender TEXT NOT NULL DEFAULT '男',
                height REAL NOT NULL DEFAULT 170,
                weight REAL NOT NULL DEFAULT 65,
                activity_level TEXT NOT NULL DEFAULT '久坐',
                goal TEXT NOT NULL DEFAULT '维持体重',
                allergies TEXT NOT NULL DEFAULT '',
                taboos TEXT NOT NULL DEFAULT '',
                updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
            )
        """

        private const val CREATE_CHAT_HISTORY = """
            CREATE TABLE $TABLE_CHAT_HISTORY (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
            )
        """

        private const val CREATE_APP_SETTINGS = """
            CREATE TABLE $TABLE_APP_SETTINGS (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
        """

        // v2 foods 表中所有营养字段名列表（不含 id, is_custom, created_at）
        val NUTRIENT_FIELDS = arrayOf(
            "foodCode", "name", "category", "edible", "water",
            "energyKCal", "energyKJ", "protein", "fat", "CHO",
            "dietaryFiber", "cholesterol", "ash",
            "vitaminA", "carotene", "retinol", "thiamin", "riboflavin",
            "niacin", "vitaminC", "vitaminE",
            "calcium", "phosphorus", "potassium", "sodium", "magnesium",
            "iron", "zinc", "selenium", "copper", "manganese"
        )
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(CREATE_FOODS)
        db.execSQL(CREATE_MEAL_RECORDS)
        db.execSQL(CREATE_DAILY_GOALS)
        db.execSQL(CREATE_USER_PROFILE)
        db.execSQL(CREATE_CHAT_HISTORY)
        db.execSQL(CREATE_APP_SETTINGS)
        db.execSQL(CREATE_FOOD_RECIPES)
        db.execSQL(CREATE_PORTION_ESTIMATES)
        db.execSQL(CREATE_INDEX_DATE)
        db.execSQL(CREATE_INDEX_FOOD_CATEGORY)
        // 种子份量数据
        db.execSQL(PORTION_SEED_DATA)
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        db.execSQL("DROP TABLE IF EXISTS $TABLE_MEAL_RECORDS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_FOODS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_DAILY_GOALS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_USER_PROFILE")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_CHAT_HISTORY")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_APP_SETTINGS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_FOOD_RECIPES")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_PORTION_ESTIMATES")
        onCreate(db)
    }

    // ==================== Food CRUD ====================

    fun seedFoods(jsonData: String) {
        val db = writableDatabase
        val gson = Gson()
        val type = object : TypeToken<List<Map<String, Any>>>() {}.type
        val foods: List<Map<String, Any>> = gson.fromJson(jsonData, type)

        db.beginTransaction()
        try {
            for (food in foods) {
                val cv = ContentValues()
                cv.put("is_custom", 0)
                for (field in NUTRIENT_FIELDS) {
                    val value = food[field]
                    when (value) {
                        is Number -> cv.put(field, value.toDouble())
                        is String -> cv.put(field, value)
                    }
                }
                db.insert(TABLE_FOODS, null, cv)
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun isFoodsTableEmpty(): Boolean {
        val db = readableDatabase
        val cursor = db.rawQuery("SELECT COUNT(*) FROM $TABLE_FOODS", null)
        cursor.use {
            it.moveToFirst()
            return it.getInt(0) == 0
        }
    }

    fun searchFoods(keyword: String): JSONArray {
        val db = readableDatabase
        val result = JSONArray()
        val cursor = db.rawQuery(
            "SELECT * FROM $TABLE_FOODS WHERE name LIKE ? ORDER BY is_custom, category, name LIMIT 50",
            arrayOf("%$keyword%")
        )
        cursor.use { while (it.moveToNext()) result.put(rowToJson(it)) }
        return result
    }

    fun getFoodsByCategory(category: String): JSONArray {
        val db = readableDatabase
        val result = JSONArray()
        val cursor = db.rawQuery(
            "SELECT * FROM $TABLE_FOODS WHERE category = ? ORDER BY name",
            arrayOf(category)
        )
        cursor.use { while (it.moveToNext()) result.put(rowToJson(it)) }
        return result
    }

    fun getAllFoods(): JSONArray {
        val db = readableDatabase
        val result = JSONArray()
        val cursor = db.rawQuery(
            "SELECT * FROM $TABLE_FOODS ORDER BY is_custom, category, name",
            null
        )
        cursor.use { while (it.moveToNext()) result.put(rowToJson(it)) }
        return result
    }

    fun addCustomFood(jsonData: String): JSONObject {
        val db = writableDatabase
        val obj = JSONObject(jsonData)
        val cv = ContentValues()
        cv.put("name", obj.optString("name", ""))
        cv.put("category", obj.optString("category", "其他"))
        cv.put("is_custom", 1)
        // 把 JSON 中所有营养字段写入
        for (field in NUTRIENT_FIELDS) {
            if (obj.has(field)) cv.put(field, obj.getDouble(field))
        }
        val id = db.insert(TABLE_FOODS, null, cv)
        return JSONObject().apply {
            put("id", id)
            put("success", id > 0)
        }
    }

    fun updateFood(id: Long, jsonData: String): Boolean {
        val db = writableDatabase
        val obj = JSONObject(jsonData)
        val cv = ContentValues()
        if (obj.has("name")) cv.put("name", obj.getString("name"))
        if (obj.has("category")) cv.put("category", obj.getString("category"))
        for (field in NUTRIENT_FIELDS) {
            if (obj.has(field)) cv.put(field, obj.getDouble(field))
        }
        return db.update(TABLE_FOODS, cv, "id = ? AND is_custom = 1", arrayOf(id.toString())) > 0
    }

    fun deleteFood(id: Long): Boolean {
        val db = writableDatabase
        return db.delete(TABLE_FOODS, "id = ? AND is_custom = 1", arrayOf(id.toString())) > 0
    }

    // ==================== Meal Record CRUD ====================

    fun addMealRecord(jsonData: String): JSONObject {
        val db = writableDatabase
        val obj = JSONObject(jsonData)
        val cv = ContentValues().apply {
            put("date", obj.getString("date"))
            put("meal_type", obj.getString("mealType"))
            put("food_id", obj.optLong("foodId", 0))
            put("food_name", obj.getString("foodName"))
            put("amount", obj.getDouble("amount"))
            put("calories", obj.getDouble("calories"))
            put("protein", obj.getDouble("protein"))
            put("fat", obj.getDouble("fat"))
            put("carbs", obj.getDouble("carbs"))
            put("dietaryFiber", obj.optDouble("dietaryFiber", 0.0))
        }
        val id = db.insert(TABLE_MEAL_RECORDS, null, cv)
        return JSONObject().apply {
            put("id", id)
            put("success", id > 0)
        }
    }

    fun getMealsByDate(date: String): JSONArray {
        val db = readableDatabase
        val result = JSONArray()
        val cursor = db.rawQuery(
            "SELECT * FROM $TABLE_MEAL_RECORDS WHERE date = ? ORDER BY created_at DESC",
            arrayOf(date)
        )
        cursor.use { while (it.moveToNext()) result.put(rowToJson(it)) }
        return result
    }

    fun getDailyStats(date: String): JSONObject {
        val db = readableDatabase
        val cursor = db.rawQuery(
            "SELECT SUM(calories) as totalCalories, SUM(protein) as totalProtein, " +
            "SUM(fat) as totalFat, SUM(carbs) as totalCarbs, SUM(dietaryFiber) as totalFiber " +
            "FROM $TABLE_MEAL_RECORDS WHERE date = ?",
            arrayOf(date)
        )
        val stats = JSONObject()
        cursor.use {
            if (it.moveToFirst()) {
                stats.put("totalCalories", it.getDouble(0))
                stats.put("totalProtein", it.getDouble(1))
                stats.put("totalFat", it.getDouble(2))
                stats.put("totalCarbs", it.getDouble(3))
                stats.put("totalFiber", it.getDouble(4))
            } else {
                stats.put("totalCalories", 0.0)
                stats.put("totalProtein", 0.0)
                stats.put("totalFat", 0.0)
                stats.put("totalCarbs", 0.0)
                stats.put("totalFiber", 0.0)
            }
        }
        stats.put("meals", getMealsByDate(date))
        return stats
    }

    fun deleteMealRecord(id: Long): Boolean {
        val db = writableDatabase
        return db.delete(TABLE_MEAL_RECORDS, "id = ?", arrayOf(id.toString())) > 0
    }

    // ==================== Daily Goals CRUD ====================

    fun getDailyGoal(date: String): JSONObject? {
        val db = readableDatabase
        val cursor = db.rawQuery(
            "SELECT * FROM $TABLE_DAILY_GOALS WHERE date = ?",
            arrayOf(date)
        )
        cursor.use { if (it.moveToFirst()) return rowToJson(it) }
        return JSONObject().apply {
            put("date", date)
            put("calories", 2000.0)
            put("protein", 60.0)
            put("fat", 60.0)
            put("carbs", 250.0)
            put("dietaryFiber", 25.0)
            put("sodium", 2000.0)
        }
    }

    fun setDailyGoal(jsonData: String): Boolean {
        val db = writableDatabase
        val obj = JSONObject(jsonData)
        val cv = ContentValues().apply {
            put("date", obj.getString("date"))
            put("calories", obj.getDouble("calories"))
            put("protein", obj.getDouble("protein"))
            put("fat", obj.getDouble("fat"))
            put("carbs", obj.getDouble("carbs"))
            put("dietaryFiber", obj.optDouble("dietaryFiber", 25.0))
            put("sodium", obj.optDouble("sodium", 2000.0))
        }
        return db.insertWithOnConflict(TABLE_DAILY_GOALS, null, cv, SQLiteDatabase.CONFLICT_REPLACE) > 0
    }

    // ==================== User Profile CRUD ====================

    fun getProfile(): JSONObject? {
        val db = readableDatabase
        val cursor = db.rawQuery("SELECT * FROM $TABLE_USER_PROFILE LIMIT 1", null)
        cursor.use { if (it.moveToFirst()) return rowToJson(it) }
        return JSONObject().apply {
            put("age", 25); put("gender", "男")
            put("height", 170.0); put("weight", 65.0)
            put("activity_level", "久坐"); put("goal", "维持体重")
            put("allergies", ""); put("taboos", "")
        }
    }

    fun saveProfile(jsonData: String): Boolean {
        val db = writableDatabase
        val obj = JSONObject(jsonData)
        val cv = ContentValues().apply {
            put("age", obj.optInt("age", 25))
            put("gender", obj.optString("gender", "男"))
            put("height", obj.optDouble("height", 170.0))
            put("weight", obj.optDouble("weight", 65.0))
            put("activity_level", obj.optString("activity_level", "久坐"))
            put("goal", obj.optString("goal", "维持体重"))
            put("allergies", obj.optString("allergies", ""))
            put("taboos", obj.optString("taboos", ""))
            put("updated_at", java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date()))
        }
        // Upsert: delete first, then insert
        db.delete(TABLE_USER_PROFILE, null, null)
        return db.insert(TABLE_USER_PROFILE, null, cv) > 0
    }

    // ==================== Chat History CRUD ====================

    fun addChatMessage(role: String, content: String): JSONObject {
        val db = writableDatabase
        val cv = ContentValues().apply {
            put("role", role)
            put("content", content)
        }
        val id = db.insert(TABLE_CHAT_HISTORY, null, cv)
        return JSONObject().apply { put("id", id); put("success", id > 0) }
    }

    fun getChatHistory(): JSONArray {
        val db = readableDatabase
        val result = JSONArray()
        val cursor = db.rawQuery(
            "SELECT * FROM $TABLE_CHAT_HISTORY ORDER BY id ASC LIMIT 200", null
        )
        cursor.use { while (it.moveToNext()) result.put(rowToJson(it)) }
        return result
    }

    fun clearChatHistory(): Boolean {
        val db = writableDatabase
        return db.delete(TABLE_CHAT_HISTORY, null, null) >= 0
    }

    // ==================== App Settings CRUD ====================

    fun getSetting(key: String): String? {
        val db = readableDatabase
        val cursor = db.rawQuery(
            "SELECT value FROM $TABLE_APP_SETTINGS WHERE key = ?", arrayOf(key)
        )
        cursor.use { if (it.moveToFirst()) return it.getString(0) }
        return null
    }

    fun setSetting(key: String, value: String): Boolean {
        val db = writableDatabase
        val cv = ContentValues().apply {
            put("key", key); put("value", value)
        }
        return db.insertWithOnConflict(TABLE_APP_SETTINGS, null, cv, SQLiteDatabase.CONFLICT_REPLACE) > 0
    }

    // ==================== Food Recipes CRUD ====================

    fun saveRecipe(jsonData: String): JSONObject {
        val db = writableDatabase
        val obj = JSONObject(jsonData)
        val compositeId = obj.optLong("compositeFoodId", 0)

        // 删除旧配方
        if (compositeId > 0) {
            db.delete(TABLE_FOOD_RECIPES, "composite_food_id = ?", arrayOf(compositeId.toString()))
        }

        // 插入新配方
        val ingredients = obj.getJSONArray("ingredients")
        for (i in 0 until ingredients.length()) {
            val ing = ingredients.getJSONObject(i)
            val cv = ContentValues().apply {
                put("composite_food_id", compositeId)
                put("ingredient_food_id", ing.optLong("ingredientFoodId", 0))
                put("ingredient_name", ing.optString("ingredientName", ""))
                put("amount", ing.optDouble("amount", 0.0))
                put("cooked_total_weight", obj.optDouble("cookedTotalWeight", 0.0))
                put("cooking_method", obj.optString("cookingMethod", "炒"))
            }
            db.insert(TABLE_FOOD_RECIPES, null, cv)
        }
        return JSONObject().apply { put("success", true) }
    }

    fun getRecipe(compositeFoodId: Long): JSONObject {
        val db = readableDatabase
        val result = JSONObject()
        val ingredients = JSONArray()
        val cursor = db.rawQuery(
            "SELECT * FROM $TABLE_FOOD_RECIPES WHERE composite_food_id = ?",
            arrayOf(compositeFoodId.toString())
        )
        cursor.use {
            while (it.moveToNext()) {
                ingredients.put(rowToJson(it))
            }
        }
        result.put("ingredients", ingredients)
        return result
    }

    // ==================== Portion Estimates ====================

    fun getPortionEstimates(): JSONArray {
        val db = readableDatabase
        val result = JSONArray()
        val cursor = db.rawQuery("SELECT * FROM $TABLE_PORTION_ESTIMATES ORDER BY category, id", null)
        cursor.use { while (it.moveToNext()) result.put(rowToJson(it)) }
        return result
    }

    // ==================== Bulk Import ====================

    fun bulkImportFoods(jsonData: String, overwrite: Boolean): JSONObject {
        val db = writableDatabase
        val foods = JSONArray(jsonData)
        var success = 0; var skipped = 0; var failed = 0

        db.beginTransaction()
        try {
            for (i in 0 until foods.length()) {
                try {
                    val food = foods.getJSONObject(i)
                    val name = food.optString("name", "")
                    if (name.isEmpty()) { failed++; continue }

                    // 检查重复
                    if (!overwrite) {
                        val check = db.rawQuery(
                            "SELECT id FROM $TABLE_FOODS WHERE name = ? AND is_custom = 0",
                            arrayOf(name)
                        )
                        val exists = check.use { it.moveToFirst() }
                        if (exists) { skipped++; continue }
                    } else {
                        // 覆盖：删旧
                        db.delete(TABLE_FOODS, "name = ? AND is_custom = 0", arrayOf(name))
                    }

                    val cv = ContentValues()
                    cv.put("name", name)
                    cv.put("category", food.optString("category", "其他"))
                    cv.put("is_custom", 0)
                    cv.put("data_source", food.optString("data_source", "CUSTOM"))
                    for (field in NUTRIENT_FIELDS) {
                        if (food.has(field)) cv.put(field, food.getDouble(field))
                    }
                    db.insert(TABLE_FOODS, null, cv)
                    success++
                } catch (e: Exception) { failed++ }
            }
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }

        return JSONObject().apply {
            put("success", success); put("skipped", skipped); put("failed", failed)
        }
    }

    // ==================== Backup / Restore ====================

    fun exportFullBackup(): String {
        val db = readableDatabase
        val backup = JSONObject()

        // 导出所有表
        val tables = listOf(TABLE_FOODS, TABLE_MEAL_RECORDS, TABLE_DAILY_GOALS,
            TABLE_USER_PROFILE, TABLE_CHAT_HISTORY, TABLE_APP_SETTINGS,
            TABLE_FOOD_RECIPES, TABLE_PORTION_ESTIMATES)

        for (table in tables) {
            val arr = JSONArray()
            val cursor = db.rawQuery("SELECT * FROM $table", null)
            cursor.use { while (it.moveToNext()) arr.put(rowToJson(it)) }
            backup.put(table, arr)
        }
        backup.put("version", DATABASE_VERSION)
        backup.put("exported_at", java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date()))
        return backup.toString()
    }

    fun importFullBackup(jsonData: String): JSONObject {
        val db = writableDatabase
        val backup = JSONObject(jsonData)
        var restored = 0

        db.beginTransaction()
        try {
            val tables = listOf(TABLE_FOODS, TABLE_MEAL_RECORDS, TABLE_DAILY_GOALS,
                TABLE_USER_PROFILE, TABLE_CHAT_HISTORY, TABLE_APP_SETTINGS,
                TABLE_FOOD_RECIPES, TABLE_PORTION_ESTIMATES)

            for (table in tables) {
                if (!backup.has(table)) continue
                db.delete(table, null, null)
                val rows = backup.getJSONArray(table)
                for (i in 0 until rows.length()) {
                    val row = rows.getJSONObject(i)
                    val cv = ContentValues()
                    val keys = row.keys()
                    while (keys.hasNext()) {
                        val key = keys.next()
                        val value = row.get(key)
                        if (JSONObject.NULL == value) {
                            cv.putNull(key)
                        } else if (value is String) {
                            cv.put(key, value)
                        } else if (value is Number) {
                            cv.put(key, value.toDouble())
                        }
                    }
                    db.insert(table, null, cv)
                    restored++
                }
            }
            db.setTransactionSuccessful()
        } finally { db.endTransaction() }

        return JSONObject().apply {
            put("restored", restored)
            put("success", true)
        }
    }

    fun checkDataIntegrity(): JSONObject {
        val db = readableDatabase
        val result = JSONObject()
        val issues = JSONArray()

        // 检查各表行数
        val tables = mapOf(
            TABLE_FOODS to "食物库",
            TABLE_MEAL_RECORDS to "餐食记录",
            TABLE_USER_PROFILE to "用户画像"
        )
        for ((table, label) in tables) {
            val cursor = db.rawQuery("SELECT COUNT(*) FROM $table", null)
            cursor.use { it.moveToFirst(); result.put("${table}_count", it.getInt(0)) }
        }

        // 检查 foods 表是否有 name/category 为空
        val cursor = db.rawQuery(
            "SELECT COUNT(*) FROM $TABLE_FOODS WHERE name IS NULL OR name = '' OR category IS NULL OR category = ''",
            null
        )
        cursor.use {
            it.moveToFirst()
            if (it.getInt(0) > 0) issues.put("exists: foods表中有${it.getInt(0)}条记录的name或category为空")
        }

        // 检查 meal_records 是否有孤儿记录（food_id 指向不存在的食物）
        val orphanCursor = db.rawQuery(
            "SELECT COUNT(*) FROM $TABLE_MEAL_RECORDS mr LEFT JOIN $TABLE_FOODS f ON mr.food_id = f.id WHERE mr.food_id IS NOT NULL AND f.id IS NULL",
            null
        )
        orphanCursor.use {
            it.moveToFirst()
            if (it.getInt(0) > 0) issues.put("exists: 有${it.getInt(0)}条餐食记录的食物已被删除")
        }

        result.put("issues", issues)
        result.put("healthy", issues.length() == 0)
        return result
    }

    fun exportFoodsAsCSV(): String {
        val sb = StringBuilder()
        // Header
        sb.append("name,category,data_source,edible,water,energyKCal,energyKJ,protein,fat,CHO,dietaryFiber,cholesterol,ash,vitaminA,carotene,retinol,thiamin,riboflavin,niacin,vitaminC,vitaminE,calcium,phosphorus,potassium,sodium,magnesium,iron,zinc,selenium,copper,manganese\n")
        val db = readableDatabase
        val cursor = db.rawQuery("SELECT * FROM $TABLE_FOODS ORDER BY category, name", null)
        cursor.use {
            while (it.moveToNext()) {
                val fields = listOf("name", "category", "data_source", "edible", "water",
                    "energyKCal", "energyKJ", "protein", "fat", "CHO", "dietaryFiber",
                    "cholesterol", "ash", "vitaminA", "carotene", "retinol", "thiamin",
                    "riboflavin", "niacin", "vitaminC", "vitaminE", "calcium", "phosphorus",
                    "potassium", "sodium", "magnesium", "iron", "zinc", "selenium", "copper", "manganese")
                val values = fields.map { f ->
                    val i = cursor.getColumnIndex(f)
                    if (i < 0) "0" else cursor.getString(i) ?: "0"
                }
                sb.append(values.joinToString(",")).append("\n")
            }
        }
        return sb.toString()
    }

    fun getRecordedDates(): JSONArray {
        val db = readableDatabase
        val result = JSONArray()
        val cursor = db.rawQuery(
            "SELECT DISTINCT date FROM $TABLE_MEAL_RECORDS ORDER BY date DESC LIMIT 90",
            null
        )
        cursor.use { while (it.moveToNext()) result.put(it.getString(0)) }
        return result
    }

    // ==================== Helpers ====================

    private fun rowToJson(cursor: android.database.Cursor): JSONObject {
        val obj = JSONObject()
        for (i in 0 until cursor.columnCount) {
            val name = cursor.getColumnName(i)
            val type = cursor.getType(i)
            when (type) {
                android.database.Cursor.FIELD_TYPE_NULL -> obj.put(name, JSONObject.NULL)
                android.database.Cursor.FIELD_TYPE_INTEGER -> obj.put(name, cursor.getLong(i))
                android.database.Cursor.FIELD_TYPE_FLOAT -> obj.put(name, cursor.getDouble(i))
                android.database.Cursor.FIELD_TYPE_STRING -> obj.put(name, cursor.getString(i))
            }
        }
        return obj
    }
}

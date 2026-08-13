import asyncio
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import (
    Message, 
    ReplyKeyboardMarkup, 
    KeyboardButton, 
    InlineKeyboardMarkup, 
    InlineKeyboardButton, 
    CallbackQuery
)
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup

# =====================================================================
# 1. ТОКЕН БОТА (Получи его в Telegram у @BotFather)
# =====================================================================
BOT_TOKEN = "8975445193:AAG0sAB3R9Exv0qe7OpfNEijdQd8rZiQrlE"

# =====================================================================
# 2. ХРАНИЛИЩЕ В ПАМЯТИ (Обычный словарь Python)
# Структура: { user_id: [{"name": "Зарядка", "done_today": False}, ...] }
# =====================================================================
habits_db = {}

# =====================================================================
# 3. СОСТОЯНИЕ ДЛЯ ВВОДА ТЕКСТА (FSM)
# Нужна, чтобы бот понимал, что следующее сообщение — это название привычки
# =====================================================================
class Form(StatesGroup):
    waiting_for_habit_name = State()

# =====================================================================
# 4. ГЛАВНОЕ МЕНЮ (Обычные кнопки внизу экрана)
# =====================================================================
main_keyboard = ReplyKeyboardMarkup(
    keyboard=[
        [KeyboardButton(text="➕ Добавить привычку"), KeyboardButton(text="📋 Мои привычки")],
        [KeyboardButton(text="✅ Отметить выполнение"), KeyboardButton(text="📊 Статистика")]
    ],
    resize_keyboard=True
)

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()


# =====================================================================
# 5. ОБРАБОТКА КОМАНДЫ /start
# =====================================================================
@dp.message(CommandStart())
async def cmd_start(message: Message, state: FSMContext):
    await state.clear()
    user_id = message.from_user.id
    
    # Создаем пустой список привычек для нового пользователя
    if user_id not in habits_db:
        habits_db[user_id] = []
        
    await message.answer(
        f"Привет, {message.from_user.first_name}! 👋\n"
        "Я твой простой Habit Tracker бот.\n"
        "Выбери нужную действие в меню ниже:",
        reply_markup=main_keyboard
    )


# =====================================================================
# 6. КНОПКА «➕ Добавить привычку»
# =====================================================================
@dp.message(F.text == "➕ Добавить привычку")
async def add_habit_start(message: Message, state: FSMContext):
    # Переключаем бота в режим ожидания текста
    await state.set_state(Form.waiting_for_habit_name)
    await message.answer("Введи название привычки (например: 'Зарядка' или 'Чтение'):")

# Бот ловит текст, когда находится в состоянии waiting_for_habit_name
@dp.message(Form.waiting_for_habit_name)
async def add_habit_save(message: Message, state: FSMContext):
    habit_name = message.text.strip()
    user_id = message.from_user.id
    
    if user_id not in habits_db:
        habits_db[user_id] = []
        
    # Сохраняем привычку в наш простой словарь
    habits_db[user_id].append({
        "name": habit_name,
        "done_today": False
    })
    
    await state.clear() # Выходим из режима ожидания
    await message.answer(f"🎉 Привычка «{habit_name}» сохранена!", reply_markup=main_keyboard)


# =====================================================================
# 7. КНОПКА «📋 Мои привычки»
# =====================================================================
@dp.message(F.text == "📋 Мои привычки")
async def show_habits(message: Message):
    user_id = message.from_user.id
    user_list = habits_db.get(user_id, [])
    
    if not user_list:
        await message.answer("У тебя пока нет привычек. Нажми '➕ Добавить привычку'.")
        return
        
    text = "📋 Твои привычки:\n\n"
    for idx, habit in enumerate(user_list, 1):
        status = "✅ Выполнено" if habit["done_today"] else "❌ Не выполнено"
        text += f"{idx}. {habit['name']} — {status}\n"
        
    await message.answer(text)


# =====================================================================
# 8. КНОПКА «✅ Отметить выполнение» (Инлайн-кнопки под сообщением)
# =====================================================================
@dp.message(F.text == "✅ Отметить выполнение")
async def mark_done_menu(message: Message):
    user_id = message.from_user.id
    user_list = habits_db.get(user_id, [])
    
    if not user_list:
        await message.answer("У тебя пока нет привычек для отметки.")
        return
        
    # Создаем инлайн-кнопки для каждой привычки
    inline_buttons = []
    for idx, habit in enumerate(user_list):
        status_icon = "✅" if habit["done_today"] else "🔘"
        btn = InlineKeyboardButton(
            text=f"{status_icon} {habit['name']}", 
            callback_data=f"toggle_{idx}"
        )
        inline_buttons.append([btn])
        
    keyboard = InlineKeyboardMarkup(inline_keyboard=inline_buttons)
    await message.answer("Нажми на привычку, чтобы изменить статус:", reply_markup=keyboard)

# Обработчик нажатия на инлайн-кнопки
@dp.callback_query(F.data.startswith("toggle_"))
async def toggle_habit(callback: CallbackQuery):
    user_id = callback.from_user.id
    habit_index = int(callback.data.split("_")[1])
    
    user_list = habits_db.get(user_id, [])
    if habit_index < len(user_list):
        # Меняем статус (True -> False или False -> True)
        user_list[habit_index]["done_today"] = not user_list[habit_index]["done_today"]
        
        # Пересобираем кнопки с новым статусом
        inline_buttons = []
        for idx, habit in enumerate(user_list):
            status_icon = "✅" if habit["done_today"] else "🔘"
            btn = InlineKeyboardButton(
                text=f"{status_icon} {habit['name']}", 
                callback_data=f"toggle_{idx}"
            )
            inline_buttons.append([btn])
            
        keyboard = InlineKeyboardMarkup(inline_keyboard=inline_buttons)
        # Обновляем кнопки в чате
        await callback.message.edit_reply_markup(reply_markup=keyboard)
        await callback.answer("Статус обновлен!")


# =====================================================================
# 9. КНОПКА «📊 Статистика»
# =====================================================================
@dp.message(F.text == "📊 Статистика")
async def show_stats(message: Message):
    user_id = message.from_user.id
    user_list = habits_db.get(user_id, [])
    
    if not user_list:
        await message.answer("У тебя пока нет привычек.")
        return
        
    total = len(user_list)
    done_count = sum(1 for h in user_list if h["done_today"])
    percent = int(done_count / total * 100) if total > 0 else 0
    
    await message.answer(
        f"📊 Твоя статистика на сегодня:\n\n"
        f"• Всего привычек: {total}\n"
        f"• Выполнено: {done_count} из {total}\n"
        f"• Прогресс: {percent}%"
    )


# =====================================================================
# 10. ЗАПУСК БОТА
# =====================================================================
async def main():
    print("🚀 Бот успешно запущен!")
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())

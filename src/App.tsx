import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  Plus,
  ListCheck,
  CheckCircle2,
  BarChart3,
  Copy,
  Download,
  Code,
  MessageSquare,
  Sparkles,
  Check,
  Moon,
  Sun,
  FileCode,
  Terminal,
  RotateCcw,
  BookOpen,
  Zap,
  CheckSquare,
  HelpCircle,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Тип привычки для нашей эмуляции
interface Habit {
  id: number;
  name: string;
  doneToday: boolean;
}

// Тип сообщения в чате
interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  inlineKeyboard?: { text: string; idx: number; isDone: boolean }[];
}

const SIMPLE_PYTHON_CODE = `import asyncio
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
BOT_TOKEN = "ВАШ_ТОКЕН_ОТ_BOTFATHER"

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
        f"Привет, {message.from_user.first_name}! 👋\\n"
        "Я твой простой Habit Tracker бот.\\n"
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
        
    text = "📋 Твои привычки:\\n\\n"
    for idx, habit in enumerate(user_list, 1):
        status = "✅ Выполнено" if habit["done_today"] else "❌ Не выполнено"
        text += f"{idx}. {habit['name']} — {status}\\n"
        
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
        f"📊 Твоя статистика на сегодня:\\n\\n"
        f"• Всего привычек: {total}\\n"
        f"• Выполнено: {done_count} из {total}\\n"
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
`;

export default function App() {
  const [activeTab, setActiveTab] = useState<'simulator' | 'code' | 'guide'>('simulator');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [copied, setCopied] = useState(false);

  // Хранилище привычек в памяти эмулятора
  const [habits, setHabits] = useState<Habit[]>([
    { id: 0, name: 'Утренняя зарядка 🏃‍♂️', doneToday: true },
    { id: 1, name: 'Читать 20 страниц 📚', doneToday: false }
  ]);

  // Состояние FSM (ждём название или обычное состояние)
  const [isWaitingForName, setIsWaitingForName] = useState(false);
  const [inputText, setInputText] = useState('');

  // Сообщения в симуляторе
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'bot',
      text: 'Привет, Пользователь! 👋\nЯ твой простой Habit Tracker бот.\nВыбери нужную действие в меню ниже:',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Сообщение пользователя
    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: text,
      timestamp: time
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');

    // Ответ бота (имитация Python кода)
    setTimeout(() => {
      const botTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      // Если бот ожидал ввода названия привычки
      if (isWaitingForName) {
        const habitName = text.strip ? text.strip() : text.trim();
        const newHabit: Habit = {
          id: habits.length,
          name: habitName,
          doneToday: false
        };
        setHabits((prev) => [...prev, newHabit]);
        setIsWaitingForName(false);

        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            text: `🎉 Привычка «${habitName}» сохранена!`,
            timestamp: botTime
          }
        ]);
        return;
      }

      // Обычные команды и меню
      if (text === '/start') {
        setIsWaitingForName(false);
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            text: 'Привет, Пользователь! 👋\nЯ твой простой Habit Tracker бот.\nВыбери нужную действие в меню ниже:',
            timestamp: botTime
          }
        ]);
      } else if (text === '➕ Добавить привычку') {
        setIsWaitingForName(true);
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            text: 'Введи название привычки (например: \'Зарядка\' или \'Чтение\'):',
            timestamp: botTime
          }
        ]);
      } else if (text === '📋 Мои привычки') {
        if (habits.length === 0) {
          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              sender: 'bot',
              text: 'У тебя пока нет привычек. Нажми \'➕ Добавить привычку\'.',
              timestamp: botTime
            }
          ]);
        } else {
          let listText = '📋 Твои привычки:\n\n';
          habits.forEach((h, idx) => {
            const status = h.doneToday ? '✅ Выполнено' : '❌ Не выполнено';
            listText += `${idx + 1}. ${h.name} — ${status}\n`;
          });
          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              sender: 'bot',
              text: listText,
              timestamp: botTime
            }
          ]);
        }
      } else if (text === '✅ Отметить выполнение') {
        if (habits.length === 0) {
          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              sender: 'bot',
              text: 'У тебя пока нет привычек для отметки.',
              timestamp: botTime
            }
          ]);
        } else {
          const inlineKb = habits.map((h) => ({
            text: `${h.doneToday ? '✅' : '🔘'} ${h.name}`,
            idx: h.id,
            isDone: h.doneToday
          }));

          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              sender: 'bot',
              text: 'Нажми на привычку, чтобы изменить статус:',
              timestamp: botTime,
              inlineKeyboard: inlineKb
            }
          ]);
        }
      } else if (text === '📊 Статистика') {
        if (habits.length === 0) {
          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              sender: 'bot',
              text: 'У тебя пока нет привычек.',
              timestamp: botTime
            }
          ]);
        } else {
          const total = habits.length;
          const doneCount = habits.filter((h) => h.doneToday).length;
          const percent = Math.round((doneCount / total) * 100);

          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              sender: 'bot',
              text: `📊 Твоя статистика на сегодня:\n\n• Всего привычек: ${total}\n• Выполнено: ${doneCount} из ${total}\n• Прогресс: ${percent}%`,
              timestamp: botTime
            }
          ]);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            text: 'Нажмите одну из кнопок меню снизу!',
            timestamp: botTime
          }
        ]);
      }
    }, 250);
  };

  const handleInlineClick = (msgId: string, habitIdx: number) => {
    // Меняем doneToday
    setHabits((prev) =>
      prev.map((h) => (h.id === habitIdx ? { ...h, doneToday: !h.doneToday } : h))
    );

    // Обновляем сообщение в чате
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id === msgId && msg.inlineKeyboard) {
          const updated = msg.inlineKeyboard.map((btn) => {
            if (btn.idx === habitIdx) {
              const newDone = !btn.isDone;
              const habitName = habits.find((x) => x.id === habitIdx)?.name || '';
              return {
                ...btn,
                isDone: newDone,
                text: `${newDone ? '✅' : '🔘'} ${habitName}`
              };
            }
            return btn;
          });
          return { ...msg, inlineKeyboard: updated };
        }
        return msg;
      })
    );
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(SIMPLE_PYTHON_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCode = () => {
    const blob = new Blob([SIMPLE_PYTHON_CODE], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bot.py';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const resetSimulator = () => {
    setHabits([
      { id: 0, name: 'Утренняя зарядка 🏃‍♂️', doneToday: true },
      { id: 1, name: 'Читать 20 страниц 📚', doneToday: false }
    ]);
    setIsWaitingForName(false);
    setMessages([
      {
        id: Date.now().toString(),
        sender: 'bot',
        text: 'Привет, Пользователь! 👋\nЯ твой простой Habit Tracker бот.\nВыбери нужную действие в меню ниже:',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <div
      className={`min-h-screen font-sans transition-colors duration-300 ${
        theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* Шапка сайта */}
      <header
        className={`sticky top-0 z-50 backdrop-blur-md border-b ${
          theme === 'dark' ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg leading-tight flex items-center gap-2">
                Простой Python Telegram Бот
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                  Для новичка
                </span>
              </h1>
              <p className="text-xs text-slate-400">
                Habit Tracker на чистом Python (библиотека aiogram 3)
              </p>
            </div>
          </div>

          {/* Вкладки */}
          <div className="flex items-center gap-2">
            <div
              className={`p-1 rounded-xl flex items-center border ${
                theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-slate-200 border-slate-300'
              }`}
            >
              <button
                onClick={() => setActiveTab('simulator')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'simulator'
                    ? 'bg-emerald-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Симулятор
              </button>
              <button
                onClick={() => setActiveTab('code')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'code'
                    ? 'bg-emerald-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                Код Python
              </button>
              <button
                onClick={() => setActiveTab('guide')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'guide'
                    ? 'bg-emerald-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Инструкция
              </button>
            </div>

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`p-2 rounded-xl border transition-colors ${
                theme === 'dark'
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
          </div>
        </div>
      </header>

      {/* Контент */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Вкладка 1: Симулятор */}
        {activeTab === 'simulator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Чат Telegram */}
            <div className="lg:col-span-8 flex flex-col h-[700px] rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden shadow-2xl relative">
              {/* Верхняя панель чата */}
              <div className="px-4 py-3 bg-[#17212b] border-b border-slate-800 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center font-bold text-white shadow-inner">
                    🎯
                  </div>
                  <div>
                    <h2 className="font-semibold text-sm flex items-center gap-1.5">
                      Habit Tracker Bot
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.2 rounded">
                        bot
                      </span>
                    </h2>
                    <p className="text-[11px] text-emerald-400">online • python aiogram 3</p>
                  </div>
                </div>

                <button
                  onClick={resetSimulator}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors text-xs flex items-center gap-1"
                  title="Сбросить память"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Сброс</span>
                </button>
              </div>

              {/* Сообщения */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0f1721]">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl p-3 text-sm shadow ${
                        msg.sender === 'user'
                          ? 'bg-[#2b5278] text-white rounded-tr-none'
                          : 'bg-[#182533] text-slate-100 rounded-tl-none border border-slate-800'
                      }`}
                    >
                      <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                      {/* Инлайн-кнопки */}
                      {msg.inlineKeyboard && msg.inlineKeyboard.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-slate-700/50 flex flex-col gap-1.5">
                          {msg.inlineKeyboard.map((btn, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleInlineClick(msg.id, btn.idx)}
                              className={`w-full py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-between border transition-all ${
                                btn.isDone
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                  : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
                              }`}
                            >
                              <span>{btn.text}</span>
                              <span className="text-[10px] opacity-70">
                                {btn.isDone ? 'Выполнено' : 'Нажмите чтобы изменить'}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="text-[10px] mt-1 text-right text-slate-400">
                        {msg.timestamp}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {/* Поле ввода и Меню */}
              <div className="p-3 bg-[#17212b] border-t border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={
                      isWaitingForName
                        ? 'Напишите название привычки (например: Зарядка)...'
                        : 'Напишите сообщение...'
                    }
                    className="flex-1 bg-[#0f1721] border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-medium"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                {/* Главные 4 кнопки меню */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => handleSendMessage('➕ Добавить привычку')}
                    className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4 text-emerald-400" />
                    ➕ Добавить привычку
                  </button>
                  <button
                    onClick={() => handleSendMessage('📋 Мои привычки')}
                    className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-2"
                  >
                    <ListCheck className="w-4 h-4 text-amber-400" />
                    📋 Мои привычки
                  </button>
                  <button
                    onClick={() => handleSendMessage('✅ Отметить выполнение')}
                    className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-sky-400" />
                    ✅ Отметить выполнение
                  </button>
                  <button
                    onClick={() => handleSendMessage('📊 Статистика')}
                    className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-2"
                  >
                    <BarChart3 className="w-4 h-4 text-indigo-400" />
                    📊 Статистика
                  </button>
                </div>
              </div>
            </div>

            {/* Боковая инфо-панель */}
            <div className="lg:col-span-4 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 shadow-xl">
                <h3 className="text-sm font-semibold mb-2 text-emerald-400 flex items-center gap-2">
                  <Zap className="w-4 h-4" /> Как хранятся данные в Python
                </h3>
                <p className="text-xs text-slate-400 mb-3 leading-relaxed">
                  Вся информация о привычках хранится в обычном словаре Python <code className="text-emerald-300">habits_db</code> без сложных баз данных:
                </p>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1 overflow-x-auto">
                  <div className="text-slate-500"># Переменная в памяти Python:</div>
                  <div>habits_db = &#123;</div>
                  <div className="pl-3 text-amber-300">12345678: [</div>
                  {habits.map((h, i) => (
                    <div key={i} className="pl-6 text-emerald-400">
                      &#123; "name": "{h.name}", "done_today": {h.doneToday ? 'True' : 'False'} &#125;,
                    </div>
                  ))}
                  <div className="pl-3 text-amber-300">]</div>
                  <div>&#125;</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 shadow-xl">
                <h3 className="text-sm font-semibold mb-3 text-indigo-400 flex items-center gap-2">
                  <CheckSquare className="w-4 h-4" /> Что умеет бот:
                </h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Команда <b>/start</b> с меню</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Добавление привычек через FSM</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Просмотр списка привычек</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Отметка выполнения инлайн-кнопками</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Подсчет процента выполнения</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Вкладка 2: Просмотр Python кода */}
        {activeTab === 'code' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <FileCode className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-white">bot.py</h2>
                  <p className="text-xs text-slate-400">
                    Максимально простой код Python для новичка (библиотека aiogram 3.x)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-emerald-500/20"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Скопировано!' : 'Скопировать весь код'}
                </button>
                <button
                  onClick={handleDownloadCode}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  Скачать bot.py
                </button>
              </div>
            </div>

            {/* Блок кода */}
            <div className="rounded-2xl border border-slate-800 bg-[#0d1117] overflow-hidden shadow-2xl">
              <div className="px-4 py-2.5 bg-[#161b22] border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
                <span className="flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" /> Python 3.10+
                </span>
                <span>bot.py</span>
              </div>
              <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed select-all">
                <code>{SIMPLE_PYTHON_CODE}</code>
              </pre>
            </div>
          </div>
        )}

        {/* Вкладка 3: Инструкция */}
        {activeTab === 'guide' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 shadow-xl space-y-6">
              <div className="border-b border-slate-800 pb-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  📖 Инструкция для новичков: Как запустить бота за 3 шага
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Простые понятные шаги для запуска на вашем компьютере
                </p>
              </div>

              {/* Шаг 1 */}
              <div className="space-y-2">
                <h3 className="font-semibold text-sm text-emerald-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">
                    1
                  </span>
                  Установите библиотеку aiogram
                </h3>
                <p className="text-xs text-slate-300 pl-8 leading-relaxed">
                  Откройте Командную строку (или Терминал) и введите команду:
                </p>
                <div className="ml-8 p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400">
                  pip install aiogram
                </div>
              </div>

              {/* Шаг 2 */}
              <div className="space-y-2">
                <h3 className="font-semibold text-sm text-emerald-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">
                    2
                  </span>
                  Получите токен бота в Telegram
                </h3>
                <div className="pl-8 space-y-2 text-xs text-slate-300 leading-relaxed">
                  <p>1. Откройте Telegram и найдите <b>@BotFather</b>.</p>
                  <p>2. Напишите ему команду <code className="bg-slate-800 px-1.5 py-0.5 rounded text-emerald-300">/newbot</code>.</p>
                  <p>3. Введите название и имя пользователя для вашего бота.</p>
                  <p>4. Скопируйте полученный токен и вставьте его в файл <code className="bg-slate-800 px-1.5 py-0.5 rounded text-emerald-300">bot.py</code> в переменную <code className="bg-slate-800 px-1.5 py-0.5 rounded text-emerald-300">BOT_TOKEN</code>.</p>
                </div>
              </div>

              {/* Шаг 3 */}
              <div className="space-y-2">
                <h3 className="font-semibold text-sm text-emerald-400 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">
                    3
                  </span>
                  Запустите файл bot.py
                </h3>
                <p className="text-xs text-slate-300 pl-8 leading-relaxed">
                  В командной строке перейдите в папку с файлом и запустите:
                </p>
                <div className="ml-8 p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400">
                  python bot.py
                </div>
                <p className="text-xs text-slate-400 pl-8 pt-1">
                  После этого откройте вашего бота в Telegram и нажмите кнопку <b>/start</b>!
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

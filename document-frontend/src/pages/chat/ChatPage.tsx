import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, BookOpen, HelpCircle, Lightbulb } from 'lucide-react';
import { Card, Button, Avatar } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import styles from './ChatPage.module.css';

interface Message {
  id: number;
  text: string;
  isFromAI: boolean;
  timestamp: Date;
}

const suggestedQuestions = [
  { icon: BookOpen, text: 'Объясни тему "Функции в Python"' },
  { icon: HelpCircle, text: 'Как подготовиться к тесту?' },
  { icon: Lightbulb, text: 'Дай совет по изучению алгоритмов' },
];

export function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: 'Привет! 👋 Я AI-помощник платформы ФокусУма. Я могу помочь тебе с изучением материалов курсов, объяснить сложные темы, подготовиться к тестам или ответить на любые вопросы по обучению. Чем могу помочь?',
      isFromAI: true,
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: messages.length + 1,
      text: inputValue,
      isFromAI: false,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Имитация ответа AI
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const aiResponses: Record<string, string> = {
      'функции': 'Функции в Python — это блоки кода, которые выполняют определённую задачу. Они определяются с помощью ключевого слова `def`. Вот основные преимущества использования функций:\n\n1. **Переиспользование кода** — написанную функцию можно вызывать многократно\n2. **Модульность** — код становится более организованным\n3. **Абстракция** — скрывает сложную логику за простым интерфейсом\n\nПример:\n```python\ndef greet(name):\n    return f"Привет, {name}!"\n```\n\nХочешь узнать больше о параметрах функций или области видимости?',
      'тест': 'Для успешной подготовки к тесту рекомендую следующий подход:\n\n1. **Повтори теорию** — перечитай конспекты уроков\n2. **Практика** — выполни все практические задания\n3. **Самопроверка** — попробуй объяснить тему своими словами\n4. **Отдых** — хороший сон перед тестом важен!\n\nЕсли у тебя есть конкретная тема, по которой нужна помощь — спрашивай!',
      'алгоритм': 'Изучение алгоритмов — это фундамент программирования! Вот мои советы:\n\n1. **Начни с базовых структур данных** — массивы, списки, деревья\n2. **Визуализируй** — рисуй схемы работы алгоритмов\n3. **Пиши код** — реализуй алгоритмы самостоятельно\n4. **Решай задачи** — практикуйся на платформах типа LeetCode\n\nСложность алгоритмов (Big O) — важная тема. Хочешь, объясню подробнее?',
    };

    let response = 'Интересный вопрос! Я проанализирую твой запрос и постараюсь дать полезный ответ.\n\nМогу помочь с:\n- Объяснением учебных материалов\n- Подготовкой к тестам\n- Разбором сложных тем\n- Практическими советами по обучению\n\nЗадай более конкретный вопрос, и я с радостью помогу!';

    for (const [keyword, text] of Object.entries(aiResponses)) {
      if (inputValue.toLowerCase().includes(keyword)) {
        response = text;
        break;
      }
    }

    const aiMessage: Message = {
      id: messages.length + 2,
      text: response,
      isFromAI: true,
      timestamp: new Date(),
    };

    setIsTyping(false);
    setMessages((prev) => [...prev, aiMessage]);
  };

  const handleSuggestionClick = (text: string) => {
    setInputValue(text);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.chatContainer}>
        <header className={styles.header}>
          <div className={styles.headerInfo}>
            <div className={styles.aiAvatar}>
              <Sparkles size={24} />
            </div>
            <div>
              <h1 className={styles.title}>AI Помощник</h1>
              <span className={styles.status}>
                <span className={styles.statusDot} />
                Онлайн
              </span>
            </div>
          </div>
        </header>

        <div className={styles.messagesContainer}>
          <div className={styles.messages}>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`${styles.message} ${message.isFromAI ? styles.ai : styles.user}`}
              >
                <div className={styles.messageAvatar}>
                  {message.isFromAI ? (
                    <div className={styles.aiIcon}>
                      <Bot size={18} />
                    </div>
                  ) : (
                    <Avatar
                      fallback={`${user?.firstName?.[0]}${user?.lastName?.[0]}`}
                      size="sm"
                    />
                  )}
                </div>
                <div className={styles.messageContent}>
                  <div className={styles.messageBubble}>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{message.text}</p>
                  </div>
                  <span className={styles.messageTime}>
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className={`${styles.message} ${styles.ai}`}>
                <div className={styles.messageAvatar}>
                  <div className={styles.aiIcon}>
                    <Bot size={18} />
                  </div>
                </div>
                <div className={styles.messageContent}>
                  <div className={styles.typingIndicator}>
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {messages.length === 1 && (
          <div className={styles.suggestions}>
            <p className={styles.suggestionsTitle}>Попробуйте спросить:</p>
            <div className={styles.suggestionsList}>
              {suggestedQuestions.map((q, index) => (
                <button
                  key={index}
                  className={styles.suggestionBtn}
                  onClick={() => handleSuggestionClick(q.text)}
                >
                  <q.icon size={16} />
                  {q.text}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={styles.inputContainer}>
          <textarea
            className={styles.input}
            placeholder="Задайте вопрос..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            rows={1}
          />
          <Button
            onClick={handleSend}
            disabled={!inputValue.trim() || isTyping}
            className={styles.sendBtn}
          >
            <Send size={18} />
          </Button>
        </div>
      </div>
    </div>
  );
}







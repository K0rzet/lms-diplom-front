import { useState, useEffect, useRef, useCallback } from 'react';
import { marked } from 'marked';
import type { ChatMessage } from '../types';
import { chatApi } from '../api/client';
import styles from './ChatWidget.module.css';

marked.setOptions({
  breaks: true,
  gfm: true,
});

interface LessonContext {
  lessonTitle?: string;
  courseTitle?: string;
  lessonId?: string;
  courseId?: string;
}

interface ChatWidgetProps {
  isOpen: boolean;
  onToggle: () => void;
  lessonContext?: LessonContext | null;
  onClearContext?: () => void;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ isOpen, onToggle, lessonContext, onClearContext }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      loadChatHistory();
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatHistory = async () => {
    try {
      const response = await chatApi.getHistory(20);
      setMessages(response.data.reverse());
    } catch (error) {
      console.error('Ошибка загрузки истории чата:', error);
    }
  };

  const sendMessageRequest = useCallback(async (text: string) => {
    setIsLoading(true);

    const tempUserMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      message: text,
      isFromAI: false,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMessage]);

    try {
      const context = lessonContext?.lessonTitle
        ? {
          lessonTitle: lessonContext.lessonTitle,
          courseTitle: lessonContext.courseTitle,
          lessonId: lessonContext.lessonId,
          courseId: lessonContext.courseId,
        }
        : undefined;
      const response = await chatApi.sendMessage(text, context);
      const { userMessage: savedUserMessage, aiMessage } = response.data;

      setMessages(prev => [
        ...prev.filter(msg => msg.id !== tempUserMessage.id),
        savedUserMessage,
        aiMessage,
      ]);
    } catch (error) {
      console.error('Ошибка отправки сообщения:', error);
      setMessages(prev => prev.filter(msg => msg.id !== tempUserMessage.id));
    } finally {
      setIsLoading(false);
    }
  }, [lessonContext]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || isLoading) return;
    const text = newMessage.trim();
    setNewMessage('');
    await sendMessageRequest(text);
  };

  const handleCopy = async (text: string, msgId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msgId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      /* fallback: ignore */
    }
  };

  const handleRetry = async (messageIndex: number) => {
    const userMsg = messages.slice(0, messageIndex).reverse().find(m => !m.isFromAI);
    if (!userMsg || isLoading) return;
    setMessages(prev => prev.filter((_, i) => i < messageIndex));
    await sendMessageRequest(userMsg.message);
  };

  const renderMarkdown = (text: string): string => {
    try {
      return marked.parse(text) as string;
    } catch {
      return text;
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) {
    return (
      <button className={styles.chatToggle} onClick={onToggle}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
      </button>
    );
  }

  const hasContext = !!(lessonContext?.lessonTitle);

  return (
    <div className={styles.chatWidget}>
      <div className={styles.chatHeader}>
        <h3 className={styles.chatTitle}>AI Помощник</h3>
        <button className={styles.closeBtn} onClick={onToggle}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      {hasContext && (
        <div className={styles.contextBanner}>
          <div className={styles.contextInfo}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
            </svg>
            <div className={styles.contextText}>
              <span className={styles.contextLabel}>Контекст урока</span>
              <span className={styles.contextTitle}>{lessonContext!.lessonTitle}</span>
              {lessonContext!.courseTitle && (
                <span className={styles.contextCourse}>{lessonContext!.courseTitle}</span>
              )}
            </div>
          </div>
          <button className={styles.contextCloseBtn} onClick={onClearContext} title="Убрать контекст урока">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      )}

      <div className={styles.messagesContainer}>
        {messages.length === 0 ? (
          <div className={styles.emptyState}>
            {hasContext ? (
              <>
                <p>Чат по уроку: {lessonContext!.lessonTitle}</p>
                <p>Задайте вопрос по материалу урока, и AI поможет разобраться!</p>
              </>
            ) : (
              <>
                <p>Привет! Я AI-помощник ФокусУма.</p>
                <p>Задайте мне любой вопрос по курсам или обучению!</p>
              </>
            )}
          </div>
        ) : (
          messages.map((message, idx) => (
            <div
              key={message.id}
              className={`${styles.message} ${message.isFromAI ? styles.aiMessage : styles.userMessage}`}
            >
              <div className={styles.messageContent}>
                {message.isFromAI ? (
                  <div
                    className={styles.markdownBody}
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(message.message) }}
                  />
                ) : (
                  <p>{message.message}</p>
                )}
                <span className={styles.messageTime}>
                  {formatTime(message.createdAt)}
                </span>
              </div>
              {message.isFromAI && !message.id.startsWith('temp-') && (
                <div className={styles.messageActions}>
                  <button
                    className={styles.actionBtn}
                    onClick={() => handleCopy(message.message, message.id)}
                    title="Копировать"
                  >
                    {copiedId === message.id ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                      </svg>
                    )}
                    <span>{copiedId === message.id ? 'Скопировано' : 'Копировать'}</span>
                  </button>
                  <button
                    className={styles.actionBtn}
                    onClick={() => handleRetry(idx)}
                    disabled={isLoading}
                    title="Повторить"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="1 4 1 10 7 10"/>
                      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
                    </svg>
                    <span>Повторить</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
        {isLoading && (
          <div className={`${styles.message} ${styles.aiMessage}`}>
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

      <form onSubmit={handleSubmit} className={styles.messageForm}>
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder={hasContext ? `Вопрос по уроку...` : 'Введите сообщение...'}
          className={styles.messageInput}
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={!newMessage.trim() || isLoading}
          className={styles.sendBtn}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22,2 15,22 11,13 2,9 22,2"/>
          </svg>
        </button>
      </form>
    </div>
  );
};

export default ChatWidget;

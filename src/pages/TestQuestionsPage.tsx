import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, QuestionType } from '../types';
import { testsApi } from '../api/client';
import styles from './TestQuestionsPage.module.css';

interface Question {
  id?: string;
  text: string;
  type: QuestionType;
  options?: string[];
  correctAnswers?: number[];
  order: number;
  points: number;
}

const TestQuestionsPage: React.FC = () => {
  const { testId } = useParams<{ testId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [test, setTest] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  const questionTypes = [
    { value: 'MULTIPLE_CHOICE', label: 'Множественный выбор (радио)', icon: '🔘' },
    { value: 'CHECKBOX', label: 'Множественный выбор (чекбоксы)', icon: '☑️' },
    { value: 'TILES', label: 'Выбор плиток', icon: '🔲' },
    { value: 'SLIDER', label: 'Ползунок', icon: '🎚️' },
    { value: 'DRAG_MATCH', label: 'Перетаскивание для сопоставления', icon: '🔗' },
    { value: 'DRAG_SEQUENCE', label: 'Перетаскивание для составления цепочки', icon: '🔢' },
    { value: 'SELECT_CORRECT', label: 'Выбор правильного варианта', icon: '✅' },
    { value: 'TRUE_FALSE', label: 'Верно/Неверно', icon: '❌' },
    { value: 'TEXT', label: 'Текстовый ответ', icon: '📝' },
  ];

  useEffect(() => {
    const fetchTest = async () => {
      if (!testId) return;
      
      try {
        const response = await testsApi.getById(testId);
        setTest(response.data);
        // Заглушка - в реальном приложении загружаем вопросы
        setQuestions([]);
        setIsLoading(false);
      } catch (err: any) {
        setError('Тест не найден');
        setIsLoading(false);
      }
    };

    fetchTest();
  }, [testId]);

  const handleAddQuestion = () => {
    const newQuestion: Question = {
      text: '',
      type: 'MULTIPLE_CHOICE',
      options: ['', ''],
      correctAnswers: [],
      order: questions.length + 1,
      points: 1,
    };
    setEditingQuestion(newQuestion);
    setShowAddQuestion(true);
  };

  const handleEditQuestion = (question: Question) => {
    setEditingQuestion({ ...question });
    setShowAddQuestion(true);
  };

  const handleSaveQuestion = () => {
    if (!editingQuestion) return;

    if (editingQuestion.id) {
      // Редактирование существующего вопроса
      setQuestions(questions.map(q => 
        q.id === editingQuestion.id ? editingQuestion : q
      ));
    } else {
      // Добавление нового вопроса
      const newQuestion = { ...editingQuestion, id: Date.now().toString() };
      setQuestions([...questions, newQuestion]);
    }

    setShowAddQuestion(false);
    setEditingQuestion(null);
  };

  const handleDeleteQuestion = (questionId: string) => {
    setQuestions(questions.filter(q => q.id !== questionId));
  };

  const isTeacher = user?.role === UserRole.TEACHER;

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка...</p>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error || 'Тест не найден'}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>
            Вернуться к курсам
          </button>
        </div>
      </div>
    );
  }

  if (!isTeacher) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещен</h2>
          <p>Только преподаватели могут редактировать тесты.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>
            Курсы
          </button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Вопросы теста</span>
        </div>
        
        <h1 className={styles.title}>Вопросы теста</h1>
        <p className={styles.subtitle}>{test.title}</p>
      </div>

      <div className={styles.content}>
        <div className={styles.questionsList}>
          {questions.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>❓</div>
              <h3>Нет вопросов</h3>
              <p>Добавьте первый вопрос к тесту</p>
              <button onClick={handleAddQuestion} className={styles.addFirstBtn}>
                + Добавить вопрос
              </button>
            </div>
          ) : (
            <>
              <div className={styles.questionsHeader}>
                <h2>Вопросы ({questions.length})</h2>
                <button onClick={handleAddQuestion} className={styles.addBtn}>
                  + Добавить вопрос
                </button>
              </div>
              
              <div className={styles.questions}>
                {questions.map((question, index) => (
                  <div key={question.id} className={styles.questionCard}>
                    <div className={styles.questionHeader}>
                      <div className={styles.questionInfo}>
                        <span className={styles.questionNumber}>Вопрос {index + 1}</span>
                        <span className={styles.questionType}>
                          {questionTypes.find(t => t.value === question.type)?.icon} 
                          {questionTypes.find(t => t.value === question.type)?.label}
                        </span>
                        <span className={styles.questionPoints}>{question.points} баллов</span>
                      </div>
                      <div className={styles.questionActions}>
                        <button 
                          onClick={() => handleEditQuestion(question)}
                          className={styles.editBtn}
                        >
                          ✏️ Редактировать
                        </button>
                        <button 
                          onClick={() => handleDeleteQuestion(question.id!)}
                          className={styles.deleteBtn}
                        >
                          🗑️ Удалить
                        </button>
                      </div>
                    </div>
                    <div className={styles.questionText}>
                      {question.text || 'Текст вопроса не указан'}
                    </div>
                    {question.options && question.options.length > 0 && (
                      <div className={styles.questionOptions}>
                        <strong>Варианты ответов:</strong>
                        <ul>
                          {question.options.map((option, optIndex) => (
                            <li key={optIndex} className={styles.option}>
                              {option || `Вариант ${optIndex + 1}`}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {showAddQuestion && editingQuestion && (
          <QuestionEditor
            question={editingQuestion}
            questionTypes={questionTypes}
            onSave={handleSaveQuestion}
            onCancel={() => {
              setShowAddQuestion(false);
              setEditingQuestion(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

interface QuestionEditorProps {
  question: Question;
  questionTypes: Array<{ value: string; label: string; icon: string }>;
  onSave: () => void;
  onCancel: () => void;
}

const QuestionEditor: React.FC<QuestionEditorProps> = ({
  question,
  questionTypes,
  onSave,
  onCancel,
}) => {
  const [formData, setFormData] = useState<Question>(question);

  const handleChange = (field: keyof Question, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...(formData.options || [])];
    newOptions[index] = value;
    handleChange('options', newOptions);
  };

  const addOption = () => {
    const newOptions = [...(formData.options || []), ''];
    handleChange('options', newOptions);
  };

  const removeOption = (index: number) => {
    const newOptions = formData.options?.filter((_, i) => i !== index) || [];
    handleChange('options', newOptions);
  };

  const handleCorrectAnswerChange = (index: number, checked: boolean) => {
    const currentAnswers = formData.correctAnswers || [];
    if (checked) {
      handleChange('correctAnswers', [...currentAnswers, index]);
    } else {
      handleChange('correctAnswers', currentAnswers.filter(i => i !== index));
    }
  };

  const needsOptions = ['MULTIPLE_CHOICE', 'CHECKBOX', 'TILES', 'DRAG_MATCH', 'DRAG_SEQUENCE', 'SELECT_CORRECT'].includes(formData.type);

  return (
    <div className={styles.editorOverlay}>
      <div className={styles.editor}>
        <div className={styles.editorHeader}>
          <h3>{question.id ? 'Редактировать вопрос' : 'Добавить вопрос'}</h3>
          <button onClick={onCancel} className={styles.closeBtn}>✕</button>
        </div>

        <div className={styles.editorContent}>
          <div className={styles.field}>
            <label>Текст вопроса *</label>
            <textarea
              value={formData.text}
              onChange={(e) => handleChange('text', e.target.value)}
              className={styles.textarea}
              rows={3}
              placeholder="Введите текст вопроса"
            />
          </div>

          <div className={styles.field}>
            <label>Тип вопроса *</label>
            <select
              value={formData.type}
              onChange={(e) => handleChange('type', e.target.value)}
              className={styles.select}
            >
              {questionTypes.map(type => (
                <option key={type.value} value={type.value}>
                  {type.icon} {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label>Баллы за вопрос</label>
            <input
              type="number"
              value={formData.points}
              onChange={(e) => handleChange('points', parseInt(e.target.value) || 1)}
              className={styles.input}
              min="1"
            />
          </div>

          {needsOptions && (
            <div className={styles.field}>
              <label>Варианты ответов *</label>
              <div className={styles.optionsList}>
                {(formData.options || []).map((option, index) => (
                  <div key={index} className={styles.optionRow}>
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleOptionChange(index, e.target.value)}
                      className={styles.optionInput}
                      placeholder={`Вариант ${index + 1}`}
                    />
                    {formData.type === 'MULTIPLE_CHOICE' || formData.type === 'TRUE_FALSE' ? (
                      <label className={styles.radioLabel}>
                        <input
                          type="radio"
                          name="correctAnswer"
                          checked={formData.correctAnswers?.includes(index)}
                          onChange={() => handleChange('correctAnswers', [index])}
                        />
                        Правильный
                      </label>
                    ) : formData.type === 'CHECKBOX' ? (
                      <label className={styles.checkboxLabel}>
                        <input
                          type="checkbox"
                          checked={formData.correctAnswers?.includes(index)}
                          onChange={(e) => handleCorrectAnswerChange(index, e.target.checked)}
                        />
                        Правильный
                      </label>
                    ) : null}
                    <button
                      onClick={() => removeOption(index)}
                      className={styles.removeOptionBtn}
                      disabled={(formData.options?.length || 0) <= 2}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button onClick={addOption} className={styles.addOptionBtn}>
                  + Добавить вариант
                </button>
              </div>
            </div>
          )}

          <div className={styles.editorActions}>
            <button onClick={onCancel} className={styles.cancelBtn}>
              Отмена
            </button>
            <button 
              onClick={() => {
                Object.assign(question, formData);
                onSave();
              }}
              className={styles.saveBtn}
              disabled={!formData.text.trim()}
            >
              {question.id ? 'Сохранить' : 'Добавить'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestQuestionsPage;
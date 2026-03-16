import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as RadioGroup from '@radix-ui/react-radio-group';
import { Plus, Trash2, Save, ArrowLeft, Sparkles, GripVertical } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Textarea, Select, Badge } from '../../components/ui';
import styles from './CreateTestPage.module.css';

interface Question {
  id: string;
  text: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'TEXT';
  options: string[];
  correctAnswer: string;
}

export function CreateTestPage() {
  const navigate = useNavigate();
  const [testData, setTestData] = useState({
    title: '',
    description: '',
    timeLimit: '',
  });
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: '1',
      text: '',
      type: 'MULTIPLE_CHOICE',
      options: ['', '', '', ''],
      correctAnswer: '',
    },
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const typeOptions = [
    { value: 'MULTIPLE_CHOICE', label: 'Выбор ответа' },
    { value: 'TRUE_FALSE', label: 'Верно/Неверно' },
    { value: 'TEXT', label: 'Текстовый ответ' },
  ];

  const handleTestChange = (field: string, value: string) => {
    setTestData((prev) => ({ ...prev, [field]: value }));
  };

  const addQuestion = () => {
    const newId = String(questions.length + 1);
    setQuestions([
      ...questions,
      {
        id: newId,
        text: '',
        type: 'MULTIPLE_CHOICE',
        options: ['', '', '', ''],
        correctAnswer: '',
      },
    ]);
  };

  const removeQuestion = (questionId: string) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((q) => q.id !== questionId));
    }
  };

  const updateQuestion = (questionId: string, field: string, value: any) => {
    setQuestions(
      questions.map((q) => {
        if (q.id === questionId) {
          if (field === 'type') {
            // Сбрасываем опции при смене типа
            const newOptions = value === 'TRUE_FALSE' 
              ? ['Верно', 'Неверно']
              : value === 'TEXT'
                ? []
                : ['', '', '', ''];
            return { ...q, [field]: value, options: newOptions, correctAnswer: '' };
          }
          return { ...q, [field]: value };
        }
        return q;
      })
    );
  };

  const updateOption = (questionId: string, index: number, value: string) => {
    setQuestions(
      questions.map((q) => {
        if (q.id === questionId) {
          const newOptions = [...q.options];
          newOptions[index] = value;
          return { ...q, options: newOptions };
        }
        return q;
      })
    );
  };

  const handleAIGenerate = async () => {
    setIsGenerating(true);
    // Имитация AI-генерации
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    setQuestions([
      {
        id: '1',
        text: 'Какой тип данных возвращает функция len() в Python?',
        type: 'MULTIPLE_CHOICE',
        options: ['str', 'int', 'float', 'list'],
        correctAnswer: 'int',
      },
      {
        id: '2',
        text: 'Python является компилируемым языком программирования',
        type: 'TRUE_FALSE',
        options: ['Верно', 'Неверно'],
        correctAnswer: 'Неверно',
      },
      {
        id: '3',
        text: 'Объясните разницу между списком (list) и кортежем (tuple) в Python',
        type: 'TEXT',
        options: [],
        correctAnswer: '',
      },
    ]);
    setIsGenerating(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSaving(false);
    navigate(-1);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Button variant="ghost" onClick={() => navigate(-1)} leftIcon={<ArrowLeft size={18} />}>
          Назад
        </Button>
        <h1 className={styles.title}>Создание теста</h1>
        <div className={styles.headerActions}>
          <Button
            variant="secondary"
            onClick={handleAIGenerate}
            isLoading={isGenerating}
            leftIcon={<Sparkles size={18} />}
          >
            AI-генерация
          </Button>
          <Button onClick={handleSave} isLoading={isSaving} leftIcon={<Save size={18} />}>
            Сохранить
          </Button>
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.mainContent}>
          <Card variant="gradient" padding="lg">
            <CardHeader>
              <CardTitle>Основная информация</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.formGrid}>
                <Input
                  label="Название теста"
                  placeholder="Введите название теста"
                  value={testData.title}
                  onChange={(e) => handleTestChange('title', e.target.value)}
                />
                <div className={styles.row}>
                  <Textarea
                    label="Описание"
                    placeholder="Описание теста..."
                    value={testData.description}
                    onChange={(e) => handleTestChange('description', e.target.value)}
                    rows={3}
                  />
                  <Input
                    label="Время на прохождение (мин)"
                    type="number"
                    placeholder="15"
                    value={testData.timeLimit}
                    onChange={(e) => handleTestChange('timeLimit', e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className={styles.questionsSection}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Вопросы ({questions.length})</h2>
              <Button variant="secondary" onClick={addQuestion} leftIcon={<Plus size={18} />}>
                Добавить вопрос
              </Button>
            </div>

            {questions.map((question, index) => (
              <Card key={question.id} variant="default" padding="md" className={styles.questionCard}>
                <div className={styles.questionHeader}>
                  <div className={styles.questionGrip}>
                    <GripVertical size={18} />
                  </div>
                  <Badge variant="primary">Вопрос {index + 1}</Badge>
                  <Select
                    options={typeOptions}
                    value={question.type}
                    onValueChange={(value) => updateQuestion(question.id, 'type', value)}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeQuestion(question.id)}
                    disabled={questions.length === 1}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>

                <div className={styles.questionContent}>
                  <Textarea
                    label="Текст вопроса"
                    placeholder="Введите вопрос..."
                    value={question.text}
                    onChange={(e) => updateQuestion(question.id, 'text', e.target.value)}
                    rows={2}
                  />

                  {question.type !== 'TEXT' && (
                    <div className={styles.optionsSection}>
                      <label className={styles.optionsLabel}>Варианты ответа</label>
                      <RadioGroup.Root
                        value={question.correctAnswer}
                        onValueChange={(value) => updateQuestion(question.id, 'correctAnswer', value)}
                        className={styles.optionsGrid}
                      >
                        {question.options.map((option, optIndex) => (
                          <div key={optIndex} className={styles.optionItem}>
                            <RadioGroup.Item
                              value={option || `option-${optIndex}`}
                              className={styles.radioButton}
                              disabled={!option}
                            >
                              <RadioGroup.Indicator className={styles.radioIndicator} />
                            </RadioGroup.Item>
                            {question.type === 'TRUE_FALSE' ? (
                              <span className={styles.optionText}>{option}</span>
                            ) : (
                              <Input
                                placeholder={`Вариант ${optIndex + 1}`}
                                value={option}
                                onChange={(e) => updateOption(question.id, optIndex, e.target.value)}
                              />
                            )}
                          </div>
                        ))}
                      </RadioGroup.Root>
                      <p className={styles.optionHint}>
                        Выберите правильный ответ, отметив его слева
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        <aside className={styles.sidebar}>
          <Card variant="gradient" padding="md">
            <CardHeader>
              <CardTitle>AI-генерация вопросов</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={styles.aiDescription}>
                Используйте искусственный интеллект для автоматической генерации вопросов на основе содержимого урока.
              </p>
              <Button
                fullWidth
                onClick={handleAIGenerate}
                isLoading={isGenerating}
                leftIcon={<Sparkles size={18} />}
              >
                Сгенерировать вопросы
              </Button>
            </CardContent>
          </Card>

          <Card variant="default" padding="md">
            <CardHeader>
              <CardTitle>Статистика</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.stats}>
                <div className={styles.statItem}>
                  <span>Всего вопросов:</span>
                  <strong>{questions.length}</strong>
                </div>
                <div className={styles.statItem}>
                  <span>С выбором ответа:</span>
                  <strong>{questions.filter((q) => q.type === 'MULTIPLE_CHOICE').length}</strong>
                </div>
                <div className={styles.statItem}>
                  <span>Верно/Неверно:</span>
                  <strong>{questions.filter((q) => q.type === 'TRUE_FALSE').length}</strong>
                </div>
                <div className={styles.statItem}>
                  <span>Текстовых:</span>
                  <strong>{questions.filter((q) => q.type === 'TEXT').length}</strong>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}







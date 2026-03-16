import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, GripVertical, Save, ArrowLeft } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Textarea, Select } from '../../components/ui';
import styles from './CreateCoursePage.module.css';

interface Module {
  id: string;
  title: string;
  lessons: Lesson[];
}

interface Lesson {
  id: string;
  title: string;
  content: string;
}

export function CreateCoursePage() {
  const navigate = useNavigate();
  const [courseData, setCourseData] = useState({
    title: '',
    description: '',
    category: '',
    level: '',
  });
  const [modules, setModules] = useState<Module[]>([
    { id: '1', title: '', lessons: [{ id: '1-1', title: '', content: '' }] },
  ]);
  const [isSaving, setIsSaving] = useState(false);

  const categoryOptions = [
    { value: 'programming', label: 'Программирование' },
    { value: 'web', label: 'Веб-разработка' },
    { value: 'data-science', label: 'Data Science' },
    { value: 'devops', label: 'DevOps' },
    { value: 'design', label: 'Дизайн' },
  ];

  const levelOptions = [
    { value: 'beginner', label: 'Начинающий' },
    { value: 'intermediate', label: 'Средний' },
    { value: 'advanced', label: 'Продвинутый' },
  ];

  const handleCourseChange = (field: string, value: string) => {
    setCourseData((prev) => ({ ...prev, [field]: value }));
  };

  const addModule = () => {
    const newId = String(modules.length + 1);
    setModules([
      ...modules,
      { id: newId, title: '', lessons: [{ id: `${newId}-1`, title: '', content: '' }] },
    ]);
  };

  const removeModule = (moduleId: string) => {
    if (modules.length > 1) {
      setModules(modules.filter((m) => m.id !== moduleId));
    }
  };

  const updateModule = (moduleId: string, title: string) => {
    setModules(
      modules.map((m) => (m.id === moduleId ? { ...m, title } : m))
    );
  };

  const addLesson = (moduleId: string) => {
    setModules(
      modules.map((m) => {
        if (m.id === moduleId) {
          const newLessonId = `${moduleId}-${m.lessons.length + 1}`;
          return {
            ...m,
            lessons: [...m.lessons, { id: newLessonId, title: '', content: '' }],
          };
        }
        return m;
      })
    );
  };

  const removeLesson = (moduleId: string, lessonId: string) => {
    setModules(
      modules.map((m) => {
        if (m.id === moduleId && m.lessons.length > 1) {
          return {
            ...m,
            lessons: m.lessons.filter((l) => l.id !== lessonId),
          };
        }
        return m;
      })
    );
  };

  const updateLesson = (moduleId: string, lessonId: string, field: string, value: string) => {
    setModules(
      modules.map((m) => {
        if (m.id === moduleId) {
          return {
            ...m,
            lessons: m.lessons.map((l) =>
              l.id === lessonId ? { ...l, [field]: value } : l
            ),
          };
        }
        return m;
      })
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    // Имитация сохранения
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSaving(false);
    navigate('/my-courses');
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Button variant="ghost" onClick={() => navigate(-1)} leftIcon={<ArrowLeft size={18} />}>
          Назад
        </Button>
        <h1 className={styles.title}>Создание курса</h1>
        <Button onClick={handleSave} isLoading={isSaving} leftIcon={<Save size={18} />}>
          Сохранить курс
        </Button>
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
                  label="Название курса"
                  placeholder="Введите название курса"
                  value={courseData.title}
                  onChange={(e) => handleCourseChange('title', e.target.value)}
                />
                <div className={styles.row}>
                  <Select
                    label="Категория"
                    placeholder="Выберите категорию"
                    options={categoryOptions}
                    value={courseData.category}
                    onValueChange={(value) => handleCourseChange('category', value)}
                  />
                  <Select
                    label="Уровень сложности"
                    placeholder="Выберите уровень"
                    options={levelOptions}
                    value={courseData.level}
                    onValueChange={(value) => handleCourseChange('level', value)}
                  />
                </div>
                <Textarea
                  label="Описание курса"
                  placeholder="Опишите, чему научатся студенты..."
                  value={courseData.description}
                  onChange={(e) => handleCourseChange('description', e.target.value)}
                  rows={5}
                />
              </div>
            </CardContent>
          </Card>

          <div className={styles.modulesSection}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Модули и уроки</h2>
              <Button variant="secondary" onClick={addModule} leftIcon={<Plus size={18} />}>
                Добавить модуль
              </Button>
            </div>

            {modules.map((module, moduleIndex) => (
              <Card key={module.id} variant="default" padding="md" className={styles.moduleCard}>
                <div className={styles.moduleHeader}>
                  <div className={styles.moduleGrip}>
                    <GripVertical size={18} />
                  </div>
                  <div className={styles.moduleNumber}>Модуль {moduleIndex + 1}</div>
                  <Input
                    placeholder="Название модуля"
                    value={module.title}
                    onChange={(e) => updateModule(module.id, e.target.value)}
                    className={styles.moduleTitleInput}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeModule(module.id)}
                    disabled={modules.length === 1}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>

                <div className={styles.lessons}>
                  {module.lessons.map((lesson, lessonIndex) => (
                    <div key={lesson.id} className={styles.lessonItem}>
                      <div className={styles.lessonNumber}>{lessonIndex + 1}</div>
                      <div className={styles.lessonFields}>
                        <Input
                          placeholder="Название урока"
                          value={lesson.title}
                          onChange={(e) =>
                            updateLesson(module.id, lesson.id, 'title', e.target.value)
                          }
                        />
                        <Textarea
                          placeholder="Содержимое урока..."
                          value={lesson.content}
                          onChange={(e) =>
                            updateLesson(module.id, lesson.id, 'content', e.target.value)
                          }
                          rows={3}
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeLesson(module.id, lesson.id)}
                        disabled={module.lessons.length === 1}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  ))}
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => addLesson(module.id)}
                  leftIcon={<Plus size={16} />}
                  className={styles.addLessonBtn}
                >
                  Добавить урок
                </Button>
              </Card>
            ))}
          </div>
        </div>

        <aside className={styles.sidebar}>
          <Card variant="default" padding="md">
            <CardHeader>
              <CardTitle>Предпросмотр</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.preview}>
                <h3 className={styles.previewTitle}>
                  {courseData.title || 'Название курса'}
                </h3>
                <p className={styles.previewDescription}>
                  {courseData.description || 'Описание курса...'}
                </p>
                <div className={styles.previewStats}>
                  <span>{modules.length} модулей</span>
                  <span>
                    {modules.reduce((acc, m) => acc + m.lessons.length, 0)} уроков
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="gradient" padding="md">
            <CardHeader>
              <CardTitle>Советы</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className={styles.tips}>
                <li>Давайте курсу понятное и привлекательное название</li>
                <li>Разбивайте материал на небольшие логические модули</li>
                <li>Каждый урок должен иметь четкую цель</li>
                <li>Добавляйте практические задания</li>
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}







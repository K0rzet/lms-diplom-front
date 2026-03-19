import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Youtube from '@tiptap/extension-youtube';
import { useCallback, useEffect, useRef } from 'react';
import styles from './RichTextEditor.module.css';

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  onImageUpload?: (file: File) => Promise<string>;
}

const MenuBar = ({ editor, onImageUpload }: { editor: ReturnType<typeof useEditor>; onImageUpload?: (file: File) => Promise<string> }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!editor) return null;

  const handleImageUpload = useCallback(async () => {
    if (!onImageUpload) {
      const url = prompt('URL изображения:');
      if (url) editor.chain().focus().setImage({ src: url }).run();
      return;
    }
    fileInputRef.current?.click();
  }, [editor, onImageUpload]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImageUpload) return;
    try {
      const url = await onImageUpload(file);
      editor?.chain().focus().setImage({ src: url }).run();
    } catch { /* handled by caller */ }
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [editor, onImageUpload]);

  const addYoutube = useCallback(() => {
    const url = prompt('URL YouTube видео:');
    if (url) editor?.commands.setYoutubeVideo({ src: url });
  }, [editor]);

  return (
    <div className={styles.toolbar}>
      <div className={styles.toolGroup}>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={`${styles.toolBtn} ${editor.isActive('heading', { level: 1 }) ? styles.active : ''}`} title="Заголовок 1">H1</button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={`${styles.toolBtn} ${editor.isActive('heading', { level: 2 }) ? styles.active : ''}`} title="Заголовок 2">H2</button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={`${styles.toolBtn} ${editor.isActive('heading', { level: 3 }) ? styles.active : ''}`} title="Заголовок 3">H3</button>
      </div>
      <div className={styles.separator} />
      <div className={styles.toolGroup}>
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={`${styles.toolBtn} ${editor.isActive('bold') ? styles.active : ''}`} title="Жирный"><b>B</b></button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={`${styles.toolBtn} ${editor.isActive('italic') ? styles.active : ''}`} title="Курсив"><i>I</i></button>
        <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} className={`${styles.toolBtn} ${editor.isActive('strike') ? styles.active : ''}`} title="Зачёркнутый"><s>S</s></button>
      </div>
      <div className={styles.separator} />
      <div className={styles.toolGroup}>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={`${styles.toolBtn} ${editor.isActive('bulletList') ? styles.active : ''}`} title="Маркированный список">• —</button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`${styles.toolBtn} ${editor.isActive('orderedList') ? styles.active : ''}`} title="Нумерованный список">1.</button>
      </div>
      <div className={styles.separator} />
      <div className={styles.toolGroup}>
        <button type="button" onClick={() => editor.chain().focus().toggleCodeBlock().run()} className={`${styles.toolBtn} ${editor.isActive('codeBlock') ? styles.active : ''}`} title="Блок кода">&lt;/&gt;</button>
        <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={`${styles.toolBtn} ${editor.isActive('blockquote') ? styles.active : ''}`} title="Цитата">"</button>
        <button type="button" onClick={() => editor.chain().focus().setHorizontalRule().run()} className={styles.toolBtn} title="Линия">—</button>
      </div>
      <div className={styles.separator} />
      <div className={styles.toolGroup}>
        <button type="button" onClick={handleImageUpload} className={styles.toolBtn} title="Вставить изображение">🖼</button>
        <button type="button" onClick={addYoutube} className={styles.toolBtn} title="YouTube видео">▶</button>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
      </div>
    </div>
  );
};

const RichTextEditor: React.FC<RichTextEditorProps> = ({ content, onChange, placeholder, onImageUpload }) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder: placeholder || 'Начните вводить содержание урока...' }),
      Youtube.configure({ inline: false, ccLanguage: 'ru' }),
    ],
    content,
    onUpdate: ({ editor: e }) => {
      onChange(e.getHTML());
    },
  });

  useEffect(() => {
    if (editor && content && editor.getHTML() !== content) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  return (
    <div className={styles.editor}>
      <MenuBar editor={editor} onImageUpload={onImageUpload} />
      <EditorContent editor={editor} className={styles.editorContent} />
    </div>
  );
};

export default RichTextEditor;

import { Node, mergeAttributes, type CommandProps } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type ImageAttrs = {
  src?: string | null;
  alt?: string | null;
  title?: string | null;
  width?: number | string | null;
};

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    image: {
      setImage: (options: { src: string; alt?: string; title?: string; width?: number }) => ReturnType;
    };
  }
}

const ResizableImageNode = ({ node, updateAttributes, selected }: ReactNodeViewProps) => {
  const { src, alt, title, width } = node.attrs as ImageAttrs;
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentWidth, setCurrentWidth] = useState<number | null>(null);
  const dragWidthRef = useRef(0);

  useEffect(() => {
    if (width) {
      const num = typeof width === 'string' ? parseInt(width, 10) : width;
      if (!isNaN(num)) setCurrentWidth(num);
    }
  }, [width]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const img = containerRef.current?.querySelector('img');
    if (!img) return;

    const startX = e.clientX;
    const startWidth = img.offsetWidth;
    dragWidthRef.current = startWidth;

    const onMouseMove = (ev: MouseEvent) => {
      const newWidth = Math.max(100, startWidth + (ev.clientX - startX));
      dragWidthRef.current = newWidth;
      setCurrentWidth(newWidth);
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      updateAttributes({ width: dragWidthRef.current });
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [updateAttributes]);

  const presetWidths = [
    { label: '25%', action: () => applyPercent(25) },
    { label: '50%', action: () => applyPercent(50) },
    { label: '75%', action: () => applyPercent(75) },
    { label: '100%', action: () => applyPercent(100) },
  ];

  const applyPercent = (pct: number) => {
    const container = containerRef.current?.parentElement;
    if (!container) return;
    const parentWidth = container.offsetWidth;
    const newWidth = Math.round(parentWidth * pct / 100);
    setCurrentWidth(newWidth);
    updateAttributes({ width: newWidth });
  };

  const imgStyle: React.CSSProperties = {
    width: currentWidth ? `${currentWidth}px` : undefined,
    maxWidth: '100%',
    height: 'auto',
    display: 'block',
    borderRadius: '8px',
  };

  return (
    <NodeViewWrapper className="resizable-image-wrapper">
      <div
        ref={containerRef}
        className={`resizable-image-container ${selected ? 'selected' : ''}`}
        style={{ display: 'inline-block', position: 'relative', maxWidth: '100%' }}
      >
        <img
          src={src ?? ''}
          alt={alt || ''}
          title={title || ''}
          style={imgStyle}
          draggable={false}
        />
        {selected && (
          <>
            <div className="resize-handle resize-handle-right" onMouseDown={handleMouseDown} />
            <div className="resize-toolbar">
              {presetWidths.map((p) => (
                <button key={p.label} type="button" onClick={p.action} className="resize-preset-btn">
                  {p.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </NodeViewWrapper>
  );
};

export const ResizableImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      title: { default: null },
      width: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'img[src]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const attrs = { ...HTMLAttributes };
    if (attrs.width) {
      attrs.style = `width: ${attrs.width}px; max-width: 100%; height: auto;`;
    }
    return ['img', mergeAttributes(attrs)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageNode);
  },

  addCommands() {
    return {
      setImage:
        (options: { src: string; alt?: string; title?: string; width?: number }) =>
        ({ commands }: CommandProps): boolean =>
          commands.insertContent({
            type: this.name,
            attrs: options,
          }),
    };
  },
});

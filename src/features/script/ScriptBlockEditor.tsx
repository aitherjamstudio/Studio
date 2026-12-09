import React, { useEffect } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { FontSizeExtension } from './FontSizeExtension';
import type { ScriptBlock } from '../../models/types';

interface ScriptBlockEditorProps {
  block: ScriptBlock;
  fontSize: number;
  placeholder: string;
  onFocusEditor: (editor: Editor, blockId: string) => void;
  onChangeContent: (blockId: string, html: string, plainText: string) => void;
}

export const ScriptBlockEditor: React.FC<ScriptBlockEditorProps> = ({
  block,
  fontSize,
  placeholder,
  onFocusEditor,
  onChangeContent,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      TextStyle,
      Color,
      FontSizeExtension,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: block.contentHtml,
    onFocus({ editor: ed }) {
      onFocusEditor(ed, block.id);
    },
    onUpdate({ editor: ed }) {
      onChangeContent(block.id, ed.getHTML(), ed.getText());
    },
  });

  // Sync external updates (e.g., after JSON import or project switch)
  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== block.contentHtml && !editor.isFocused) {
      editor.commands.setContent(block.contentHtml, { emitUpdate: false });
    }
  }, [block.contentHtml, editor]);

  return (
    <div
      className={`block-body block-type-${block.type}`}
      style={{ fontSize: `${fontSize}px` }}
    >
      <EditorContent editor={editor} />
    </div>
  );
};

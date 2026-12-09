import React, { useEffect, useRef } from 'react';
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
  autoFocus?: boolean;
  onAutoFocused?: () => void;
  onFocusEditor: (editor: Editor, blockId: string) => void;
  onChangeContent: (blockId: string, html: string, plainText: string) => void;
  onEnterNewBlock: (blockId: string) => void;
  onBackspaceEmpty?: (blockId: string) => void;
}

export const ScriptBlockEditor: React.FC<ScriptBlockEditorProps> = ({
  block,
  fontSize,
  placeholder,
  autoFocus = false,
  onAutoFocused,
  onFocusEditor,
  onChangeContent,
  onEnterNewBlock,
  onBackspaceEmpty,
}) => {
  const onEnterRef = useRef(onEnterNewBlock);
  const onBackspaceRef = useRef(onBackspaceEmpty);
  const blockIdRef = useRef(block.id);

  useEffect(() => {
    onEnterRef.current = onEnterNewBlock;
    onBackspaceRef.current = onBackspaceEmpty;
    blockIdRef.current = block.id;
  }, [onEnterNewBlock, onBackspaceEmpty, block.id]);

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
    editorProps: {
      handleKeyDown(view, event) {
        if (event.key === 'Enter' && !event.shiftKey) {
          // Keep normal Enter behavior inside bullet/ordered lists
          const inList =
            view.state.selection.$from.node(-1)?.type.name === 'listItem';
          if (!inList) {
            event.preventDefault();
            onEnterRef.current(blockIdRef.current);
            return true;
          }
        }
        if (event.key === 'Backspace') {
          const text = view.state.doc.textContent;
          if (text.length === 0 && onBackspaceRef.current) {
            event.preventDefault();
            onBackspaceRef.current(blockIdRef.current);
            return true;
          }
        }
        return false;
      },
    },
    onFocus({ editor: ed }) {
      onFocusEditor(ed, block.id);
    },
    onUpdate({ editor: ed }) {
      onChangeContent(block.id, ed.getHTML(), ed.getText());
    },
  });

  useEffect(() => {
    if (!editor || !autoFocus) return;
    editor.commands.focus('end');
    onAutoFocused?.();
  }, [editor, autoFocus, onAutoFocused]);

  // Sync external updates (e.g., after JSON import or real-time Firestore sync)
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

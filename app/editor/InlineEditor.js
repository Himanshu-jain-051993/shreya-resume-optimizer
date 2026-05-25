'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Bold from '@tiptap/extension-bold';
import { useEffect } from 'react';

export default function InlineEditor({ initialContent, onSave, onCancel, targetRange }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({}),
      Bold,
    ],
    content: initialContent,
    autofocus: 'end',
  });

  useEffect(() => {
    if (editor && initialContent !== editor.getHTML()) {
      editor.commands.setContent(initialContent);
    }
  }, [initialContent, editor]);

  if (!editor) return null;

  // Calculate word count in real-time
  const text = editor.getText();
  const wordCount = text.trim() === '' ? 0 : text.trim().split(/\s+/).filter(Boolean).length;
  
  let isOptimal = true;
  if (targetRange) {
    isOptimal = wordCount >= targetRange[0] && wordCount <= targetRange[1];
  }

  return (
    <div className="w-full border border-slate-200 rounded-xl p-3 bg-white shadow-md transition-all duration-200">
      <EditorContent 
        editor={editor} 
        className="min-h-[60px] px-3 py-2 border border-slate-100 rounded-lg text-slate-800 focus:outline-none" 
      />
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
        {targetRange ? (
          <span className={`text-[10px] font-semibold ${isOptimal ? 'text-emerald-600' : 'text-amber-600'}`}>
            Word Count: {wordCount} (Target: {targetRange[0]}-{targetRange[1]})
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">
            Word Count: {wordCount}
          </span>
        )}
        <div className="flex space-x-2">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(editor.getHTML())}
            className="px-3.5 py-1.5 text-xs bg-[#4242a1] text-white font-semibold rounded-lg hover:bg-[#343482] transition shadow-md shadow-[#4242a1]/10"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

// A deliberately simple rich-text editor: bold, italic, heading, bullets, links.
// Uses the browser's built-in editing (contentEditable), so there is nothing heavy to install.
import { useEffect, useRef } from "react";

type Props = { initialHtml: string; onChange: (html: string) => void; disabled?: boolean };

export default function RichEditor({ initialHtml, onChange, disabled }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Set the starting content once. After that the editor owns its content.
  useEffect(() => {
    if (ref.current) ref.current.innerHTML = initialHtml;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const run = (cmd: string, value?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, value);
    onChange(ref.current?.innerHTML ?? "");
  };

  const addLink = () => {
    const url = window.prompt("Link address (starting with https://)");
    if (url && /^(https?:\/\/|mailto:)/i.test(url.trim())) run("createLink", url.trim());
  };

  // onMouseDown + preventDefault keeps the text selection while clicking toolbar buttons.
  const Btn = ({ label, title, onClick }: { label: string; title: string; onClick: () => void }) => (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-sm hover:bg-slate-100 disabled:opacity-40"
    >
      {label}
    </button>
  );

  return (
    <div className="rounded-lg border border-slate-300 bg-white">
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50 p-2">
        <Btn label="B" title="Bold" onClick={() => run("bold")} />
        <Btn label="I" title="Italic" onClick={() => run("italic")} />
        <Btn label="Heading" title="Heading" onClick={() => run("formatBlock", "h2")} />
        <Btn label="Text" title="Normal paragraph" onClick={() => run("formatBlock", "p")} />
        <Btn label="• List" title="Bullet list" onClick={() => run("insertUnorderedList")} />
        <Btn label="Link" title="Add a link" onClick={addLink} />
        <Btn label="{{first_name}}" title="Insert the person's first name" onClick={() => run("insertText", "{{first_name}}")} />
      </div>
      <div
        ref={ref}
        contentEditable={!disabled}
        suppressContentEditableWarning
        onInput={() => onChange(ref.current?.innerHTML ?? "")}
        className="min-h-[260px] p-3 text-[15px] leading-relaxed focus:outline-none [&_a]:text-brand-600 [&_a]:underline [&_h2]:my-2 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_p]:my-2 [&_ul]:list-disc"
      />
    </div>
  );
}

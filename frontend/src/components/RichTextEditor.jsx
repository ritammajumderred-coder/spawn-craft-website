import { useRef } from "react";
import { Bold, Italic, List, ListOrdered, Heading2, Link2, Table } from "lucide-react";

export const RichTextEditor = ({ value, onChange, placeholder = "Write description…" }) => {
  const ref = useRef(null);

  const exec = (cmd, arg = null) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    onChange(ref.current?.innerHTML || "");
  };

  const addLink = () => {
    const url = window.prompt("Link URL:");
    if (url) exec("createLink", url);
  };

  const addTable = () => {
    exec("insertHTML", "<table><tr><th>Header</th><th>Header</th></tr><tr><td>Cell</td><td>Cell</td></tr></table><p></p>");
  };

  const tools = [
    [Heading2, () => exec("formatBlock", "<h2>"), "Heading"],
    [Bold, () => exec("bold"), "Bold"],
    [Italic, () => exec("italic"), "Italic"],
    [List, () => exec("insertUnorderedList"), "Bullets"],
    [ListOrdered, () => exec("insertOrderedList"), "Numbered"],
    [Link2, addLink, "Link"],
    [Table, addTable, "Table"],
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-[#DCD7CB] bg-white">
      <div className="flex flex-wrap gap-1 border-b border-[#EBE8DF] bg-[#F5F2EA] p-1.5">
        {tools.map(([Icon, fn, title]) => (
          <button key={title} type="button" onClick={fn} title={title} data-testid={`rte-${title.toLowerCase()}`}
            className="rounded p-1.5 text-[#4A3728] transition-colors hover:bg-[#EBE8DF]">
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning data-testid="rte-editor"
        className="rte-area rich-content min-h-[160px] p-3 text-sm outline-none"
        data-placeholder={placeholder}
        onInput={() => onChange(ref.current?.innerHTML || "")}
        dangerouslySetInnerHTML={{ __html: value || "" }} />
    </div>
  );
};

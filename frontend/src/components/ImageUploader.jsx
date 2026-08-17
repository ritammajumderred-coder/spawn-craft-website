import { useRef, useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { api, apiError } from "../lib/api";
import { toast } from "sonner";

export const ImageUploader = ({ onUploaded, label = "Upload Image", testId = "image-upload", endpoint = "/admin/upload" }) => {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const handle = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const { data } = await api.post(endpoint, fd, { headers: { "Content-Type": "multipart/form-data" } });
        onUploaded(data.url, file.name);
      }
      toast.success("Image uploaded");
    } catch (err) { toast.error(apiError(err)); } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handle} data-testid={`${testId}-input`} />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} data-testid={`${testId}-btn`}
        className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[#4A3728] px-4 py-2 text-xs font-bold text-[#4A3728] transition-colors hover:bg-[#EBE8DF] disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {busy ? "Uploading…" : label}
      </button>
    </>
  );
};

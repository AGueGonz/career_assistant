import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";

interface AddCompanyFormProps {
  onAdd: (name: string, url?: string) => Promise<void>;
  isAdding: boolean;
}

export function AddCompanyForm({ onAdd, isAdding }: AddCompanyFormProps) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onAdd(name.trim(), url.trim() || undefined);
    setName("");
    setUrl("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/25 p-5"
      style={{
        background: "var(--glass-bg)",
        backdropFilter: "blur(var(--glass-blur))",
        boxShadow: "var(--glass-shadow)",
      }}
    >
      <h3 className="mb-4 text-sm font-medium">Track a Company</h3>
      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Company Name
          </label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Anthropic"
            className="bg-white/40"
            required
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Careers Page URL (optional)
          </label>
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://company.com/careers"
            className="bg-white/40"
            type="url"
          />
        </div>
        <Button type="submit" disabled={isAdding || !name.trim()} className="w-full gap-1">
          {isAdding ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Plus size={14} />
          )}
          Track Company
        </Button>
      </div>
    </form>
  );
}

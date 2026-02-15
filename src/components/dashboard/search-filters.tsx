import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Loader2 } from "lucide-react";

interface SearchFiltersProps {
  onSearch: (params: {
    query?: string;
    location?: string;
    remote_only?: boolean;
  }) => void;
  isSearching: boolean;
}

export function SearchFilters({ onSearch, isSearching }: SearchFiltersProps) {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      query: query || undefined,
      location: location || undefined,
      remote_only: remoteOnly || undefined,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-white/25 p-4"
      style={{
        background: "var(--glass-bg)",
        backdropFilter: "blur(var(--glass-blur))",
        boxShadow: "var(--glass-shadow)",
      }}
    >
      <div className="min-w-[200px] flex-1">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          Search Jobs
        </label>
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. ML Engineer, React Developer"
            className="bg-white/40 pl-9"
          />
        </div>
      </div>
      <div className="min-w-[160px]">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          Location
        </label>
        <div className="relative">
          <MapPin
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City or Remote"
            className="bg-white/40 pl-9"
          />
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-white/30 px-3 py-2 text-xs">
        <input
          type="checkbox"
          checked={remoteOnly}
          onChange={(e) => setRemoteOnly(e.target.checked)}
          className="rounded"
        />
        Remote only
      </label>
      <Button type="submit" disabled={isSearching} className="gap-1">
        {isSearching ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Search size={14} />
        )}
        Search
      </Button>
    </form>
  );
}

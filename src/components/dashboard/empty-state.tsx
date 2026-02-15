import { Briefcase, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface EmptyStateProps {
  hasProfile: boolean;
  onSearch?: () => void;
}

export function EmptyState({ hasProfile, onSearch }: EmptyStateProps) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-foreground/5">
        {hasProfile ? (
          <Search size={28} className="text-muted-foreground" />
        ) : (
          <Briefcase size={28} className="text-muted-foreground" />
        )}
      </div>
      <h3 className="mb-2 text-lg font-medium">
        {hasProfile ? "No matches yet" : "Complete your profile first"}
      </h3>
      <p className="mb-6 max-w-sm text-center text-sm text-muted-foreground">
        {hasProfile
          ? "Search for jobs above or we'll automatically find matches based on your profile."
          : "We need to know your preferences to find the best job matches for you."}
      </p>
      <Button
        onClick={hasProfile ? onSearch : () => navigate("/profile")}
        className="gap-2"
      >
        {hasProfile ? (
          <>
            <Search size={14} />
            Find Jobs
          </>
        ) : (
          "Complete Profile"
        )}
      </Button>
    </div>
  );
}

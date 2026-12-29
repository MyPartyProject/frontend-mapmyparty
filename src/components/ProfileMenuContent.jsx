import { Loader2, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { getInitials } from "@/utils/userInitials";

export function AccountIdentity({ user }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl bg-muted/60 p-3">
      <Avatar aria-hidden="true" className="h-8 w-8">
        <AvatarImage src={user?.avatar} alt="" />
        <AvatarFallback className="profile-initials">{getInitials(user?.name, user?.email)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">{user?.name || user?.email || "Account"}</p>
        {user?.name && user?.email && <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>}
      </div>
    </div>
  );
}

const rowClass = "min-h-10 cursor-pointer gap-3 rounded-lg px-3 text-sm focus:bg-muted focus:text-foreground";

export default function ProfileMenuContent({ user, actions, onLogout, isLoggingOut }) {
  return (
    <DropdownMenuContent align="end" sideOffset={8} collisionPadding={8}
      aria-label="Account menu" className="w-64 max-w-[calc(100vw-1rem)] rounded-2xl border-border/50 bg-card p-1.5 text-foreground shadow-lg">
      <DropdownMenuLabel className="mb-1.5 p-0"><AccountIdentity user={user} /></DropdownMenuLabel>
      {actions.map(({ label, icon: Icon, onSelect }) => (
        <DropdownMenuItem key={label} onSelect={onSelect} className={rowClass}>
          <Icon aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
          {label}
        </DropdownMenuItem>
      ))}
      <DropdownMenuItem onSelect={onLogout} disabled={isLoggingOut} className={`${rowClass} mt-1.5 text-muted-foreground`}>
        {isLoggingOut ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <LogOut aria-hidden="true" className="h-4 w-4" />}
        {isLoggingOut ? "Logging out…" : "Log out"}
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

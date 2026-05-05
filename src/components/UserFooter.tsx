import { Settings, LogOut, Edit } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { EditProfileDialog } from "./modals/EditProfileDialog";
import { signOut } from "@/store/middleware/authMiddleware";

export const UserFooter: React.FC<{ className?: string }> = ({ className }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut(dispatch);
    navigate("/login", { replace: true });
  };

  return (
    <div className={`w-full h-14 bg-server-bg px-2 flex items-center justify-between ${className || ""}`}>
      <div className="flex items-center gap-2">
        {user?.avatar ? (
          <img src={user.avatar} alt={user.username || "User"} className="w-8 h-8 rounded-full object-cover border border-border" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-semibold text-white">
            {user?.username?.[0]?.toUpperCase() || "U"}
          </div>
        )}
        <div>
          <div className="text-sm font-semibold text-foreground">{user?.username || "User"}</div>
          <div className="text-xs text-muted-foreground">
            #{user?.id?.slice(0, 8).toUpperCase() || "0000"}
          </div>
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="p-1 rounded hover:bg-hover transition-colors" title="Settings">
            <Settings className="w-4 h-4 text-muted-foreground hover:text-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56 mb-6 bg-[#2f3136] text-[#dcddde] border-[#4f545c] rounded-md" align="end" side="top" sideOffset={0}>
          <DropdownMenuItem
            onClick={() => setEditProfileOpen(true)}
            className="hover:bg-[#5865f2] hover:text-white focus:bg-[#5865f2] focus:text-white cursor-pointer flex items-center gap-2"
          >
            <Edit className="w-4 h-4" /> Edit Profile
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-[#4f545c]" />
          <DropdownMenuItem
            onClick={handleSignOut}
            className="hover:bg-[#f04747] hover:text-white focus:bg-[#f04747] focus:text-white cursor-pointer text-[#f04747] flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditProfileDialog open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
    </div>
  );
};

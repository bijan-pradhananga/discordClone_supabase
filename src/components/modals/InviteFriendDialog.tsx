import { useState, useEffect, useCallback, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { searchFriends, clearFriendSearch } from "@/store/slices/friendsSlice";
import { fetchServers, inviteUserToServer } from "@/store/slices/serversSlice";
import { useToast } from "@/hooks/use-toast";

interface InviteFriendDialogProps {
  open: boolean;
  onClose: () => void;
  serverId: string;
}

export const InviteFriendDialog = ({
  open,
  onClose,
  serverId,
}: InviteFriendDialogProps) => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const { searchResults: friends, loading } = useAppSelector(
    (state) => state.friends
  );

  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  const debounce = useCallback((callback: () => void, delay: number) => {
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(callback, delay);
  }, []);

  useEffect(() => {
    if (open) {
      dispatch(clearFriendSearch());
      setSearch("");
    }
  }, [dispatch, open]);

  useEffect(() => {
    if (open && search.trim()) {
      debounce(() => {
        dispatch(searchFriends(search));
      }, 300);
    }

    return () => {
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, [dispatch, search, open, debounce]);

  const handleInvite = async (userId: string) => {
    try {
      await dispatch(inviteUserToServer({ serverId, userId })).unwrap();
      dispatch(fetchServers());
      toast({
        title: "Invitation sent!",
        description: "Friend has been invited successfully.",
      });
    } catch (err: any) {
      toast({
        title: "Invite failed",
        description: err || "Could not invite friend.",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    setSearch("");
    dispatch(clearFriendSearch());
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-md w-[95vw] bg-[#2f3136] text-[#dcddde] border-none rounded-xl p-5 sm:p-6 shadow-2xl"
        aria-describedby="invite-friend-desc"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white text-center">
            Invite to Server
          </DialogTitle>
          <p
            id="invite-friend-desc"
            className="text-sm text-[#b9bbbe] text-center mt-1"
          >
            Search your friends to invite them to this server.
          </p>
        </DialogHeader>

        <div className="mt-5 space-y-5">
          {/* Search Input */}
          <div className="relative">
            <Input
              placeholder="Search friends..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-12 bg-[#202225] border-none text-[#dcddde] placeholder:text-[#72767d] text-base rounded-lg px-4 pr-10 focus:ring-2 focus:ring-[#5865f2] transition-all"
              autoFocus
            />
            {loading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-5 h-5 bg-[#5865f2] rounded-full animate-pulse" />
              </div>
            )}
          </div>

          {/* Results */}
          <div className="max-h-72 overflow-y-auto space-y-2 py-1">
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 bg-[#36393f] rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-11 h-11 rounded-full bg-[#2a2d31]" />
                      <Skeleton className="h-5 w-28 bg-[#2a2d31] rounded" />
                    </div>
                    <Skeleton className="h-9 w-20 rounded-md bg-[#2a2d31]" />
                  </div>
                ))}
              </div>
            ) : friends.length > 0 ? (
              friends.map((friend) => (
                <div
                  key={friend.id}
                  className="flex items-center justify-between p-3 bg-[#36393f] rounded-lg hover:bg-[#40444b] transition-all duration-200 group"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="w-11 h-11 ring-2 ring-transparent group-hover:ring-[#5865f2] transition-all">
                      <AvatarImage
                        src={friend.avatar || undefined}
                        alt={friend.username}
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-[#5865f2] text-white text-sm font-semibold">
                        {friend.username[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-[#dcddde]">
                        {friend.username}
                      </p>
                      <p className="text-xs text-[#72767d]">Click to invite</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleInvite(friend.id)}
                    className="bg-[#5865f2] hover:bg-[#4752c4] text-white font-medium text-sm px-4 py-1.5 rounded-md transition-all"
                  >
                    Invite
                  </Button>
                </div>
              ))
            ) : (
              <div className="text-center">
                <p className="text-[#72767d] text-sm">
                  {search.trim()
                    ? "No friends found matching your search."
                    : "Type a name to search your friends."}
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Circle, Bell, Check, X } from "lucide-react";
import { UserFooter } from "./UserFooter";
import {
  getFriends,
  getFriendRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  addIncomingFriendRequest,
  FriendRequest,
  Friend,
} from "@/store/slices/friendsSlice";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AddFriendDialog } from "./modals/AddFriendsDialog";
import { useToast } from "@/hooks/use-toast";
import { ActiveView } from "@/pages/Index";
import { supabase } from "@/lib/supabase";

interface DMSidebarProps {
  onSelectUser: (userId: string) => void;
  activeView: ActiveView;
  onSelect: (view: ActiveView) => void;
}

interface DMHeaderProps {
  showRequests: boolean;
  setShowRequests: (value: boolean) => void;
  setShowAddFriend: (value: boolean) => void;
  requestCount: number;
}

export const DMSidebar = ({ onSelect, onSelectUser, activeView }: DMSidebarProps) => {
  const dispatch = useAppDispatch();
  const { friends, requests, loading } = useAppSelector((state) => state.friends);
  const user = useAppSelector((state) => state.auth.user);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    dispatch(getFriends());
    dispatch(getFriendRequests());
  }, [dispatch]);

  // Realtime: new incoming friend requests
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`friend-requests:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'friend_requests',
          filter: `to_user_id=eq.${user.id}`,
        },
        async (payload) => {
          const { data: fromUser } = await supabase
            .from('users')
            .select('id, username, avatar')
            .eq('id', payload.new.from_user_id)
            .single();

          if (fromUser) {
            const req: FriendRequest = {
              id: payload.new.id,
              from: fromUser as Friend,
              to: { id: user.id, username: user.username, avatar: user.avatar || '' },
              status: 'pending',
            };
            dispatch(addIncomingFriendRequest(req));
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, dispatch]);

  const handleAccept = async (fromUserId: string) => {
    try {
      await dispatch(acceptFriendRequest(fromUserId)).unwrap();
      dispatch(getFriends());
      dispatch(getFriendRequests());
      toast({ title: "Friend Request Accepted", description: "You are now friends!" });
    } catch (err: any) {
      toast({ title: "Could not accept request", description: err || "Something went wrong.", variant: "destructive" });
    }
  };

  const handleReject = async (fromUserId: string) => {
    try {
      await dispatch(rejectFriendRequest(fromUserId)).unwrap();
      dispatch(getFriendRequests());
      toast({ title: "Friend Request Rejected", description: "You have rejected the friend request." });
    } catch (err: any) {
      toast({ title: "Could not reject request", description: err || "Something went wrong.", variant: "destructive" });
    }
  };

  return (
    <div
      className={`w-full md:w-60 bg-channel-bg flex flex-col md:flex
        ${activeView === "sidebar" ? "flex" : "hidden"}`}
    >
      <DMHeader
        showRequests={showRequests}
        setShowRequests={setShowRequests}
        setShowAddFriend={setShowAddFriend}
        requestCount={requests.length}
      />

      <ScrollArea className="flex-1">
        {loading ? (
          <p className="text-xs text-muted-foreground px-2 py-4">Loading...</p>
        ) : showRequests ? (
          <FriendRequestsList
            requests={requests}
            onAccept={handleAccept}
            onReject={handleReject}
          />
        ) : (
          <FriendsList friends={friends} onSelect={onSelect} onSelectUser={onSelectUser} />
        )}
      </ScrollArea>

      <AddFriendDialog open={showAddFriend} onClose={() => setShowAddFriend(false)} />
      <UserFooter />
    </div>
  );
};

const DMHeader: React.FC<DMHeaderProps> = ({
  showRequests,
  setShowRequests,
  setShowAddFriend,
  requestCount,
}) => (
  <div className="h-12 px-4 flex items-center justify-between border-b border-border">
    <span className="font-semibold text-foreground">
      {showRequests ? "Friend Requests" : "Direct Messages"}
    </span>
    <div className="flex items-center gap-2">
      <div className="relative cursor-pointer" onClick={() => setShowRequests(!showRequests)}>
        <Bell className="w-5 h-5 text-muted-foreground hover:text-foreground" />
        {requestCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">
            {requestCount}
          </span>
        )}
      </div>
      <Plus
        className="w-5 h-5 text-muted-foreground hover:text-foreground cursor-pointer"
        onClick={() => setShowAddFriend(true)}
      />
    </div>
  </div>
);

interface FriendRequestsListProps {
  requests: FriendRequest[];
  onAccept: (fromUserId: string) => void;
  onReject: (fromUserId: string) => void;
}

const FriendRequestsList: React.FC<FriendRequestsListProps> = ({ requests, onAccept, onReject }) => (
  <div className="p-2 space-y-1">
    {requests.length > 0 ? (
      requests.map((req) => (
        <div
          key={req.id}
          className="flex items-center justify-between px-2 py-2 bg-muted/10 rounded-md"
        >
          <div className="flex items-center gap-2">
            {req.from?.avatar ? (
              <img
                src={req.from.avatar}
                alt={req.from.username || "User"}
                className="w-8 h-8 rounded-full object-cover border border-border"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-semibold text-white">
                {req.from?.username?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <span className="text-sm font-medium">{req.from?.username || "User"}</span>
          </div>
          <div className="flex gap-2">
            <Button
              size="extra-sm"
              className="bg-green-500 hover:bg-green-600 text-white rounded-md flex items-center justify-center"
              onClick={() => onAccept(req.from.id)}
            >
              <Check className="w-2 h-2" />
            </Button>
            <Button
              size="extra-sm"
              className="bg-red-500 hover:bg-red-600 text-white rounded-md flex items-center justify-center"
              onClick={() => onReject(req.from.id)}
            >
              <X className="w-2 h-2" />
            </Button>
          </div>
        </div>
      ))
    ) : (
      <p className="text-xs text-muted-foreground px-2 py-4">No pending friend requests.</p>
    )}
  </div>
);

interface FriendsListProps {
  friends: Friend[];
  onSelectUser: (path: string) => void;
  onSelect: (view: ActiveView) => void;
}

const FriendsList: React.FC<FriendsListProps> = ({ friends, onSelect, onSelectUser }) => (
  <div className="p-2 space-y-1">
    {friends.length > 0 ? (
      friends.map((friend) => (
        <button
          key={friend.id}
          onClick={() => {
            onSelect("chat");
            onSelectUser(friend.id);
          }}
          className={cn(
            "w-full flex items-center gap-3 px-2 py-2 rounded-md transition-colors",
            "text-muted-foreground hover:bg-hover hover:text-foreground"
          )}
        >
          <div className="relative w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold bg-primary">
            {friend.avatar ? (
              <img
                src={friend.avatar}
                alt={friend.username || "User"}
                className="w-8 h-8 rounded-full object-cover border border-border"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-xs font-semibold text-white">
                {friend.username?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <Circle
              className="absolute bottom-0 right-0 w-2.5 h-2.5 text-green-500 fill-green-500"
              stroke="none"
            />
          </div>
          <span className="text-sm font-medium">{friend.username}</span>
        </button>
      ))
    ) : (
      <p className="text-xs text-muted-foreground px-2 py-4">No friends added yet.</p>
    )}
  </div>
);

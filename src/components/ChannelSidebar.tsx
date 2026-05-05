import {
  ChevronDown,
  Hash,
  Volume2,
  Plus,
  UserPlus,
  Edit,
  LogOut,
  Trash2,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { useParams, useNavigate } from "react-router-dom";
import { FC, useEffect, useState } from "react";
import { addChannel, Channel, deleteChannel, fetchChannels, removeChannel } from "@/store/slices/channelsSlice";
import { UserFooter } from "./UserFooter";
import { CreateChannelDialog } from "./modals/CreateChannelDialog";
import { useToast } from "@/hooks/use-toast";
import { EditServerDialog } from "./modals/EditServerDialog";
import { InviteFriendDialog } from "./modals/InviteFriendDialog";
import { ActiveView } from "@/pages/Index";
import { supabase } from "@/lib/supabase";

interface ChannelSidebarProps {
  serverId: string;
  activeView: ActiveView;
  onSelect: (view: ActiveView) => void;
}

export const ChannelSidebar: FC<ChannelSidebarProps> = ({ serverId, activeView, onSelect }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { channelId } = useParams<{ channelId?: string }>();
  const { toast } = useToast();
  const { channels, loading } = useAppSelector((state) => state.channels);
  const selectedServer = useAppSelector((state) =>
    state.servers.servers.find((s) => s.id === serverId)
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [channelType, setChannelType] = useState<"text" | "voice">("text");

  useEffect(() => {
    if (!serverId) return;

    dispatch(fetchChannels(serverId));

    // Realtime: listen for channel creation/deletion in this server
    const realtimeChannel = supabase
      .channel(`server-channels:${serverId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'channels',
          filter: `server_id=eq.${serverId}`,
        },
        (payload) => {
          dispatch(addChannel(payload.new as Channel));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'channels',
          filter: `server_id=eq.${serverId}`,
        },
        (payload) => {
          dispatch(removeChannel(payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(realtimeChannel);
    };
  }, [dispatch, serverId]);

  const textChannels = channels.filter((c) => c.type === "text");
  const voiceChannels = channels.filter((c) => c.type === "voice");

  const handleAddChannel = (type: "text" | "voice") => {
    setChannelType(type);
    setDialogOpen(true);
  };

  const handleChannelDelete = async (id: string) => {
    try {
      await dispatch(deleteChannel(id)).unwrap();
      toast({ title: "Channel Deleted!", description: "The channel has been deleted." });
    } catch (error: any) {
      toast({
        title: "Channel Deletion Failed",
        description: error || "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div
      className={`w-full md:w-60 bg-channel-bg flex flex-col md:flex
        ${activeView === "sidebar" ? "flex" : "hidden"}`}
    >
      <ServerHeader
        serverName={selectedServer ? selectedServer.name : "Server"}
        serverId={serverId}
        handleAddChannel={handleAddChannel}
      />

      <ChannelList
        textChannels={textChannels}
        voiceChannels={voiceChannels}
        loading={loading}
        channelId={channelId}
        serverId={serverId}
        navigate={navigate}
        handleAddChannel={handleAddChannel}
        onSelect={onSelect}
        handleChannelDelete={handleChannelDelete}
      />

      <CreateChannelDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        serverId={serverId}
        type={channelType}
      />

      <UserFooter />
    </div>
  );
};

interface ServerHeaderProps {
  serverName: string;
  serverId: string;
  handleAddChannel: (type: "text" | "voice") => void;
}

const ServerHeader = ({ serverName, serverId, handleAddChannel }: ServerHeaderProps) => {
  const { toast } = useToast();
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const handleLeaveServer = () => {
    toast({ title: "Leave server", description: "Leave server functionality not implemented yet." });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <div className="h-12 px-4 flex items-center justify-between border-b border-border hover:bg-hover cursor-pointer transition-colors">
            <span className="font-semibold text-foreground">{serverName}</span>
            <ChevronDown className="w-4 h-4 text-foreground" />
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56 bg-[#2f3136] text-[#dcddde] border-[#4f545c] rounded-md">
          <DropdownMenuItem
            onClick={() => handleAddChannel("text")}
            className="hover:bg-[#5865f2] hover:text-white focus:bg-[#5865f2] focus:text-white cursor-pointer"
          >
            <Plus className="w-4 h-4 mr-2" /> Create Text Channel
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleAddChannel("voice")}
            className="hover:bg-[#5865f2] hover:text-white focus:bg-[#5865f2] focus:text-white cursor-pointer"
          >
            <Plus className="w-4 h-4 mr-2" /> Create Voice Channel
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-[#4f545c]" />
          <DropdownMenuItem
            onClick={() => setInviteDialogOpen(true)}
            className="hover:bg-[#5865f2] hover:text-white focus:bg-[#5865f2] focus:text-white cursor-pointer"
          >
            <UserPlus className="w-4 h-4 mr-2" /> Invite People
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setEditDialogOpen(true)}
            className="hover:bg-[#5865f2] hover:text-white focus:bg-[#5865f2] focus:text-white cursor-pointer"
          >
            <Edit className="w-4 h-4 mr-2" /> Edit Server
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-[#4f545c]" />
          <DropdownMenuItem
            onClick={handleLeaveServer}
            className="hover:bg-[#f04747] hover:text-white focus:bg-[#f04747] focus:text-white cursor-pointer text-[#f04747]"
          >
            <LogOut className="w-4 h-4 mr-2" /> Leave Server
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <InviteFriendDialog
        open={inviteDialogOpen}
        onClose={() => setInviteDialogOpen(false)}
        serverId={serverId}
      />
      <EditServerDialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        serverId={serverId}
      />
    </>
  );
};

interface ChannelListProps {
  textChannels: { id: string; name: string; type: string }[];
  voiceChannels: { id: string; name: string; type: string }[];
  loading: boolean;
  channelId?: string;
  serverId: string;
  navigate: (path: string) => void;
  onSelect: (view: ActiveView) => void;
  handleAddChannel: (type: "text" | "voice") => void;
  handleChannelDelete: (channelId: string) => void;
}

const ChannelList = ({
  textChannels,
  voiceChannels,
  loading,
  channelId,
  serverId,
  navigate,
  handleAddChannel,
  onSelect,
  handleChannelDelete,
}: ChannelListProps) => {
  return (
    <ScrollArea className="flex-1">
      <div className="p-2">
        {/* Text Channels */}
        <div className="mb-4">
          <div className="flex items-center justify-between px-2 mb-1 group cursor-pointer">
            <div className="flex items-center gap-1">
              <ChevronDown className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Text Channels
              </span>
            </div>
            <button
              onClick={() => handleAddChannel("text")}
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Plus className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
          {loading ? (
            <p className="text-xs text-muted-foreground px-2"></p>
          ) : (
            textChannels.map((channel) => (
              <div
                key={channel.id}
                className={`w-full flex items-center justify-between px-2 py-1 mb-1 rounded transition-colors group ${
                  channelId === channel.id
                    ? "bg-hover text-foreground"
                    : "text-muted-foreground hover:bg-hover hover:text-foreground"
                }`}
              >
                <button
                  onClick={() => {
                    onSelect("chat");
                    navigate(`/servers/${serverId}/channels/${channel.id}`);
                  }}
                  className="flex items-center gap-2 flex-1 text-left"
                >
                  <Hash className="w-5 h-5" />
                  <span className="text-sm">{channel.name}</span>
                </button>
                <button
                  onClick={() => handleChannelDelete(channel.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Voice Channels */}
        <div>
          <div className="flex items-center justify-between px-2 mb-1 group cursor-pointer">
            <div className="flex items-center gap-1">
              <ChevronDown className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Voice Channels
              </span>
            </div>
            <button
              onClick={() => handleAddChannel("voice")}
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Plus className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
          {loading ? (
            <p className="text-xs text-muted-foreground px-2"></p>
          ) : (
            voiceChannels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => navigate(`/servers/${serverId}/channels/${channel.id}`)}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded transition-colors group ${
                  channelId === channel.id
                    ? "bg-hover text-foreground"
                    : "text-muted-foreground hover:bg-hover hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5" />
                  <span className="text-sm">{channel.name}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </ScrollArea>
  );
};

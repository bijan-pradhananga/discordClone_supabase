import { Hash, Users } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageInput } from "./MessageInput";
import { Message } from "./Message";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useParams } from "react-router-dom";
import { FC, useEffect, useRef } from "react";
import { addMessage, clearMessages, setActiveChat } from "@/store/slices/messagesSlice";
import { fetchChannelMessages } from "@/store/thunks/messageThunks";
import { ActiveView } from "@/pages/Index";
import { supabase } from "@/lib/supabase";

interface ChatAreaProps {
  activeView: ActiveView;
  onSelect: (view: ActiveView) => void;
}

export const ChatArea: FC<ChatAreaProps> = ({ activeView, onSelect }) => {
  const dispatch = useAppDispatch();
  const { channelId } = useParams<{ channelId: string }>();
  const { messages } = useAppSelector((state) => state.messages);
  const user = useAppSelector((state) => state.auth.user);

  const selectedChannel = useAppSelector((state) =>
    state.channels.channels.find((c) => c.id === channelId)
  );

  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Fetch messages and subscribe to realtime updates
  useEffect(() => {
    if (!channelId) return;

    dispatch(setActiveChat({ channelId }));
    dispatch(clearMessages());
    dispatch(fetchChannelMessages(channelId));

    const channel = supabase
      .channel(`channel-messages:${channelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `channel_id=eq.${channelId}`,
        },
        async (payload) => {
          // Fetch the full message with author join (payload.new lacks relations)
          const { data } = await supabase
            .from('messages')
            .select('*, author:users!author_id(id, username, avatar)')
            .eq('id', payload.new.id)
            .single();
          if (data) dispatch(addMessage(data as any));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId, dispatch]);

  const handleSend = async (content: string) => {
    if (!content.trim() || !channelId || !user) return;

    await supabase.from('messages').insert({
      content,
      author_id: user.id,
      channel_id: channelId,
    });
    // The realtime subscription above will dispatch addMessage
  };

  return (
    <div
      className={`flex-1 md:flex flex-col bg-chat-bg h-screen
        ${activeView === "chat" ? "flex" : "hidden"}`}
    >
      {/* Header */}
      <div className="h-12 px-4 flex items-center justify-between border-b border-border">
        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => onSelect("sidebar")}
        >
          <Hash className="w-6 h-6 text-muted-foreground" />
          <span className="font-semibold text-foreground">
            {selectedChannel?.name || "channel"}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <button
            className="p-1 hover:text-foreground text-muted-foreground transition-colors md:hidden"
            title="Members"
            onClick={() => onSelect("members")}
          >
            <Users className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-2">
        <div className="py-4 space-y-4">
          {messages.map((message) => (
            <Message key={message.id} {...message} />
          ))}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <MessageInput onSend={handleSend} />
    </div>
  );
};

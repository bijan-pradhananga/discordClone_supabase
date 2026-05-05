import { useEffect, useRef, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search } from "lucide-react";
import { Message } from "@/components/Message";
import { MessageInput } from "@/components/MessageInput";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { getUserById } from "@/store/slices/userSlice";
import { Skeleton } from "@/components/ui/skeleton";
import { addMessage, clearMessages, setActiveChat } from "@/store/slices/messagesSlice";
import { fetchConversationMessages, getOrCreateConversation } from "@/store/thunks/messageThunks";
import { ActiveView } from "@/pages/Index";
import { supabase } from "@/lib/supabase";

interface DMChatAreaProps {
  userId: string | null;
  activeView: ActiveView;
  onSelect: (view: ActiveView) => void;
}

const DMChatArea = ({ userId, activeView, onSelect }: DMChatAreaProps) => {
  const dispatch = useAppDispatch();
  const { selectedUser, loading, error } = useAppSelector((state) => state.users);
  const { messages } = useAppSelector((state) => state.messages);
  const authUser = useAppSelector((state) => state.auth.user);

  const [searchTerm, setSearchTerm] = useState("");
  const convoIdRef = useRef<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Fetch selected user info
  useEffect(() => {
    if (userId) dispatch(getUserById(userId));
  }, [userId, dispatch]);

  // Load conversation + subscribe to realtime
  useEffect(() => {
    if (!userId) return;

    dispatch(clearMessages());
    convoIdRef.current = null;

    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    const loadConversation = async () => {
      try {
        const res = await dispatch(getOrCreateConversation(userId)).unwrap();
        if (cancelled) return;

        const convoId = res.conversationId;
        convoIdRef.current = convoId;

        dispatch(setActiveChat({ conversationId: convoId }));
        await dispatch(fetchConversationMessages(convoId));
        if (cancelled) return;

        activeChannel = supabase
          .channel(`dm-messages:${convoId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'messages',
              filter: `conversation_id=eq.${convoId}`,
            },
            async (payload) => {
              const { data } = await supabase
                .from('messages')
                .select('*, author:users!author_id(id, username, avatar)')
                .eq('id', payload.new.id)
                .single();
              if (data) dispatch(addMessage(data as any));
            }
          )
          .subscribe();

        if (cancelled) {
          supabase.removeChannel(activeChannel);
          activeChannel = null;
        }
      } catch (err) {
        console.error('Failed to load conversation:', err);
      }
    };

    loadConversation();

    return () => {
      cancelled = true;
      if (activeChannel) {
        supabase.removeChannel(activeChannel);
        activeChannel = null;
      }
    };
  }, [userId, dispatch]);

  const handleSend = async (content: string) => {
    if (!content.trim() || !userId || !authUser || !convoIdRef.current) return;

    await supabase.from('messages').insert({
      content,
      author_id: authUser.id,
      conversation_id: convoIdRef.current,
    });
    // The realtime subscription above will dispatch addMessage
  };

  if (!userId) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        Select a user to start a conversation
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col flex-1 p-6 space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-6 w-2/3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center text-red-500">{error}</div>
    );
  }

  if (!selectedUser) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        User not found.
      </div>
    );
  }

  return (
    <div
      className={`flex-1 md:flex flex-col bg-chat-bg
        ${activeView === "chat" ? "flex" : "hidden"}`}
    >
      {/* Header */}
      <div className="h-12 px-4 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => onSelect("sidebar")}>
          {selectedUser.avatar ? (
            <img
              src={selectedUser.avatar}
              alt={selectedUser.username}
              className="w-8 h-8 rounded-full object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-sm font-semibold text-white">
              {selectedUser.username[0].toUpperCase()}
            </div>
          )}
          <span className="font-semibold text-foreground">
            {selectedUser.username.charAt(0).toUpperCase() + selectedUser.username.slice(1)}
          </span>
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-36 bg-secondary border-none rounded px-2 py-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <Search className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-4">
        <div className="py-4 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground">
              No messages yet. Start a conversation!
            </div>
          ) : (
            messages.map((msg) => (
              <Message key={msg.id} {...msg} />
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <MessageInput onSend={handleSend} />
    </div>
  );
};

export default DMChatArea;

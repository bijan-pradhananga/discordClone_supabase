import { useState, KeyboardEvent } from "react";
import { Plus, Smile, Gift } from "lucide-react";

interface MessageInputProps {
  onSend: (content: string) => void;
}

export const MessageInput = ({ onSend }: MessageInputProps) => {
  const [message, setMessage] = useState("");

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && message.trim()) {
      onSend(message.trim());
      setMessage("");
    }
  };

  return (
    <div className="px-4 pb-6">
      <div className="bg-secondary rounded-lg flex items-center gap-2 px-4">
        <button className="p-1 hover:text-foreground text-muted-foreground transition-colors">
          <Plus className="w-6 h-6" />
        </button>
        <input
          type="text"
          placeholder="Message #general"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-transparent border-none py-3 text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <button className="p-1 hover:text-foreground text-muted-foreground transition-colors">
          <Gift className="w-6 h-6" />
        </button>
        <button className="p-1 hover:text-foreground text-muted-foreground transition-colors">
          <Smile className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

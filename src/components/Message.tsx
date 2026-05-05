interface MessageProps {
  author: {
    username: string;
    avatar?: string;
  };
  content: string;
  created_at: string;
  color?: string;
}

export const Message = ({ author, content, created_at, color }: MessageProps) => {
  const timeString = new Date(created_at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex gap-4 hover:bg-hover/50 px-6 py-2 -mx-4 rounded transition-colors group">
      <div
        className={`w-10 h-10 rounded-full ${color || "bg-primary/20"} flex items-center justify-center text-sm font-semibold flex-shrink-0 overflow-hidden`}
      >
        {author?.avatar ? (
          <img src={author.avatar} alt={author.username} className="w-full h-full object-cover rounded-full" />
        ) : (
          <span>{author.username.charAt(0).toUpperCase()}</span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-semibold text-foreground">{author.username}</span>
          <span className="text-xs text-muted-foreground">{timeString}</span>
        </div>
        <p className="text-foreground break-words">{content}</p>
      </div>
    </div>
  );
};

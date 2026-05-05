import { ScrollArea } from "@/components/ui/scroll-area";
import { useParams } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";
import { ActiveView } from "@/pages/Index";
import { X } from "lucide-react";

const statusColors = {
  online: "bg-status-online",
  idle: "bg-status-idle",
  dnd: "bg-status-dnd",
  offline: "bg-status-offline",
};

interface MemberListProps {
  activeView: ActiveView;
  onSelect: (view: ActiveView) => void;
}

export const MemberList = ({ activeView, onSelect }: MemberListProps) => {
  const { serverId } = useParams<{ serverId: string }>();
  const server = useAppSelector((state) =>
    state.servers.servers.find((s) => s.id === serverId)
  );

  if (!serverId || !server) return null;

  const members = server.members.map((member) => ({
    id: member.id,
    name: member.username,
    avatar: member.avatar || member.username[0].toUpperCase(),
    status: "online" as keyof typeof statusColors,
    color: "bg-gray-500",
  }));

  return (
    <aside
      className={`
        fixed inset-y-0 right-0 z-50
        w-full md:w-60 bg-channel-bg border-l border-border
        transform transition-transform duration-300 ease-in-out
        ${activeView === "members" ? "translate-x-0" : "translate-x-full"}
        md:relative md:translate-x-0 md:z-auto md:block
      `}
    >
      <div className="h-full flex flex-col">
        <div className="h-12 px-4 flex items-center justify-between border-b border-border bg-channel-bg">
          <h2 className="text-sm font-semibold text-foreground">Members</h2>
          <button
            onClick={() => onSelect("chat")}
            className="p-1 md:hidden text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4">
            <div className="mb-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Members — {members.length}
              </h3>
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-hover transition-colors cursor-pointer group"
                >
                  <div className="relative">
                    <div className={`w-8 h-8 rounded-full ${member.color} flex items-center justify-center text-xs font-semibold overflow-hidden`}>
                      {member.avatar.startsWith("http") ? (
                        <img src={member.avatar} alt={member.name} className="w-full h-full rounded-full object-cover" />
                      ) : (
                        member.avatar
                      )}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-channel-bg ${statusColors[member.status]}`} />
                  </div>
                  <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                    {member.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ScrollArea>
      </div>
    </aside>
  );
};

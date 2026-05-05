import { Hash, Plus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { CreateServerDialog } from "./modals/CreateServerDialog";
import { fetchServers } from "@/store/slices/serversSlice";
import { ActiveView } from "@/pages/Index";

interface ServerSidebarProps {
  activeView?: ActiveView;
}

export const ServerSidebar = ({ activeView }: ServerSidebarProps) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { serverId } = useParams();
  const servers = useAppSelector((state) => state.servers.servers);

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchServers());
  }, [dispatch]);

  return (
    <>
      <div
        className={`w-20 bg-server-bg flex flex-col items-center py-3 gap-2 md:flex
        ${activeView === "sidebar" ? "flex" : "hidden"}`}
      >
        {/* Direct Messages */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => navigate("/channels/@me")}
              className="w-12 h-12 rounded-full bg-background hover:rounded-2xl transition-all duration-200 flex items-center justify-center group mb-2"
            >
              <Hash className="w-5 h-5 text-primary group-hover:text-foreground transition-colors" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>Direct Messages</p>
          </TooltipContent>
        </Tooltip>

        <div className="w-8 h-[2px] bg-border rounded-full mb-2" />

        {/* Servers */}
        <ScrollArea className="flex-1 w-full">
          <div className="flex flex-col items-center gap-2 px-3">
            {servers.map((server) => (
              <Tooltip key={server.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() =>
                      navigate(
                        `/servers/${server.id}/channels/${
                          server.channels.length > 0 ? server.channels[0].id : ""
                        }`
                      )
                    }
                    className={`w-12 h-12 rounded-full transition-all duration-200 flex items-center justify-center text-sm font-semibold text-white bg-hover hover:bg-primary group ${
                      serverId === server.id ? "rounded-2xl bg-primary" : ""
                    }`}
                  >
                    <span className="w-full h-full rounded-full flex items-center justify-center overflow-hidden">
                      {server.icon ? (
                        <img src={server.icon} alt={server.name} className="w-full h-full object-cover" />
                      ) : (
                        server.name[0].toUpperCase()
                      )}
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>{server.name}</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </ScrollArea>

        {/* Add Server */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setIsDialogOpen(true)}
              className="w-12 h-12 rounded-full bg-hover hover:bg-primary hover:rounded-2xl transition-all duration-200 flex items-center justify-center group mt-2"
            >
              <Plus className="w-6 h-6 text-primary group-hover:text-white transition-colors" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>Add a Server</p>
          </TooltipContent>
        </Tooltip>
      </div>

      <CreateServerDialog open={isDialogOpen} onClose={() => setIsDialogOpen(false)} />
    </>
  );
};

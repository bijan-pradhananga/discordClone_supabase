import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ServerSidebar } from "@/components/ServerSidebar";
import { ChannelSidebar } from "@/components/ChannelSidebar";
import { ChatArea } from "@/components/ChatArea";
import { MemberList } from "@/components/MemberList";
import { useAppSelector } from "@/store/hooks";

export type ActiveView = "sidebar" | "chat" | "members";

const MainLayout = () => {
  const { user, loading } = useAppSelector((state) => state.auth);
  const navigate = useNavigate();
  const { serverId } = useParams<{ serverId: string; channelId: string }>();
  const [activeView, setActiveView] = useState<ActiveView>("sidebar");

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login");
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-background relative">
      {/* Server + Channel Sidebar (Mobile Overlay) */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50 w-full md:w-80 bg-card flex
          transform transition-transform duration-300 ease-in-out
          ${activeView === "sidebar" ? "translate-x-0" : "-translate-x-full"}
          sm:relative sm:translate-x-0 sm:z-auto
        `}
      >
        <ServerSidebar activeView={activeView} />
        <ChannelSidebar
          activeView={activeView}
          serverId={serverId!}
          onSelect={() => setActiveView("chat")}
        />
      </div>

      <ChatArea
        activeView={activeView}
        onSelect={(view: ActiveView) => setActiveView(view)}
      />
      <MemberList
        activeView={activeView}
        onSelect={() => setActiveView("chat")}
      />
    </div>
  );
};

export default MainLayout;

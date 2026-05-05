import { useState } from "react";
import DMChatArea from "@/components/DMChatArea";
import { DMSidebar } from "@/components/DMSidebar";
import { ServerSidebar } from "@/components/ServerSidebar";
import { ActiveView } from "./Index";

const DirectMessages = () => {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>("sidebar");

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div
        className={`
          fixed inset-y-0 left-0 z-50 w-full md:w-80 bg-card flex
          transform transition-transform duration-300 ease-in-out
          ${activeView === "sidebar" ? "translate-x-0" : "-translate-x-full"}
          sm:relative sm:translate-x-0 sm:z-auto
        `}
      >
        <ServerSidebar activeView={activeView} />
        <DMSidebar
          onSelectUser={setSelectedUserId}
          activeView={activeView}
          onSelect={() => setActiveView("chat")}
        />
      </div>

      {selectedUserId ? (
        <DMChatArea
          userId={selectedUserId}
          activeView={activeView}
          onSelect={() => setActiveView("sidebar")}
        />
      ) : (
        <div className="flex-1 md:flex hidden items-center justify-center text-muted-foreground">
          <span className="text-center text-lg">
            Select a user to start a conversation
          </span>
        </div>
      )}
    </div>
  );
};

export default DirectMessages;

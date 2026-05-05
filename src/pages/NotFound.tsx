import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Frown } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#2f3136] text-[#dcddde]">
      <div className="text-center px-4">
        <div className="mb-6 flex justify-center">
          <Frown className="w-24 h-24 text-[#5865f2]" />
        </div>
        <h1 className="mb-2 text-4xl font-bold text-white">404 - Lost in the Void!</h1>
        <p className="mb-6 text-lg text-[#b9bbbe]">
          Whoops! It looks like you wandered into an unknown realm. This page doesn’t exist in our server universe.
        </p>
        <Button
          asChild
          className="bg-[#5865f2] text-white hover:bg-[#4752c4] rounded-md px-6 py-2"
        >
          <a href="/channels/@me">
            Back to Safety
          </a>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
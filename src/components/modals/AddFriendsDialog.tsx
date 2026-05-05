import { useEffect, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { searchUsers, clearSearchResults } from "@/store/slices/userSlice";
import { sendFriendRequest } from "@/store/slices/friendsSlice";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const searchSchema = z.object({
  query: z
    .string()
    .max(50)
});

type SearchFormData = z.infer<typeof searchSchema>;

interface AddFriendDialogProps {
  open: boolean;
  onClose: () => void;
}

export const AddFriendDialog = ({
  open,
  onClose,
}: AddFriendDialogProps) => {
  const dispatch = useAppDispatch();
  const { toast } = useToast();
  const { searchResults: users, loading } = useAppSelector(
    (state) => state.users
  );
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const {
    register,
    watch,
    reset,
    formState: { errors },
  } = useForm<SearchFormData>({
    resolver: zodResolver(searchSchema),
    mode: "onChange",
  });

  const query = watch("query") || "";

  const debouncedSearch = useCallback(() => {
    if (!query.trim()) {
      dispatch(clearSearchResults());
      return;
    }
    dispatch(searchUsers(query));
  }, [query, dispatch]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(debouncedSearch, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [debouncedSearch]);

  useEffect(() => {
    if (open) {
      reset();
      dispatch(clearSearchResults());
    }
  }, [open, dispatch, reset]);

  const handleSendRequest = async (userId: string) => {
    try {
      await dispatch(sendFriendRequest(userId)).unwrap();
      toast({
        title: "Friend Request Sent",
        description: "They'll be notified!",
      });
    } catch (err: any) {
      toast({
        title: "Failed",
        description: err || "Try again later.",
      });
    }
  };

  const handleClose = () => {
    reset();
    dispatch(clearSearchResults());
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-md w-[95vw] bg-[#2f3136] text-[#dcddde] border-none rounded-xl p-5 sm:p-6 shadow-2xl"
        aria-describedby="add-friend-desc"
      >
        <DialogHeader >
          <DialogTitle className="text-2xl font-bold text-white text-center">
            Add Friend
          </DialogTitle>
          <p
            id="add-friend-desc"
            className="text-sm text-[#b9bbbe] text-center mt-1"
          >
            Search by username to send a friend request.
          </p>
        </DialogHeader>

        <form className="mt-5 space-y-5">
          {/* Search Input */}
          <div className="relative">
            <Input
              placeholder="Enter a username"
              {...register("query")}
              className="h-12 bg-[#202225] border-none text-[#dcddde] placeholder:text-[#72767d] text-base rounded-lg px-4 pr-10 focus:ring-2 focus:ring-[#5865f2] transition-all"
              autoFocus
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-5 h-5 bg-[#5865f2] rounded-full animate-pulse" />
            </div>
          </div>
          {errors.query && (
            <p className="text-red-400 text-xs -mt-2 ml-1">
              {errors.query.message}
            </p>
          )}

          {/* Results */}
          <div className="max-h-72 overflow-y-auto space-y-2 py-1">
            {loading ? (
              <div className="space-y-3">
                {[...Array(1)].map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 bg-[#36393f] rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-11 h-11 rounded-full bg-[#2a2d31]" />
                      <Skeleton className="h-5 w-28 bg-[#2a2d31] rounded" />
                    </div>
                    <Skeleton className="h-9 w-20 rounded-md bg-[#2a2d31]" />
                  </div>
                ))}
              </div>
            ) : users.length > 0 ? (
              users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 bg-[#36393f] rounded-lg hover:bg-[#40444b] transition-all duration-200 group"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="w-11 h-11 ring-2 ring-transparent group-hover:ring-[#5865f2] transition-all">
                      <AvatarImage
                        src={user.avatar || undefined}
                        alt={user.username}
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-[#5865f2] text-white text-sm font-semibold">
                        {user.username[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-[#dcddde]">
                        {user.username}
                      </p>
                      <p className="text-xs text-[#72767d]">Click to add</p>
                    </div>
                  </div>
                  <Button
                  type="button"
                    size="sm"
                    onClick={() => handleSendRequest(user.id)}
                    className="bg-[#5865f2] hover:bg-[#4752c4] text-white font-medium text-sm px-4 py-1.5 rounded-md transition-all"
                  >
                    Add
                  </Button>
                </div>
              ))
            ) : (
              <div className="text-center">
                <p className="text-[#72767d] text-sm">
                  {query
                    ? "No users found matching your search."
                    : "Type a username to begin searching."}
                </p>
              </div>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
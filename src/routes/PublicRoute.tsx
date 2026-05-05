import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { initializeAuth } from "@/store/middleware/authMiddleware";
import { useEffect } from "react";
import { Navigate } from "react-router-dom";

const PublicRoute = ({ children }) => {
    const dispatch = useAppDispatch();
    const { user, loading } = useAppSelector((state) => state.auth);

    useEffect(() => {
        initializeAuth(dispatch);
    }, [user]);

    if (loading) return null; // or a spinner

    if (user) {
        return <Navigate to="/" replace />;
    }
    return children;
};

export default PublicRoute;
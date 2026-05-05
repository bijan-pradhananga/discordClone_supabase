import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { initializeAuth } from "@/store/middleware/authMiddleware";
import { useEffect } from "react";
import { Navigate } from "react-router-dom";

const PrivateRoute = ({ children }) => {
    const dispatch = useAppDispatch();
    const { user, loading } = useAppSelector((state) => state.auth);

    useEffect(() => {
        initializeAuth(dispatch);
    }, [dispatch]);

    if (loading) return null; // or a spinner

    if (!user) {
        return <Navigate to="/login" replace />;
    }
    return children;
};

export default PrivateRoute;
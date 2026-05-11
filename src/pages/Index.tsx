import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const navigate = useNavigate();
  const { session, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (session) {
      navigate("/admin", { replace: true });
    } else {
      navigate("/login", { replace: true });
    }
  }, [navigate, session, loading]);

  return null;
};

export default Index;

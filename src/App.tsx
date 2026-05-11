import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Login from "./pages/Login";
import ChecklistPais from "./pages/public/ChecklistPais";
import ChecklistSimples from "./pages/public/ChecklistSimples";
import NotFound from "./pages/NotFound";
import { AdminLayout } from "./components/layout/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import Agenda from "./pages/admin/Agenda";
import Eventos from "./pages/admin/Eventos";
import NovoEvento from "./pages/admin/NovoEvento";
import EditarEvento from "./pages/admin/EditarEvento";
import Clientes from "./pages/admin/Clientes";
import Unidades from "./pages/admin/Unidades";
import Checklists from "./pages/admin/Checklists";

import Configuracoes from "./pages/admin/Configuracoes";
import ClientePortal from "./pages/cliente/ClientePortal";
import ClienteLayout from "./pages/cliente/ClienteLayout";
import ClienteDashboard from "./pages/cliente/ClienteDashboard";
import Usuarios from "./pages/admin/Usuarios";



const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/checklist/:token" element={<ChecklistPais />} />
            <Route path="/checklist-escolar/:token" element={<ChecklistSimples />} />
            
            <Route path="/cliente/login" element={<ClientePortal />} />
            <Route path="/cliente" element={<ProtectedRoute><ClienteLayout /></ProtectedRoute>}>
              <Route path="dashboard" element={<ClienteDashboard />} />
            </Route>
            <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
              <Route index element={<Dashboard />} />
              <Route path="agenda" element={<Agenda />} />
              <Route path="eventos" element={<Eventos />} />
              <Route path="eventos/novo" element={<NovoEvento />} />
              <Route path="eventos/:id" element={<EditarEvento />} />
              <Route path="eventos/:id/editar" element={<NovoEvento />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="unidades" element={<Unidades />} />
              <Route path="checklists" element={<Checklists />} />
              
              <Route path="configuracoes" element={<Configuracoes />} />
              
              <Route path="usuarios" element={<Usuarios />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;

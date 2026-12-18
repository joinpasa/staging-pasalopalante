import { Route, Routes } from "react-router-dom";
import AccessGate from "./components/AccessGate";
import Layout from "./components/Layout";
import { MetaProvider } from "./lib/meta";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import Broadcasts from "./pages/Broadcasts";
import BroadcastEdit from "./pages/BroadcastEdit";
import Links from "./pages/Links";
import Tags from "./pages/Tags";
import Sources from "./pages/Sources";
import Settings from "./pages/Settings";
import Unsubscribe from "./pages/Unsubscribe";

export default function App() {
  return (
    <Routes>
      {/* Public page: no access code, no menu */}
      <Route path="/unsubscribe" element={<Unsubscribe />} />

      {/* Everything else sits behind the access code */}
      <Route
        element={
          <AccessGate>
            <MetaProvider>
              <Layout />
            </MetaProvider>
          </AccessGate>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="leads" element={<Leads />} />
        <Route path="broadcasts" element={<Broadcasts />} />
        <Route path="broadcasts/:id" element={<BroadcastEdit />} />
        <Route path="links" element={<Links />} />
        <Route path="tags" element={<Tags />} />
        <Route path="sources" element={<Sources />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  );
}

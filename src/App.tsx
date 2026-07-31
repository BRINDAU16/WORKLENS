import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayoutV2 from './layouts/AppLayoutV2';
import AppLayout from './layouts/AppLayout';
import DashboardV2 from './pages/DashboardV2';
import Dashboard from './pages/Dashboard';
import UploadJob from './pages/UploadJob';
import FairnessAnalysis from './pages/FairnessAnalysis';
import AIAssistant from './pages/AIAssistant';
import WeeklyInsights from './pages/WeeklyInsights';
import ComplaintGenerator from './pages/ComplaintGenerator';
import Safety from './pages/Safety';
import SavingsPlanner from './pages/SavingsPlanner';
import HiddenCostCalculator from './pages/HiddenCostCalculator';
import HelpDesk from './pages/HelpDesk';
import OrderComparison from './pages/OrderComparison';
import SignIn from './pages/SignIn';
import RequireAuth from './components/auth/RequireAuth';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="signin" element={<SignIn />} />

        {/* V2 Layout — Premium Design */}
        <Route element={<RequireAuth />}>
          <Route element={<AppLayoutV2 />}>
            <Route index element={<DashboardV2 />} />
            <Route path="upload" element={<UploadJob />} />
            <Route path="fairness" element={<FairnessAnalysis />} />
            <Route path="assistant" element={<AIAssistant />} />
            <Route path="insights" element={<WeeklyInsights />} />
            <Route path="compare" element={<OrderComparison />} />
            <Route path="hidden-costs" element={<HiddenCostCalculator />} />
            <Route path="complaints" element={<ComplaintGenerator />} />
            <Route path="safety" element={<Safety />} />
            <Route path="savings" element={<SavingsPlanner />} />
            <Route path="help" element={<HelpDesk />} />
          </Route>
        </Route>

        {/* V1 Layout — Original (preserved for reference) */}
        <Route path="v1" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, lazy, Suspense } from "react";
import { toast } from "sonner";
import { Route, Switch, useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import ErrorBoundary from "./components/ErrorBoundary";
import { loginErrorMessage } from "./const";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import {
  Destinations,
  Journeys,
  LongStays,
  About,
  Privacy,
  TravelNotes,
} from "./pages/Explore";
import NotFound from "./pages/NotFound";
const Plan = lazy(() => import("./pages/Plan"));
const Admin = lazy(() => import("./pages/Admin"));
const titles: Record<string, string> = {
  "/": "Sichuan, at your family’s pace | Nano Travel Planning",
  "/destinations": "Discover Sichuan | Nano Travel Planning",
  "/journeys": "Personal Sichuan journeys | Nano Travel Planning",
  "/long-stays": "Long-stay living in Sichuan | Nano Travel Planning",
  "/about": "About Nano | Nano Travel Planning",
  "/plan": "Plan your Sichuan trip | Nano Travel Planning",
  "/privacy": "Privacy & contact consent | Nano Travel Planning",
  "/travel-notes": "Travel notes & sources | Nano Travel Planning",
  "/admin": "团队工作台 | Nano Travel Planning",
};
function Router() {
  const [location] = useLocation();
  useEffect(() => {
    document.title =
      titles[location] ?? "Page not found | Nano Travel Planning";
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute(
      "content",
      ["/admin", "/plan", "/privacy"].includes(location)
        ? "noindex, nofollow"
        : "index, follow"
    );
  }, [location]);
  return (
    <Suspense
      fallback={
        <div className="page-loading">
          <Loader2 className="spin" />
          <p>A little journey is loading…</p>
        </div>
      }
    >
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/destinations" component={Destinations} />
        <Route path="/journeys" component={Journeys} />
        <Route path="/long-stays" component={LongStays} />
        <Route path="/about" component={About} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/travel-notes" component={TravelNotes} />
        <Route path="/plan" component={Plan} />
        <Route path="/admin" component={Admin} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}
export default function App() {
  useEffect(() => {
    const m = loginErrorMessage();
    if (m) toast.error(m);
  }, []);
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

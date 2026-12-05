import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

// Standard imports for "above the fold" content (loads instantly)
import Navbar from "./components/Navbar/Navbar";
import Hero from "./components/Hero/Hero";

import Projects from "./components/Projects/Project";
import ProjectDetail from "./components/Projects/ProjectDetail";
import GitHubStats from "./components/GitHubStats/GitHubStats";
import Experience from "./components/Experience/Experience";
import Contact from "./components/Contact/Contact";
import Footer from "./components/Footer";

// Theme imports
import AnimatedBackground, {
  ThemeProvider,
} from "./components/DotGrid/AnimatedBackground";
import CustomCursor from "./components/Cursor/AnimatedCursor";

const HomePage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const targetId = location.state?.scrollTo;
    if (!targetId) return;

    const timer = setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      navigate(location.pathname, { replace: true, state: null });
    }, 80);

    return () => clearTimeout(timer);
  }, [location.pathname, location.state, navigate]);

  return (
    <>
      <Hero />
      <Projects />
      <GitHubStats />
      <Experience />
      <Contact />
    </>
  );
};

// App content that uses theme
const AppContent = () => {
  return (
    <main role="main">
      <AnimatedBackground />
      <CustomCursor />
      <Navbar />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/projects/:slug" element={<ProjectDetail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Footer />
    </main>
  );
};

// Main App with ThemeProvider wrapper
const App = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
